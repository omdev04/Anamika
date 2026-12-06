"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FileText,
  Loader2,
  Package,
  Search,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";
import { OrderCancelClient } from "../account/orders/[orderNumber]/OrderCancelClient";

export interface TrackedOrderView {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  grandTotal: number;
  createdAt: string;
  shippingAddressJson: string;
  items: Array<{
    id: string;
    sku: string;
    productName: string;
    variantTitle: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    isCustomised: boolean;
    customisation: {
      line1Text: string;
      line2Text: string | null;
      categoryKey: string;
    } | null;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }>;
  shipments: Array<{
    id: string;
    awb: string | null;
    courierName: string | null;
    trackingUrl: string | null;
    status: string;
    shippedAt: string | null;
    deliveredAt: string | null;
    events: Array<{
      id: string;
      status: string;
      location: string | null;
      description: string | null;
      occurredAt: string;
    }>;
  }>;
  hasInvoice: boolean;
  cancellationEligible: boolean;
  cancellationIneligibleReason: string | null;
}

interface TrackOrderClientProps {
  initialOrderNumber?: string;
  initialToken?: string;
  initialOrder?: TrackedOrderView | null;
  initialError?: string | null;
}

export function TrackOrderClient({
  initialOrderNumber = "",
  initialToken = "",
  initialOrder = null,
  initialError = null,
}: TrackOrderClientProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState(initialToken);
  const [order, setOrder] = useState<TrackedOrderView | null>(initialOrder);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    const cleanOrder = orderNumber.trim();
    if (!cleanOrder) {
      setError("Please enter your order number.");
      return;
    }
    if (!token.trim() && !email.trim()) {
      setError("Please enter the email used at checkout or your tracking access token.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (token.trim()) params.set("token", token.trim());
      else if (email.trim()) params.set("email", email.trim());

      const res = await fetch(
        `/api/orders/${encodeURIComponent(cleanOrder)}/track?${params.toString()}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        order?: TrackedOrderView;
        error?: string;
      };
      if (!res.ok || !json.order) {
        setOrder(null);
        setError(json.error || "Could not verify or locate this order.");
        return;
      }

      setOrder(json.order);
    } catch {
      setError("Network error while looking up order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  let parsedAddress: {
    fullName?: string;
    city?: string;
    state?: string;
    pincode?: string;
  } = {};
  if (order?.shippingAddressJson) {
    try {
      parsedAddress = JSON.parse(order.shippingAddressJson) as typeof parsedAddress;
    } catch {
      parsedAddress = {};
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="max-w-2xl">
        <span className="rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          Guest &amp; Customer Tracking
        </span>
        <h1 className="mt-3 font-heading text-3xl font-bold text-brand-primary sm:text-4xl">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          Enter your order number and checkout email (or open the tracking link from your
          confirmation email) to view live dispatch status and shipment milestones.
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="mt-6 rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="track-order-number"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Order Number
            </label>
            <input
              id="track-order-number"
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="AG-XXXX-XXXX"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 font-mono text-sm uppercase text-brand-text outline-none focus:border-brand-secondary"
            />
          </div>

          <div>
            <label
              htmlFor="track-email"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Checkout Email
            </label>
            <input
              id="track-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (token) setToken("");
              }}
              placeholder="you@example.com"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm text-brand-text outline-none focus:border-brand-secondary"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="track-token"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted"
            >
              Or Guest Access Token (Auto-filled from Confirmation Link)
            </label>
            <input
              id="track-token"
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste signed tracking token if applicable"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 font-mono text-xs text-brand-text outline-none focus:border-brand-secondary"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Checking Order...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Track Order</span>
              </>
            )}
          </button>

          <Link
            href="/account"
            className="inline-flex min-h-[44px] items-center font-heading text-xs font-semibold text-brand-secondary hover:underline"
          >
            Have an account? Sign in to view all orders
          </Link>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Unable to Display Order</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {order && (
        <div className="mt-6 space-y-6">
          <div className="rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-4">
              <div>
                <p className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Order Number
                </p>
                <h2 className="mt-0.5 font-mono text-xl font-bold text-brand-primary">
                  {order.orderNumber}
                </h2>
                <p className="mt-1 text-xs text-brand-muted">
                  Placed{" "}
                  {new Date(order.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  {parsedAddress.city ? ` · Delivering to ${parsedAddress.city}, ${parsedAddress.state}` : ""}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="inline-block rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
                  {order.orderStatus.replace(/_/g, " ")}
                </span>
                <p className="mt-2 font-mono text-base font-bold text-brand-primary">
                  {formatInr(order.grandTotal)}
                </p>
                <p className="text-xs text-brand-muted">
                  {order.paymentMethod} ({order.paymentStatus})
                </p>
              </div>
            </div>

            {token.trim() && (order.hasInvoice || order.paymentStatus === "PAID") && (
              <div className="mt-4">
                <a
                  href={`/api/orders/${encodeURIComponent(order.orderNumber)}/invoice?token=${encodeURIComponent(token.trim())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-primary px-4 font-heading text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Download GST Invoice</span>
                </a>
              </div>
            )}

            <div className="mt-5">
              <h3 className="flex items-center gap-2 font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                <Package className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                <span>Items ({order.items.length})</span>
              </h3>
              <ul className="mt-3 divide-y divide-brand-border rounded-2xl border border-brand-border">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-heading text-sm font-semibold text-brand-primary">
                        {item.productName}
                      </p>
                      <p className="text-xs text-brand-muted">
                        {item.variantTitle} · Qty: {item.quantity}
                      </p>
                      {item.customisation && (
                        <p className="mt-0.5 text-xs text-brand-secondary">
                          Customised: {item.customisation.line1Text}
                          {item.customisation.line2Text
                            ? ` — ${item.customisation.line2Text}`
                            : ""}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-sm font-bold text-brand-primary">
                      {formatInr(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {order.shipments.length > 0 && (
            <div className="rounded-2xl border border-brand-border bg-white p-5">
              <h3 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
                <Truck className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                <span>Shipment Milestones</span>
              </h3>
              <div className="mt-3 space-y-3">
                {order.shipments.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-brand-border bg-brand-bg/30 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-heading font-bold text-brand-primary">
                          {s.courierName || "Courier"} · {s.status.replace(/_/g, " ")}
                        </p>
                        {s.awb && <p className="font-mono text-brand-muted">AWB: {s.awb}</p>}
                      </div>
                      {s.trackingUrl && (
                        <a
                          href={s.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-primary px-4 font-heading text-xs font-semibold text-brand-primary"
                        >
                          <span>Track Shipment</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {s.events && s.events.length > 0 && (
                      <ol className="mt-3 space-y-1.5 border-t border-brand-border/70 pt-3">
                        {s.events.map((ev) => (
                          <li
                            key={ev.id}
                            className="flex flex-col justify-between gap-1 text-[11px] sm:flex-row sm:items-center"
                          >
                            <div>
                              <span className="font-semibold text-brand-primary">
                                {ev.status.replace(/_/g, " ")}
                              </span>
                              {ev.location ? ` · ${ev.location}` : ""}
                              {ev.description ? (
                                <span className="text-brand-muted"> — {ev.description}</span>
                              ) : null}
                            </div>
                            <span className="font-mono text-brand-muted">
                              {new Date(ev.occurredAt).toLocaleString("en-IN")}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {order.statusHistory.length > 0 && (
            <div className="rounded-2xl border border-brand-border bg-white p-5">
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
                Status Timeline
              </h3>
              <ol className="mt-3 space-y-2 text-xs">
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
                    <span className="font-mono text-[11px] text-brand-muted">
                      {new Date(h.createdAt).toLocaleString("en-IN")}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {token.trim() ? (
            <OrderCancelClient
              orderNumber={order.orderNumber}
              initialStatus={order.orderStatus}
              eligible={order.cancellationEligible}
              ineligibleReason={order.cancellationIneligibleReason}
              accessToken={token.trim()}
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-brand-bg/50 p-4 text-xs text-brand-muted">
              To submit a cancellation request as a guest, open the secure tracking link from your
              order confirmation email or{" "}
              <Link href="/account/login" className="font-semibold text-brand-secondary underline">
                sign in to your account
              </Link>
              .
            </div>
          )}
        </div>
      )}
    </div>
  );
}
