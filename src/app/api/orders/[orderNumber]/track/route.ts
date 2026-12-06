import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, getSessionUser } from "@/modules/auth/session";
import {
  OrderAccessDeniedError,
  evaluateOrderCancellationEligibility,
  lookupOrderForTracking,
} from "@/modules/orders/service";
import { OrderNotFoundError } from "@/modules/orders/state-machine";

const TRACK_RATE_LIMIT = 30;
const TRACK_WINDOW_MS = 15 * 60 * 1000;

export async function GET(
  req: Request,
  context: { params: Promise<{ orderNumber: string }> }
): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rl = checkRateLimit(
    `orders:track:${ip}`,
    TRACK_RATE_LIMIT,
    TRACK_WINDOW_MS
  );
  if (!rl.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many tracking lookups. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }

  const { orderNumber } = await context.params;
  const url = new URL(req.url);
  const accessToken =
    url.searchParams.get("token")?.trim() ||
    req.headers.get("x-order-token")?.trim() ||
    undefined;
  const email = url.searchParams.get("email")?.trim() || undefined;

  const sessionUser = await getSessionUser(req).catch(() => null);
  const customerId =
    sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;

  try {
    const order = await lookupOrderForTracking({
      orderNumber,
      accessToken,
      email,
      customerId,
    });

    const cancellation = evaluateOrderCancellationEligibility(order);

    return NextResponse.json(
      {
        order: {
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          subtotal: Number(order.subtotal),
          discountTotal: Number(order.discountTotal),
          shippingTotal: Number(order.shippingTotal),
          taxTotal: Number(order.taxTotal),
          grandTotal: Number(order.grandTotal),
          createdAt: order.createdAt,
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
            createdAt: h.createdAt,
          })),
          shipments: order.shipments.map((s) => ({
            id: s.id,
            awb: s.awb,
            courierName: s.courierName,
            trackingUrl: s.trackingUrl,
            status: s.status,
            shippedAt: s.shippedAt,
            deliveredAt: s.deliveredAt,
            events: s.events.map((e) => ({
              id: e.id,
              status: e.status,
              location: e.location,
              description: e.description,
              occurredAt: e.occurredAt,
            })),
          })),
          hasInvoice: Boolean(order.invoice),
          cancellationEligible: cancellation.eligible,
          cancellationIneligibleReason: cancellation.reason,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (
      err instanceof OrderAccessDeniedError ||
      err instanceof OrderNotFoundError
    ) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to look up order tracking right now." },
      { status: 500 }
    );
  }
}
