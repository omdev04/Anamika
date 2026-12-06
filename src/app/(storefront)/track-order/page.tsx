import type { Metadata } from "next";
import { getSessionUser } from "@/modules/auth/session";
import {
  OrderAccessDeniedError,
  evaluateOrderCancellationEligibility,
  lookupOrderForTracking,
} from "@/modules/orders/service";
import { OrderNotFoundError } from "@/modules/orders/state-machine";
import { TrackOrderClient, type TrackedOrderView } from "./TrackOrderClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Your Order",
  description:
    "Track your Anamika Garments order status, courier AWB milestones, and GST invoice using your order number.",
  alternates: { canonical: "/track-order" },
};

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ orderNumber?: string; token?: string }>;
}) {
  const { orderNumber, token } = await searchParams;
  let initialOrder: TrackedOrderView | null = null;
  let initialError: string | null = null;

  if (orderNumber?.trim() && token?.trim() && process.env.DATABASE_URL) {
    try {
      const sessionUser = await getSessionUser().catch(() => null);
      const order = await lookupOrderForTracking({
        orderNumber: orderNumber.trim(),
        accessToken: token.trim(),
        customerId: sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined,
      });
      const cancellation = evaluateOrderCancellationEligibility(order);

      initialOrder = {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        subtotal: Number(order.subtotal),
        discountTotal: Number(order.discountTotal),
        shippingTotal: Number(order.shippingTotal),
        taxTotal: Number(order.taxTotal),
        grandTotal: Number(order.grandTotal),
        createdAt: order.createdAt.toISOString(),
        shippingAddressJson: order.shippingAddressJson,
        items: order.items.map((item) => ({
          id: item.id,
          sku: item.sku,
          productName: item.productName,
          variantTitle: item.variantTitle,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          lineTotal: Number(item.lineTotal),
          isCustomised: item.isCustomised,
          customisation: item.customisation
            ? {
                line1Text: item.customisation.line1Text,
                line2Text: item.customisation.line2Text,
                categoryKey: item.customisation.categoryKey,
              }
            : null,
        })),
        statusHistory: order.statusHistory.map((h) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note,
          createdAt: h.createdAt.toISOString(),
        })),
        shipments: order.shipments.map((s) => ({
          id: s.id,
          awb: s.awb,
          courierName: s.courierName,
          trackingUrl: s.trackingUrl,
          status: s.status,
          shippedAt: s.shippedAt ? s.shippedAt.toISOString() : null,
          deliveredAt: s.deliveredAt ? s.deliveredAt.toISOString() : null,
          events: s.events.map((e) => ({
            id: e.id,
            status: e.status,
            location: e.location,
            description: e.description,
            occurredAt: e.occurredAt.toISOString(),
          })),
        })),
        hasInvoice: Boolean(order.invoice),
        cancellationEligible: cancellation.eligible,
        cancellationIneligibleReason: cancellation.reason,
      };
    } catch (err) {
      if (
        err instanceof OrderAccessDeniedError ||
        err instanceof OrderNotFoundError
      ) {
        initialError = err.message;
      } else {
        initialError = "Unable to verify order tracking details right now.";
      }
    }
  }

  return (
    <TrackOrderClient
      initialOrderNumber={orderNumber?.trim() || ""}
      initialToken={token?.trim() || ""}
      initialOrder={initialOrder}
      initialError={initialError}
    />
  );
}
