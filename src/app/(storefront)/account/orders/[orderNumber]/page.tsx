import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Package,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/modules/auth/session";
import { POLICY_NOTICE } from "@/modules/checkout/service";
import { evaluateOrderCancellationEligibility } from "@/modules/orders/service";
import { OrderCancelClient } from "./OrderCancelClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View order items, shipment tracking, GST invoice, and cancellation options.",
};

interface ParsedAddress {
  fullName?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  if (!process.env.DATABASE_URL) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:px-6">
        <div className="rounded-3xl border border-brand-border bg-white p-8">
          <h1 className="font-heading text-2xl font-bold text-brand-primary">
            Order Details Unavailable
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            The order database is currently unavailable. Please try again shortly.
          </p>
          <Link
            href="/account"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
          >
            Back to Account
          </Link>
        </div>
      </div>
    );
  }

  const sessionUser = await getSessionUser().catch(() => null);
  if (!sessionUser || sessionUser.type !== "CUSTOMER") {
    redirect(`/account/login?next=${encodeURIComponent(`/account/orders/${orderNumber}`)}`);
  }

  const order = await prisma.order
    .findUnique({
      where: { orderNumber },
      include: {
        items: {
          include: { customisation: true },
        },
        statusHistory: {
          orderBy: { createdAt: "asc" },
        },
        shipments: {
          include: {
            events: { orderBy: { occurredAt: "desc" } },
          },
          orderBy: { createdAt: "desc" },
        },
        invoice: true,
      },
    })
    .catch(() => null);

  if (!order || order.customerId !== sessionUser.id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-brand-border bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-bold text-brand-primary">
            Order Not Found
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Order <span className="font-mono font-semibold">{orderNumber}</span> was not found in
            your account.
          </p>
          <Link
            href="/account"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
          >
            Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  let shippingAddress: ParsedAddress = {};
  try {
    shippingAddress = JSON.parse(order.shippingAddressJson) as ParsedAddress;
  } catch {
    shippingAddress = {};
  }

  const cancellation = evaluateOrderCancellationEligibility(order);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/account"
          className="inline-flex min-h-[44px] items-center gap-1.5 font-heading text-xs font-semibold text-brand-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Orders</span>
        </Link>

        {(order.invoice ||
          order.paymentStatus === "PAID" ||
          order.orderStatus === "CONFIRMED" ||
          order.orderStatus === "DELIVERED") && (
          <a
            href={`/api/orders/${encodeURIComponent(order.orderNumber)}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Download GST Invoice</span>
          </a>
        )}
      </div>

      <div className="space-y-6">
        <div className="rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-5">
            <div>
              <span className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
                Order Summary
              </span>
              <h1 className="mt-1 font-mono text-2xl font-bold text-brand-primary">
                {order.orderNumber}
              </h1>
              <p className="mt-1 text-xs text-brand-muted">
                Placed on{" "}
                {order.createdAt.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="inline-block rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
                {order.orderStatus.replace(/_/g, " ")}
              </span>
              <p className="mt-2 font-heading text-lg font-bold tabular-nums text-brand-primary">
                {formatInr(Number(order.grandTotal))}
              </p>
              <p className="text-xs text-brand-muted">
                {order.paymentMethod} · {order.paymentStatus}
              </p>
            </div>
          </div>

          {/* Items */}
          <div className="mt-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
              <Package className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
              <span>Items ({order.items.length})</span>
            </h2>
            <ul className="mt-3 divide-y divide-brand-border rounded-2xl border border-brand-border">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-semibold text-brand-primary">
                      {item.productName}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {item.variantTitle} · SKU:{" "}
                      <span className="font-mono">{item.sku}</span> · Qty: {item.quantity}
                    </p>
                    {item.customisation && (
                      <p className="mt-1 text-xs text-brand-secondary">
                        Customisation: {item.customisation.line1Text}
                        {item.customisation.line2Text
                          ? ` — ${item.customisation.line2Text}`
                          : ""}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 font-heading text-sm font-bold tabular-nums text-brand-primary">
                    {formatInr(Number(item.lineTotal))}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Address & Totals */}
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-brand-border p-4">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                Delivery Address
              </h3>
              <div className="mt-2 space-y-0.5 text-xs text-brand-text">
                {shippingAddress.fullName && (
                  <p className="font-semibold text-brand-primary">
                    {shippingAddress.fullName}
                  </p>
                )}
                {shippingAddress.addressLine1 && <p>{shippingAddress.addressLine1}</p>}
                {shippingAddress.addressLine2 && <p>{shippingAddress.addressLine2}</p>}
                <p>
                  {[shippingAddress.city, shippingAddress.state, shippingAddress.pincode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {shippingAddress.phone && (
                  <p className="pt-1">Phone: {shippingAddress.phone}</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-brand-border p-4">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                Price Breakdown
              </h3>
              <dl className="mt-2 space-y-1.5 text-xs text-brand-text">
                <div className="flex justify-between">
                  <dt className="text-brand-muted">Subtotal</dt>
                  <dd className="font-heading font-semibold tabular-nums">{formatInr(Number(order.subtotal))}</dd>
                </div>
                {Number(order.discountTotal) > 0 && (
                  <div className="flex justify-between text-brand-secondary">
                    <dt>Discount</dt>
                    <dd className="font-heading font-semibold tabular-nums">
                      -{formatInr(Number(order.discountTotal))}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-brand-muted">Shipping</dt>
                  <dd className="font-heading font-semibold tabular-nums">
                    {Number(order.shippingTotal) === 0
                      ? "FREE"
                      : formatInr(Number(order.shippingTotal))}
                  </dd>
                </div>
                {Number(order.taxTotal) > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-brand-muted">GST</dt>
                    <dd className="font-heading font-semibold tabular-nums">{formatInr(Number(order.taxTotal))}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-brand-border pt-2 font-heading text-sm font-bold text-brand-primary">
                  <dt>Grand Total</dt>
                  <dd className="font-heading tabular-nums">{formatInr(Number(order.grandTotal))}</dd>
                </div>
              </dl>
            </div>
          </div>

          <p className="mt-5 rounded-xl bg-brand-bg/60 p-3.5 text-xs text-brand-muted">
            {POLICY_NOTICE}
          </p>
        </div>

        {/* Shipments & Tracking */}
        {order.shipments.length > 0 && (
          <div className="rounded-2xl border border-brand-border bg-white p-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
              <Truck className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
              <span>Shipment Tracking</span>
            </h2>
            <div className="mt-4 space-y-4">
              {order.shipments.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-brand-border bg-brand-bg/30 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-heading font-bold text-brand-primary">
                        {s.courierName || s.provider} · {s.status.replace(/_/g, " ")}
                      </p>
                      {s.awb && (
                        <p className="mt-0.5 font-mono text-brand-muted">
                          AWB: {s.awb}
                        </p>
                      )}
                    </div>
                    {s.trackingUrl && (
                      <a
                        href={s.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-primary px-4 font-heading text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
                      >
                        <span>Track Courier</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {s.events.length > 0 && (
                    <ul className="mt-3 space-y-2 border-t border-brand-border pt-3">
                      {s.events.map((ev) => (
                        <li key={ev.id} className="flex flex-wrap justify-between gap-2">
                          <span className="font-medium text-brand-text">
                            {ev.status}
                            {ev.location ? ` (${ev.location})` : ""}
                            {ev.description ? ` — ${ev.description}` : ""}
                          </span>
                          <span className="font-mono text-[11px] text-brand-muted">
                            {ev.occurredAt.toLocaleString("en-IN")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Status Timeline */}
        {order.statusHistory.length > 0 && (
          <div className="rounded-2xl border border-brand-border bg-white p-5">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
              Order Status History
            </h2>
            <ol className="mt-3 space-y-2.5 text-xs">
              {order.statusHistory.map((h) => (
                <li
                  key={h.id}
                  className="flex flex-col justify-between gap-1 rounded-xl border border-brand-border/70 px-3.5 py-2.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-heading font-bold text-brand-primary">
                      {h.toStatus.replace(/_/g, " ")}
                    </span>
                    {h.note && <p className="mt-0.5 text-brand-muted">{h.note}</p>}
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-brand-muted">
                    {h.createdAt.toLocaleString("en-IN")}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Cancellation */}
        <OrderCancelClient
          orderNumber={order.orderNumber}
          initialStatus={order.orderStatus}
          eligible={cancellation.eligible}
          ineligibleReason={cancellation.reason}
        />
      </div>
    </div>
  );
}
