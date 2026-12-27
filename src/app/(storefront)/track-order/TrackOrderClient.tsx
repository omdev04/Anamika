"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Package,
  Search,
  ShieldAlert,
  Truck,
  XCircle,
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

const PROGRESS_STEPS = [
  { key: "PENDING_PAYMENT", label: "Order Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Processing" },
  { key: "READY_TO_SHIP", label: "Ready to Ship" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

function getStepIndex(orderStatus: string): number {
  switch (orderStatus) {
    case "DELIVERED":
      return 5;
    case "SHIPPED":
    case "IN_TRANSIT":
    case "OUT_FOR_DELIVERY":
      return 4;
    case "READY_TO_SHIP":
      return 3;
    case "PROCESSING":
    case "PACKED":
      return 2;
    case "CONFIRMED":
      return 1;
    case "PENDING_PAYMENT":
    default:
      return 0;
  }
}

function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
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
  const [showTokenInput, setShowTokenInput] = useState(Boolean(initialToken));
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
      setError("Please enter the email used at checkout.");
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
        setError(json.error || "Order not found. Check your order number and checkout email.");
        return;
      }

      setOrder(json.order);
    } catch {
      setError("Network error while fetching tracking details.");
    } finally {
      setLoading(false);
    }
  }

  let parsedAddress: { city?: string; state?: string; pincode?: string } = {};
  if (order?.shippingAddressJson) {
    try {
      parsedAddress = JSON.parse(order.shippingAddressJson) as typeof parsedAddress;
    } catch {
      parsedAddress = {};
    }
  }

  const isExceptionOrCancelled =
    order?.orderStatus === "CANCELLED" ||
    order?.orderStatus === "CANCELLATION_REQUESTED" ||
    order?.orderStatus === "DELIVERY_EXCEPTION_RTO" ||
    order?.orderStatus === "REFUNDED";
  const activeStep = order ? getStepIndex(order.orderStatus) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Lookup Bar */}
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-secondary">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Live Order Tracking
            </span>
            <h1 className="mt-2.5 text-2xl font-bold text-brand-primary sm:text-3xl">
              Track Your Order
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              Enter your order number and checkout email to view real-time status &amp; courier
              updates.
            </p>
          </div>
          <Link
            href="/account/login"
            className="text-xs font-semibold text-brand-secondary hover:underline"
          >
            Sign in to view all orders →
          </Link>
        </div>

        <form onSubmit={handleLookup} className="mt-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label
                htmlFor="track-order-number"
                className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Order Number
              </label>
              <input
                id="track-order-number"
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g. AG-MXNJME4S-F86E"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 font-mono text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="track-order-email"
                className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Checkout Email
              </label>
              <input
                id="track-order-email"
                type="email"
                required={!token.trim()}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@hospital.in"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-end md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{loading ? "Checking..." : "Track"}</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTokenInput((v) => !v)}
              className="text-xs font-medium text-brand-muted underline-offset-4 hover:text-brand-primary hover:underline"
            >
              {showTokenInput ? "Hide tracking token" : "Have a signed tracking token?"}
            </button>
          </div>

          {showTokenInput && (
            <div className="mt-2">
              <input
                id="track-order-token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste signed tracking token from confirmation email"
                className="min-h-[40px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 font-mono text-xs text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}
      </div>

      {/* Tracked Order Results */}
      {order && (
        <div className="mt-6 space-y-6">
          {/* Visual Progress Stepper */}
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Order Number
                </p>
                <h2 className="font-mono text-xl font-bold text-brand-primary">
                  {order.orderNumber}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-brand-muted">
                  <MapPin className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Placed{" "}
                  {new Date(order.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                  {parsedAddress.city
                    ? ` • Delivering to ${parsedAddress.city}, ${parsedAddress.state || ""}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right">
                  <p className="font-heading text-xl font-bold tracking-tight text-brand-primary tabular-nums">
                    {formatInr(order.grandTotal)}
                  </p>
                  <p className="text-[11px] font-semibold uppercase text-brand-muted">
                    {order.paymentMethod} • {order.paymentStatus}
                  </p>
                </div>

                {order.hasInvoice && (
                  <a
                    href={`/api/orders/${encodeURIComponent(order.orderNumber)}/invoice${
                      token.trim() ? `?token=${encodeURIComponent(token.trim())}` : ""
                    }`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-brand-primary bg-white px-4 text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Invoice PDF</span>
                  </a>
                )}
              </div>
            </div>

            {isExceptionOrCancelled ? (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
                <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Order Status: {formatStatusLabel(order.orderStatus)}</span>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-3 gap-y-4 gap-x-2 sm:grid-cols-6">
                {PROGRESS_STEPS.map((step, idx) => {
                  const completed = idx <= activeStep;
                  const current = idx === activeStep;
                  return (
                    <div key={step.key} className="relative flex flex-col items-center text-center">
                      {idx < PROGRESS_STEPS.length - 1 && (
                        <div
                          className={`absolute left-1/2 top-4 hidden h-0.5 w-full sm:block ${
                            idx < activeStep ? "bg-brand-primary" : "bg-brand-border"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <div
                        className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                          completed
                            ? "border-brand-primary bg-brand-primary text-white"
                            : "border-brand-border bg-white text-brand-muted"
                        } ${current ? "ring-4 ring-brand-mint" : ""}`}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3 w-3" aria-hidden="true" />
                        )}
                      </div>
                      <span
                        className={`mt-2 text-[11px] font-semibold sm:text-xs ${
                          completed ? "text-brand-primary" : "text-brand-muted"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2-Column Details + Timeline */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Items & Courier */}
            <div className="space-y-6 lg:col-span-7">
              {order.shipments.length > 0 && (
                <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-brand-primary">
                      Courier &amp; Shipment
                    </h3>
                  </div>

                  <div className="mt-4 space-y-3">
                    {order.shipments.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-brand-border bg-brand-bg/60 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-brand-primary">
                              {s.courierName || "NimbusPost Courier"}
                            </p>
                            {s.awb && (
                              <p className="mt-0.5 font-mono text-xs text-brand-muted">
                                AWB: {s.awb}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-brand-mint px-3 py-1 text-xs font-semibold text-brand-primary">
                              {formatStatusLabel(s.status)}
                            </span>
                            {s.trackingUrl && (
                              <a
                                href={s.trackingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-brand-primary px-3 py-1 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
                              >
                                <span>Live Link</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>

                        {s.events.length > 0 && (
                          <ul className="mt-3 space-y-1.5 border-t border-brand-border pt-3 text-xs text-brand-muted">
                            {s.events.slice(0, 4).map((ev) => (
                              <li key={ev.id} className="flex items-start justify-between gap-2">
                                <span>
                                  <strong className="text-brand-primary">{ev.status}</strong>
                                  {ev.location ? ` (${ev.location})` : ""}
                                  {ev.description ? ` — ${ev.description}` : ""}
                                </span>
                                <span className="shrink-0 font-mono text-[11px]">
                                  {new Date(ev.occurredAt).toLocaleString("en-IN")}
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

              <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-brand-primary">
                    Items ({order.items.length})
                  </h3>
                </div>

                <div className="mt-4 divide-y divide-brand-border">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div>
                        <p className="text-sm font-semibold text-brand-primary">
                          {item.productName}
                        </p>
                        <p className="text-xs text-brand-muted">
                          {item.variantTitle} • Qty: {item.quantity}
                        </p>
                        {item.customisation && (
                          <p className="mt-1 inline-block rounded-lg bg-brand-mint/50 px-2.5 py-0.5 text-[11px] font-medium text-brand-primary">
                            Name Plate: {item.customisation.categoryKey} —{" "}
                            {item.customisation.line1Text}
                            {item.customisation.line2Text ? ` (${item.customisation.line2Text})` : ""}
                          </p>
                        )}
                      </div>
                      <span className="font-heading text-sm font-bold tracking-tight text-brand-primary tabular-nums">
                        {formatInr(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-1.5 border-t border-brand-border pt-4 text-xs text-brand-muted">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-heading font-medium tabular-nums">{formatInr(order.subtotal)}</span>
                  </div>
                  {order.discountTotal > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span className="font-heading font-medium tabular-nums">-{formatInr(order.discountTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="font-heading font-medium tabular-nums">
                      {order.shippingTotal === 0 ? "FREE" : formatInr(order.shippingTotal)}
                    </span>
                  </div>
                  {order.taxTotal > 0 && (
                    <div className="flex justify-between">
                      <span>Tax (GST Included)</span>
                      <span className="font-heading font-medium tabular-nums">{formatInr(order.taxTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-brand-border pt-2 text-sm font-bold text-brand-primary">
                    <span>Grand Total</span>
                    <span className="font-heading tracking-tight tabular-nums">{formatInr(order.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Vertical Status Timeline & Actions */}
            <div className="space-y-6 lg:col-span-5">
              {order.statusHistory.length > 0 && (
                <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-brand-primary">
                      Activity Timeline
                    </h3>
                  </div>

                  <ol className="mt-5 space-y-5 border-l-2 border-brand-border pl-4">
                    {order.statusHistory.map((h, idx) => {
                      const isLatest = idx === order.statusHistory.length - 1;
                      return (
                        <li key={h.id} className="relative">
                          <span
                            className={`absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                              isLatest ? "bg-brand-secondary ring-2 ring-brand-mint" : "bg-brand-primary"
                            }`}
                            aria-hidden="true"
                          />
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-brand-primary">
                              {formatStatusLabel(h.toStatus)}
                            </p>
                            <span className="shrink-0 font-mono text-[11px] text-brand-muted">
                              {new Date(h.createdAt).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          {h.note && <p className="mt-0.5 text-xs text-brand-muted">{h.note}</p>}
                        </li>
                      );
                    })}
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
                <div className="rounded-2xl border border-brand-border bg-white p-5 text-xs text-brand-muted shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" aria-hidden="true" />
                    <p className="leading-relaxed">
                      To cancel an order before dispatch, open the tracking link from your order
                      confirmation email or{" "}
                      <Link
                        href="/account/login"
                        className="font-semibold text-brand-primary underline underline-offset-4"
                      >
                        sign in to your account
                      </Link>
                      .
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
