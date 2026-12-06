import {
  OrderStatus,
  ReservationStatus,
  StockMovementType,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendOrderEmail } from "@/modules/notifications/email";
import { ALLOWED_ORDER_TRANSITIONS } from "./transitions";

export { ALLOWED_ORDER_TRANSITIONS };

export class OrderStateTransitionError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "OrderStateTransitionError";
  }
}

export class OrderNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Order not found") {
    super(message);
    this.name = "OrderNotFoundError";
  }
}

export function isValidOrderTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  actor?: { actorId?: string; note?: string }
) {
  if (!orderId?.trim()) {
    throw new OrderStateTransitionError("orderId is required");
  }

  const { updated, recipientEmail } = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        orderStatus: true,
        guestEmail: true,
        customer: { select: { email: true } },
      },
    });

    if (!order) {
      throw new OrderNotFoundError(`Order ${orderId} not found`);
    }

    if (!isValidOrderTransition(order.orderStatus, nextStatus)) {
      throw new OrderStateTransitionError(
        `Invalid order status transition from ${order.orderStatus} to ${nextStatus}`
      );
    }

    if (nextStatus === OrderStatus.CANCELLED) {
      const reservations = await tx.inventoryReservation.findMany({
        where: {
          orderId,
          status: { in: [ReservationStatus.ACTIVE, ReservationStatus.COMMITTED] },
        },
      });

      for (const res of reservations) {
        if (res.status === ReservationStatus.ACTIVE) {
          const claimed = await tx.inventoryReservation.updateMany({
            where: { id: res.id, status: ReservationStatus.ACTIVE },
            data: { status: ReservationStatus.RELEASED },
          });
          if (claimed.count > 0) {
            await tx.inventory.updateMany({
              where: {
                variantId: res.variantId,
                reservedQuantity: { gte: res.quantity },
              },
              data: { reservedQuantity: { decrement: res.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                variantId: res.variantId,
                type: StockMovementType.RELEASE,
                quantityDelta: res.quantity,
                referenceType: "ORDER_CANCELLED",
                referenceId: orderId,
                createdById: actor?.actorId || null,
                notes: `Released reservation for cancelled order ${order.orderNumber ?? orderId}`,
              },
            });
          }
        } else if (res.status === ReservationStatus.COMMITTED) {
          const claimed = await tx.inventoryReservation.updateMany({
            where: { id: res.id, status: ReservationStatus.COMMITTED },
            data: { status: ReservationStatus.RELEASED },
          });
          if (claimed.count > 0) {
            await tx.inventory.update({
              where: { variantId: res.variantId },
              data: { quantityOnHand: { increment: res.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                variantId: res.variantId,
                type: StockMovementType.RETURN,
                quantityDelta: res.quantity,
                referenceType: "ORDER_CANCELLED",
                referenceId: orderId,
                createdById: actor?.actorId || null,
                notes: `Restored stock for cancelled paid order ${order.orderNumber ?? orderId}`,
              },
            });
          }
        }
      }
    }

    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: { orderStatus: nextStatus },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.orderStatus,
        toStatus: nextStatus,
        note: actor?.note?.trim() || null,
        changedById: actor?.actorId || null,
      },
    });

    return {
      updated: updatedOrder,
      recipientEmail: order.guestEmail || order.customer?.email || "",
    };
  });

  if (nextStatus === OrderStatus.CANCELLED && recipientEmail) {
    void sendOrderEmail("ORDER_CANCELLED", {
      to: recipientEmail,
      orderNumber: updated.orderNumber,
      note: actor?.note,
    }).catch(() => undefined);
  }

  return updated;
}
