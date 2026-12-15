import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { processUniversalShippingWebhook } from "@/modules/shipping/engine";

function verifyHmacOrToken(rawBody: string, headerVal: string | null, secret: string): boolean {
  if (!secret) return true;
  if (!headerVal) return false;
  const trimmed = headerVal.trim();
  if (trimmed === secret) return true;

  const expectedHex = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expectedB64 = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
  for (const exp of [expectedHex, expectedB64]) {
    const a = Buffer.from(trimmed, "utf8");
    const b = Buffer.from(exp, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return false;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ providerId: string }> }
): Promise<NextResponse> {
  const { providerId } = await context.params;
  const rawBody = await req.text();

  const providerConfig = await prisma.shippingProviderConfig.findUnique({
    where: { id: providerId },
    select: { id: true, webhookSecret: true },
  });

  if (!providerConfig) {
    return NextResponse.json({ error: "Unknown shipping provider webhook target" }, { status: 404 });
  }

  const sig =
    req.headers.get("x-webhook-signature") ||
    req.headers.get("x-nimbus-signature") ||
    req.headers.get("x-api-key") ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    null;

  if (providerConfig.webhookSecret && !verifyHmacOrToken(rawBody, sig, providerConfig.webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON webhook payload" }, { status: 400 });
  }

  const awb = String(payload.awb ?? payload.awb_number ?? payload.waybill ?? "").trim();
  const rawStatus = String(
    payload.status ?? payload.current_status ?? payload.shipment_status ?? "IN_TRANSIT"
  ).trim();

  if (!awb) {
    return NextResponse.json({ error: "AWB is required in webhook payload" }, { status: 400 });
  }

  const result = await processUniversalShippingWebhook({
    providerConfigId: providerConfig.id,
    awb,
    rawStatus,
    location: payload.location ? String(payload.location) : undefined,
    description: payload.message ? String(payload.message) : undefined,
    occurredAt: payload.timestamp ? new Date(String(payload.timestamp)) : new Date(),
  });

  return NextResponse.json({ ok: true, ...result });
}
