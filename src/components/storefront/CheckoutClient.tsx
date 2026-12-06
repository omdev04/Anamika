"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Truck,
} from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";
import type { CartSummary } from "@/modules/cart/service";

interface CheckoutClientProps {
  initialSummary: CartSummary;
  customerEmail?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
}

interface PlacedOrderResult {
  deduplicated: boolean;
  accessToken: string;
  razorpay?: {
    keyId: string;
    razorpayOrderId: string;
    amount: number;
    currency: string;
  } | null;
  order: {
    id: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    paymentMethod: string;
    grandTotal: number;
  };
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: RazorpayFailureResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const INDIAN_STATES = [
  { code: "AN", name: "Andaman and Nicobar Islands" },
  { code: "AP", name: "Andhra Pradesh" },
  { code: "AR", name: "Arunachal Pradesh" },
  { code: "AS", name: "Assam" },
  { code: "BR", name: "Bihar" },
  { code: "CH", name: "Chandigarh" },
  { code: "CG", name: "Chhattisgarh" },
  { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "DL", name: "Delhi" },
  { code: "GA", name: "Goa" },
  { code: "GJ", name: "Gujarat" },
  { code: "HR", name: "Haryana" },
  { code: "HP", name: "Himachal Pradesh" },
  { code: "JK", name: "Jammu and Kashmir" },
  { code: "JH", name: "Jharkhand" },
  { code: "KA", name: "Karnataka" },
  { code: "KL", name: "Kerala" },
  { code: "LA", name: "Ladakh" },
  { code: "LD", name: "Lakshadweep" },
  { code: "MP", name: "Madhya Pradesh" },
  { code: "MH", name: "Maharashtra" },
  { code: "MN", name: "Manipur" },
  { code: "ML", name: "Meghalaya" },
  { code: "MZ", name: "Mizoram" },
  { code: "NL", name: "Nagaland" },
  { code: "OD", name: "Odisha" },
  { code: "PY", name: "Puducherry" },
  { code: "PB", name: "Punjab" },
  { code: "RJ", name: "Rajasthan" },
  { code: "SK", name: "Sikkim" },
  { code: "TN", name: "Tamil Nadu" },
  { code: "TG", name: "Telangana" },
  { code: "TR", name: "Tripura" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "UK", name: "Uttarakhand" },
  { code: "WB", name: "West Bengal" },
];

export function CheckoutClient({
  initialSummary,
  customerEmail,
  customerName,
  customerPhone,
}: CheckoutClientProps) {
  const router = useRouter();
  const [summary, setSummary] = useState<CartSummary>(initialSummary);
  const [email, setEmail] = useState(customerEmail ?? "");
  const [fullName, setFullName] = useState(customerName ?? "");
  const [phone, setPhone] = useState(customerPhone ?? "");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("MH");
  const [pincode, setPincode] = useState("");
  const [gstin, setGstin] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "COD">("RAZORPAY");
  const [policyAccepted, setPolicyAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderResult | null>(null);

  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `chk_${crypto.randomUUID()}`;
    }
    return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }, []);

  const selectedStateName =
    INDIAN_STATES.find((s) => s.code === stateCode)?.name ?? stateCode;

  const handleStateChange = async (nextStateCode: string) => {
    setStateCode(nextStateCode);
    try {
      const res = await fetch(
        `/api/cart?stateCode=${encodeURIComponent(nextStateCode)}`
      );
      if (res.ok) {
        const updated = (await res.json()) as CartSummary;
        setSummary(updated);
      }
    } catch {
      // ignore preview refresh errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!policyAccepted) {
      setError(
        "Please accept the No Replacement / No Return policy before placing your order."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          paymentMethod,
          policyAccepted,
          guestEmail: email.trim() || undefined,
          guestPhone: phone.trim(),
          gstin: gstin.trim().toUpperCase() || undefined,
          customerNotes: customerNotes.trim() || undefined,
          shippingAddress: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            addressLine1: addressLine1.trim(),
            addressLine2: addressLine2.trim() || undefined,
            city: city.trim(),
            state: selectedStateName,
            stateCode,
            pincode: pincode.trim(),
            country: "India",
          },
        }),
      });

      const data = (await res.json()) as PlacedOrderResult & { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to place order. Please review your details.");
        setSubmitting(false);
        return;
      }

      const successUrl = `/order-success/${encodeURIComponent(
        data.order.orderNumber
      )}?token=${encodeURIComponent(data.accessToken)}`;

      if (paymentMethod === "RAZORPAY" && data.razorpay) {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded || !window.Razorpay) {
          setError(
            "Unable to load Razorpay Checkout. Please check your connection and retry."
          );
          setSubmitting(false);
          return;
        }

        const rzp = new window.Razorpay({
          key: data.razorpay.keyId,
          amount: data.razorpay.amount,
          currency: data.razorpay.currency,
          name: "Anamika Garments",
          description: `Order ${data.order.orderNumber}`,
          order_id: data.razorpay.razorpayOrderId,
          prefill: {
            name: fullName.trim(),
            email: email.trim() || undefined,
            contact: phone.trim(),
          },
          theme: {
            color: "#1B3B36",
          },
          handler: async (response: RazorpaySuccessResponse) => {
            try {
              const verifyRes = await fetch("/api/payments/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: data.order.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  accessToken: data.accessToken,
                }),
              });

              if (!verifyRes.ok) {
                const verifyErr = (await verifyRes.json().catch(() => ({}))) as {
                  error?: string;
                };
                setError(
                  verifyErr.error ||
                    "Payment verification failed. If amount was debited, it will reconcile via webhook."
                );
                setSubmitting(false);
                return;
              }

              router.push(successUrl);
            } catch {
              setError(
                "Network error verifying payment. Please check your order confirmation."
              );
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setError("Payment window closed before completion. You can retry safely.");
              setSubmitting(false);
            },
          },
        });

        rzp.on("payment.failed", (failure: RazorpayFailureResponse) => {
          setError(
            failure.error?.description || "Payment failed. Please try another method."
          );
          setSubmitting(false);
        });

        rzp.open();
        return;
      }

      setPlacedOrder(data);
      router.push(successUrl);
    } catch {
      setError("Network error while placing order. Please retry safely.");
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-brand-border bg-white p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-mint text-brand-secondary">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-heading text-2xl font-bold text-brand-primary">
          Order Placed Successfully
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          Order Number:{" "}
          <span className="font-mono font-bold text-brand-primary">
            {placedOrder.order.orderNumber}
          </span>
        </p>
        <div className="mt-5 rounded-2xl border border-brand-border bg-brand-bg/60 p-4 text-left text-xs text-brand-text">
          <p>
            <span className="font-semibold">Status:</span> {placedOrder.order.orderStatus}
          </p>
          <p className="mt-1">
            <span className="font-semibold">Payment:</span> {placedOrder.order.paymentMethod} (
            {placedOrder.order.paymentStatus})
          </p>
          <p className="mt-1">
            <span className="font-semibold">Total Payable:</span>{" "}
            <span className="font-mono font-bold">
              {formatInr(placedOrder.order.grandTotal)}
            </span>
          </p>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (summary.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-brand-border bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-2xl font-bold text-brand-primary">
          Your Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          Add items to your cart before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-semibold text-brand-primary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            No replacement or return. Please check the{" "}
            <Link href="/size-chart" className="underline underline-offset-2">
              size chart
            </Link>{" "}
            before ordering.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        <section className="space-y-4 rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-heading text-lg font-bold text-brand-primary">
            1. Contact & Shipping Address
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="doctor@hospital.org"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Anamika Sharma"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Address Line 1 *
              </label>
              <input
                type="text"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Flat / Ward / Street"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Address Line 2 (Optional)
              </label>
              <input
                type="text"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                placeholder="Hospital Campus / Landmark"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                State *
              </label>
              <select
                value={stateCode}
                onChange={(e) => handleStateChange(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Pincode *
              </label>
              <input
                type="text"
                required
                pattern="\d{6}"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="400001"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 font-mono text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Buyer GSTIN (Optional)
              </label>
              <input
                type="text"
                maxLength={15}
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="27AABCU9603R1ZM"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 font-mono text-sm uppercase focus:border-brand-secondary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-heading text-xs font-semibold text-brand-primary">
                Order Notes (Optional)
              </label>
              <input
                type="text"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Delivery instructions"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm focus:border-brand-secondary focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-heading text-lg font-bold text-brand-primary">
            2. Payment Method
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                paymentMethod === "RAZORPAY"
                  ? "border-brand-primary bg-brand-mint/30"
                  : "border-brand-border bg-white"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="RAZORPAY"
                checked={paymentMethod === "RAZORPAY"}
                onChange={() => setPaymentMethod("RAZORPAY")}
                className="h-4 w-4 accent-brand-primary"
              />
              <CreditCard className="h-5 w-5 text-brand-primary" aria-hidden="true" />
              <div>
                <p className="font-heading text-sm font-bold text-brand-primary">
                  Online Payment
                </p>
                <p className="text-xs text-brand-muted">UPI, Cards, Netbanking</p>
              </div>
            </label>

            <label
              className={`flex min-h-[56px] items-center gap-3 rounded-2xl border p-4 transition ${
                !summary.codEligible
                  ? "cursor-not-allowed border-brand-border/60 bg-gray-50 opacity-60"
                  : paymentMethod === "COD"
                    ? "cursor-pointer border-brand-primary bg-brand-mint/30"
                    : "cursor-pointer border-brand-border bg-white"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="COD"
                disabled={!summary.codEligible}
                checked={paymentMethod === "COD"}
                onChange={() => setPaymentMethod("COD")}
                className="h-4 w-4 accent-brand-primary"
              />
              <Truck className="h-5 w-5 text-brand-primary" aria-hidden="true" />
              <div>
                <p className="font-heading text-sm font-bold text-brand-primary">
                  Cash on Delivery
                </p>
                <p className="text-xs text-brand-muted">
                  {summary.codEligible ? "Pay at doorstep" : "Disabled for personalised items"}
                </p>
              </div>
            </label>
          </div>

          {!summary.codEligible && summary.codDisabledReason && (
            <p className="text-xs font-semibold text-amber-800">
              {summary.codDisabledReason}
            </p>
          )}
        </section>
      </div>

      <aside className="lg:col-span-5">
        <div className="sticky top-24 space-y-5 rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-heading text-lg font-bold text-brand-primary">
            Order Review
          </h2>

          <ul className="divide-y divide-brand-border text-sm">
            {summary.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-brand-primary">
                    {item.productName} × {item.quantity}
                  </p>
                  <p className="text-xs text-brand-muted">{item.variantTitle}</p>
                </div>
                <span className="shrink-0 font-mono font-semibold text-brand-primary">
                  {formatInr(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 border-t border-brand-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-muted">Subtotal</dt>
              <dd className="font-mono font-semibold">{formatInr(summary.subtotal)}</dd>
            </div>
            {summary.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount</dt>
                <dd className="font-mono font-semibold">
                  -{formatInr(summary.discountTotal)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-brand-muted">Shipping</dt>
              <dd className="font-mono font-semibold">
                {summary.shippingTotal === 0 ? "FREE" : formatInr(summary.shippingTotal)}
              </dd>
            </div>
            {summary.gstEnabled && (
              <>
                {summary.cgstTotal > 0 && (
                  <div className="flex justify-between text-xs text-brand-muted">
                    <dt>CGST + SGST</dt>
                    <dd className="font-mono">
                      {formatInr(summary.cgstTotal)} + {formatInr(summary.sgstTotal)}
                    </dd>
                  </div>
                )}
                {summary.igstTotal > 0 && (
                  <div className="flex justify-between text-xs text-brand-muted">
                    <dt>IGST</dt>
                    <dd className="font-mono">{formatInr(summary.igstTotal)}</dd>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-between border-t border-brand-border pt-3 text-base font-bold text-brand-primary">
              <dt>Grand Total</dt>
              <dd className="font-mono">{formatInr(summary.grandTotal)}</dd>
            </div>
          </dl>

          <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-2xl border border-brand-border bg-brand-bg/50 p-3.5 text-xs text-brand-text">
            <input
              type="checkbox"
              checked={policyAccepted}
              onChange={(e) => setPolicyAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand-primary"
            />
            <span>
              I have checked the size chart and agree that there is{" "}
              <strong>no replacement or return</strong> for this order.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Placing Order...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Place Order ({formatInr(summary.grandTotal)})</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </form>
  );
}
