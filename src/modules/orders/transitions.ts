import { OrderStatus } from "@prisma/client";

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
