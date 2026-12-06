import { NextResponse } from "next/server";
import { ShipmentStatus } from "@prisma/client";
import { verifyCronSecret } from "@/lib/cron-auth";
import { prisma } from "@/lib/db";
import { NimbusPostProvider } from "@/modules/shipping/nimbuspost";
import { applyShipmentTrackingUpdate } from "@/modules/shipping/tracking-sync";

async function handleSyncTracking(req: Request): Promise<NextResponse> {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const activeShipments = await prisma.shipment.findMany({
    where: {
      awb: { not: null },
      status: {
        in: [
          ShipmentStatus.BOOKED,
          ShipmentStatus.IN_TRANSIT,
          ShipmentStatus.OUT_FOR_DELIVERY,
        ],
      },
    },
    orderBy: { updatedAt: "asc" },
    take: 100,
    select: {
      id: true,
      awb: true,
    },
  });

  const provider = new NimbusPostProvider();
  let syncedCount = 0;
  let updatedCount = 0;
  const errors: Array<{ shipmentId: string; awb: string; error: string }> = [];

  for (const shipment of activeShipments) {
    if (!shipment.awb) continue;

    try {
      const tracking = await provider.getTracking({ awb: shipment.awb });
      syncedCount += 1;

      const applied = await applyShipmentTrackingUpdate({
        shipmentId: shipment.id,
        nextStatus: tracking.currentStatus,
        trackingUrl: tracking.trackingUrl,
        events: tracking.events,
      });

      if (applied.updated) {
        updatedCount += 1;
      }
    } catch (err) {
      errors.push({
        shipmentId: shipment.id,
        awb: shipment.awb,
        error: err instanceof Error ? err.message : "Unknown tracking sync error",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    totalChecked: activeShipments.length,
    syncedCount,
    updatedCount,
    errors,
  });
}

export async function POST(req: Request): Promise<NextResponse> {
  return handleSyncTracking(req);
}

export async function GET(req: Request): Promise<NextResponse> {
  return handleSyncTracking(req);
}
