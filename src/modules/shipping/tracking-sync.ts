import { OrderStatus, ShipmentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendOrderEmail } from "@/modules/notifications/email";
import { isValidOrderTransition } from "@/modules/orders/state-machine";
import type { TrackingEventDTO } from "./provider";

const SHIPMENT_STATUS_RANK: Record<ShipmentStatus, number> = {
  [ShipmentStatus.PENDING]: 0,
  [ShipmentStatus.BOOKED]: 1,
  [ShipmentStatus.IN_TRANSIT]: 2,
  [ShipmentStatus.OUT_FOR_DELIVERY]: 3,
  [ShipmentStatus.DELIVERED]: 4,
  [ShipmentStatus.RTO]: 4,
  [ShipmentStatus.CANCELLED]: 4,
};

const TERMINAL_SHIPMENT_STATUSES = new Set<ShipmentStatus>([
  ShipmentStatus.DELIVERED,
  ShipmentStatus.RTO,
  ShipmentStatus.CANCELLED,
]);

function targetOrderStatusForShipment(
  shipmentStatus: ShipmentStatus
): OrderStatus | null {
  switch (shipmentStatus) {
    case ShipmentStatus.IN_TRANSIT:
    case ShipmentStatus.OUT_FOR_DELIVERY:
      return OrderStatus.SHIPPED;
    case ShipmentStatus.DELIVERED:
      return OrderStatus.DELIVERED;
    case ShipmentStatus.RTO:
      return OrderStatus.DELIVERY_EXCEPTION_RTO;
    default:
      return null;
  }
}

function resolveOrderTransitionPath(
  current: OrderStatus,
  target: OrderStatus
): OrderStatus[] {
  if (current === target) {
    return [];
  }
  if (isValidOrderTransition(current, target)) {
    return [target];
  }

  if (target === OrderStatus.DELIVERED) {
    switch (current) {
      case OrderStatus.READY_TO_SHIP:
        return [OrderStatus.SHIPPED, OrderStatus.DELIVERED];
      case OrderStatus.PROCESSING:
        return [OrderStatus.READY_TO_SHIP, OrderStatus.SHIPPED, OrderStatus.DELIVERED];
      case OrderStatus.CONFIRMED:
        return [
          OrderStatus.PROCESSING,
          OrderStatus.READY_TO_SHIP,
          OrderStatus.SHIPPED,
          OrderStatus.DELIVERED,
        ];
      default:
        return [];
    }
  }

  if (target === OrderStatus.SHIPPED) {
    switch (current) {
      case OrderStatus.PROCESSING:
        return [OrderStatus.READY_TO_SHIP, OrderStatus.SHIPPED];
      case OrderStatus.CONFIRMED:
        return [OrderStatus.PROCESSING, OrderStatus.READY_TO_SHIP, OrderStatus.SHIPPED];
      default:
        return [];
    }
  }

  if (target === OrderStatus.DELIVERY_EXCEPTION_RTO) {
    if (current === OrderStatus.READY_TO_SHIP) {
      return [OrderStatus.SHIPPED, OrderStatus.DELIVERY_EXCEPTION_RTO];
    }
  }

  return [];
}

export interface ApplyTrackingUpdateInput {
  shipmentId: string;
  nextStatus: ShipmentStatus;
  trackingUrl?: string;
  events: TrackingEventDTO[];
}

/**
 * Applies shipment status (without regressing terminal or higher-ranked states),
 * deduplicated shipment events, stepped order status transitions, and customer
 * shipping/delivery notifications in a single transaction.
 */
export async function applyShipmentTrackingUpdate(
  input: ApplyTrackingUpdateInput
): Promise<{ updated: boolean; transitionedOrderTo: OrderStatus | null }> {
  const result = await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.findFirst({
      where: { id: input.shipmentId },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            orderStatus: true,
            guestEmail: true,
            customer: { select: { email: true } },
          },
        },
      },
    });

    if (!shipment) {
      return { updated: false, transitionedOrderTo: null, emailPayload: null };
    }

    const now = new Date();
    const isCurrentTerminal = TERMINAL_SHIPMENT_STATUSES.has(shipment.status);
    const currentRank = SHIPMENT_STATUS_RANK[shipment.status];
    const nextRank = SHIPMENT_STATUS_RANK[input.nextStatus];
    const allowStatusUpdate = !isCurrentTerminal && nextRank >= currentRank;

    const effectiveStatus = allowStatusUpdate ? input.nextStatus : shipment.status;
    const statusChanged = allowStatusUpdate && shipment.status !== input.nextStatus;
    const isShippedNow =
      allowStatusUpdate &&
      (effectiveStatus === ShipmentStatus.IN_TRANSIT ||
        effectiveStatus === ShipmentStatus.OUT_FOR_DELIVERY ||
        effectiveStatus === ShipmentStatus.DELIVERED) &&
      !shipment.shippedAt;
    const isDeliveredNow =
      allowStatusUpdate &&
      effectiveStatus === ShipmentStatus.DELIVERED &&
      !shipment.deliveredAt;

    if (statusChanged || input.trackingUrl || isShippedNow || isDeliveredNow) {
      await tx.shipment.update({
        where: { id: shipment.id },
        data: {
          status: effectiveStatus,
          ...(input.trackingUrl ? { trackingUrl: input.trackingUrl } : {}),
          ...(isShippedNow ? { shippedAt: now } : {}),
          ...(isDeliveredNow ? { deliveredAt: now } : {}),
        },
      });
    }

    let insertedEvents = 0;
    for (const evt of input.events) {
      const existing = await tx.shipmentEvent.findFirst({
        where: {
          shipmentId: shipment.id,
          status: evt.status,
          occurredAt: evt.occurredAt,
        },
        select: { id: true },
      });

      if (!existing) {
        await tx.shipmentEvent.create({
          data: {
            shipmentId: shipment.id,
            status: evt.status,
            location: evt.location ?? null,
            description: evt.description ?? null,
            occurredAt: evt.occurredAt,
          },
        });
        insertedEvents += 1;
      }
    }

    const desiredOrderStatus = allowStatusUpdate
      ? targetOrderStatusForShipment(effectiveStatus)
      : null;
    let transitionedOrderTo: OrderStatus | null = null;

    if (desiredOrderStatus) {
      const steps = resolveOrderTransitionPath(
        shipment.order.orderStatus,
        desiredOrderStatus
      );
      let prevStatus = shipment.order.orderStatus;

      for (const stepStatus of steps) {
        await tx.order.update({
          where: { id: shipment.order.id },
          data: { orderStatus: stepStatus },
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId: shipment.order.id,
            fromStatus: prevStatus,
            toStatus: stepStatus,
            note: `Shipment tracking updated to ${effectiveStatus}`,
          },
        });

        prevStatus = stepStatus;
        transitionedOrderTo = stepStatus;
      }
    }

    const recipient = shipment.order.customer?.email || shipment.order.guestEmail;
    const emailPayload =
      recipient &&
      (transitionedOrderTo === OrderStatus.SHIPPED ||
        transitionedOrderTo === OrderStatus.DELIVERED)
        ? {
            type:
              transitionedOrderTo === OrderStatus.SHIPPED
                ? ("ORDER_SHIPPED" as const)
                : ("ORDER_DELIVERED" as const),
            to: recipient,
            orderNumber: shipment.order.orderNumber,
            awb: shipment.awb ?? "",
            courierName: shipment.courierName ?? "",
            trackingUrl: input.trackingUrl ?? shipment.trackingUrl ?? "",
          }
        : null;

    return {
      updated: statusChanged || insertedEvents > 0 || transitionedOrderTo !== null,
      transitionedOrderTo,
      emailPayload,
    };
  });

  if (result.emailPayload) {
    try {
      await sendOrderEmail(result.emailPayload.type, {
        to: result.emailPayload.to,
        orderNumber: result.emailPayload.orderNumber,
        awb: result.emailPayload.awb,
        courierName: result.emailPayload.courierName,
        trackingUrl: result.emailPayload.trackingUrl,
      });
    } catch {
      // Email failure is logged inside sendOrderEmail and must not fail tracking sync
    }
  }

  return {
    updated: result.updated,
    transitionedOrderTo: result.transitionedOrderTo,
  };
}
