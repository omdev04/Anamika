import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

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

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  [OrderStatus.PENDING_PAYMENT]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [
    OrderStatus.PROCESSING,
    OrderStatus.CANCELLATION_REQUESTED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PROCESSING]: [
    OrderStatus.READY_TO_SHIP,
    OrderStatus.CANCELLATION_REQUESTED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.READY_TO_SHIP]: [
    OrderStatus.SHIPPED,
    OrderStatus.CANCELLATION_REQUESTED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.DELIVERY_EXCEPTION_RTO],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLATION_REQUESTED]: [
    OrderStatus.CANCELLED,
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
  ],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.DELIVERY_EXCEPTION_RTO]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
};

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

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, orderStatus: true },
    });

    if (!order) {
      throw new OrderNotFoundError(`Order ${orderId} not found`);
    }

    if (!isValidOrderTransition(order.orderStatus, nextStatus)) {
      throw new OrderStateTransitionError(
        `Invalid order status transition from ${order.orderStatus} to ${nextStatus}`
      );
    }

    const updated = await tx.order.update({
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

    return updated;
  });
}
