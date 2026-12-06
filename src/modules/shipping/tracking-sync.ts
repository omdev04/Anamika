import { OrderStatus, ShipmentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendOrderEmail } from "@/modules/notifications/email";
import { isValidOrderTransition } from "@/modules/orders/state-machine";
import type { TrackingEventDTO } from "./provider";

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

export interface ApplyTrackingUpdateInput {
  shipmentId: string;
  nextStatus: ShipmentStatus;
  trackingUrl?: string;
  events: TrackingEventDTO[];
}

/**
 * Applies shipment status, deduplicated shipment events, order status transitions,
 * and customer shipping/delivery notifications in a single transaction.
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
    const statusChanged = shipment.status !== input.nextStatus;
    const isShippedNow =
      (input.nextStatus === ShipmentStatus.IN_TRANSIT ||
        input.nextStatus === ShipmentStatus.OUT_FOR_DELIVERY) &&
      !shipment.shippedAt;
    const isDeliveredNow =
      input.nextStatus === ShipmentStatus.DELIVERED && !shipment.deliveredAt;

    if (statusChanged || input.trackingUrl || isShippedNow || isDeliveredNow) {
      await tx.shipment.update({
        where: { id: shipment.id },
        data: {
          status: input.nextStatus,
          ...(input.trackingUrl ? { trackingUrl: input.trackingUrl } : {}),
          ...(isShippedNow ? { shippedAt: now } : {}),
          ...(isDeliveredNow ? { deliveredAt: now } : {}),
        },
      });
    }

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
      }
    }

    const desiredOrderStatus = targetOrderStatusForShipment(input.nextStatus);
    let transitionedOrderTo: OrderStatus | null = null;

    if (
      desiredOrderStatus &&
      isValidOrderTransition(shipment.order.orderStatus, desiredOrderStatus)
    ) {
      await tx.order.update({
        where: { id: shipment.order.id },
        data: { orderStatus: desiredOrderStatus },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: shipment.order.id,
          fromStatus: shipment.order.orderStatus,
          toStatus: desiredOrderStatus,
          note: `Shipment tracking updated to ${input.nextStatus}`,
        },
      });

      transitionedOrderTo = desiredOrderStatus;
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
      updated: statusChanged || input.events.length > 0 || transitionedOrderTo !== null,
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
