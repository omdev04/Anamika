import { NextResponse } from "next/server";
import { ReservationStatus, StockMovementType } from "@prisma/client";
import { verifyCronSecret } from "@/lib/cron-auth";
import { prisma } from "@/lib/db";

async function handleExpireReservations(req: Request): Promise<NextResponse> {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const expired = await prisma.inventoryReservation.findMany({
    where: {
      status: ReservationStatus.ACTIVE,
      expiresAt: { lte: now },
    },
    orderBy: { expiresAt: "asc" },
    take: 200,
  });

  const releasedIds: string[] = [];

  for (const res of expired) {
    const released = await prisma.$transaction(async (tx) => {
      const claim = await tx.inventoryReservation.updateMany({
        where: {
          id: res.id,
          status: ReservationStatus.ACTIVE,
        },
        data: {
          status: ReservationStatus.EXPIRED,
        },
      });

      if (claim.count !== 1) {
        return false;
      }

      await tx.inventory.update({
        where: { variantId: res.variantId },
        data: {
          reservedQuantity: { decrement: res.quantity },
        },
      });

      await tx.stockMovement.create({
        data: {
          variantId: res.variantId,
          type: StockMovementType.RELEASE,
          quantityDelta: res.quantity,
          referenceType: "RESERVATION_EXPIRED",
          referenceId: res.id,
          notes: res.orderId
            ? `Released expired reservation for order ${res.orderId}`
            : "Released expired inventory reservation",
        },
      });

      return true;
    });

    if (released) {
      releasedIds.push(res.id);
    }
  }

  return NextResponse.json({
    ok: true,
    checkedCount: expired.length,
    releasedCount: releasedIds.length,
    releasedIds,
  });
}

export async function POST(req: Request): Promise<NextResponse> {
  return handleExpireReservations(req);
}

export async function GET(req: Request): Promise<NextResponse> {
  return handleExpireReservations(req);
}
