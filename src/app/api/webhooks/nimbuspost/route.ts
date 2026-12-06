import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  getNimbusPostConfig,
  mapNimbusStatusToShipmentStatus,
  NimbusPostConfigError,
  verifyNimbusPostWebhookSignature,
} from "@/modules/shipping/nimbuspost";
import { applyShipmentTrackingUpdate } from "@/modules/shipping/tracking-sync";

export async function POST(req: Request): Promise<NextResponse> {
  const rawBody = await req.text();

  let webhookSecret = "";
  try {
    const config = await getNimbusPostConfig();
    webhookSecret = config.webhookSecret;
  } catch (err) {
    if (!(err instanceof NimbusPostConfigError)) {
      return NextResponse.json(
        { error: "Failed to load NimbusPost configuration" },
        { status: 500 }
      );
    }
    webhookSecret = process.env.NIMBUSPOST_WEBHOOK_SECRET?.trim() || "";
  }

  // Fail closed: never accept unauthenticated webhooks when secret is missing
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "NimbusPost webhook secret is not configured" },
      { status: 500 }
    );
  }

  const signature =
    req.headers.get("x-nimbuspost-signature") ||
    req.headers.get("x-hmac-sha256") ||
    req.headers.get("x-nimbus-signature");

  if (!verifyNimbusPostWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const awb = String(payload.awb_number ?? payload.awb ?? "").trim();
  const rawStatus = String(
    payload.status ?? payload.current_status ?? payload.event ?? ""
  ).trim();

  if (!awb || !rawStatus) {
    return NextResponse.json(
      { error: "Missing awb or status in webhook payload" },
      { status: 400 }
    );
  }

  const shipment = await prisma.shipment.findFirst({
    where: { awb },
    select: { id: true },
  });

  if (!shipment) {
    return NextResponse.json({
      ok: true,
      ignored: true,
      reason: "Shipment not found",
    });
  }

  const occurredRaw = payload.event_time ?? payload.timestamp ?? payload.date;
  const parsedDate = occurredRaw ? new Date(String(occurredRaw)) : new Date();
  const occurredAt = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const normalizedStatus = mapNimbusStatusToShipmentStatus(rawStatus);

  const result = await applyShipmentTrackingUpdate({
    shipmentId: shipment.id,
    nextStatus: normalizedStatus,
    trackingUrl: payload.tracking_url ? String(payload.tracking_url) : undefined,
    events: [
      {
        status: rawStatus,
        normalizedStatus,
        location: payload.location ? String(payload.location) : undefined,
        description: payload.message
          ? String(payload.message)
          : payload.description
            ? String(payload.description)
            : undefined,
        occurredAt,
      },
    ],
  });

  return NextResponse.json({
    ok: true,
    updated: result.updated,
    transitionedOrderTo: result.transitionedOrderTo,
  });
}
