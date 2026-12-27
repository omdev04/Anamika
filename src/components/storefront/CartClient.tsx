"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { notifyCartUpdated } from "@/lib/cart-events";
import {
  AlertTriangle,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";
import type { CartSummary } from "@/modules/cart/service";

interface CartClientProps {
  initialSummary: CartSummary;
}

export function CartClient({ initialSummary }: CartClientProps) {
  const router = useRouter();
  const [summary, setSummary] = useState<CartSummary>(initialSummary);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState<string>(
    initialSummary.appliedCouponCode ?? ""
  );
  const [couponBusy, setCouponBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdateQty = async (itemId: string, nextQty: number) => {
    setError(null);
    setBusyItemId(itemId);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity: nextQty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update quantity");
        return;
      }
      setSummary(data);
      notifyCartUpdated(data);
      router.refresh();
    } catch {
      setError("Network error while updating cart.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setError(null);
    setBusyItemId(itemId);
    try {
      const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to remove item");
        return;
      }
      setSummary(data);
      notifyCartUpdated(data);
      router.refresh();
    } catch {
      setError("Network error while removing item.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCouponBusy(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_coupon",
          couponCode: couponInput.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid coupon code");
        return;
      }
      setSummary(data);
      notifyCartUpdated(data);
      router.refresh();
    } catch {
      setError("Network error while applying coupon.");
    } finally {
      setCouponBusy(false);
    }
  };

  if (summary.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-brand-border bg-white p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-mint text-brand-secondary">
          <ShoppingBag className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-heading text-2xl font-bold text-brand-primary">
          Your Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          Explore our medical coats, scrubs, and personalised name plates to get started.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text transition hover:opacity-90"
          >
            Browse Catalogue
          </Link>
          <Link
            href="/name-plates"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-primary px-6 font-heading text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
          >
            Personalise Name Plate
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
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

        {!summary.codEligible && summary.codDisabledReason && (
          <div className="rounded-2xl border border-brand-border bg-brand-mint/50 p-4 text-xs font-semibold text-brand-primary">
            Prepaid Only: {summary.codDisabledReason}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        <div className="space-y-4">
          {summary.items.map((item) => {
            const isBusy = busyItemId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="font-heading text-base font-bold text-brand-primary hover:underline"
                    >
                      {item.productName}
                    </Link>
                    {item.isNamePlate && (
                      <span className="rounded-full bg-brand-mint px-2.5 py-0.5 font-heading text-[11px] font-semibold text-brand-secondary">
                        Personalised (Prepaid Only)
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-brand-muted">
                    {item.variantTitle}
                  </p>

                  {item.customisation?.kind === "NAME_PLATE" && (
                    <div className="mt-2 rounded-xl border border-brand-border bg-brand-bg/60 p-3 text-xs text-brand-text">
                      <p className="font-semibold text-brand-primary">
                        {item.customisation.printedName}
                        {item.customisation.designation
                          ? ` — ${item.customisation.designation}`
                          : ""}
                      </p>
                      <p className="mt-0.5 text-brand-muted">
                        {item.customisation.category} ({item.namePlateBreakdown?.plateColour}) ·{" "}
                        {item.customisation.material} · {item.customisation.fitting}
                        {item.customisation.glassShield ? " · Glass Shield" : ""}
                      </p>
                    </div>
                  )}

                  {item.customisation?.kind === "EMBROIDERY" && (
                    <p className="text-xs font-medium text-brand-secondary">
                      Custom Embroidery: &ldquo;{item.customisation.customText}&rdquo;
                    </p>
                  )}

                  <p className="font-heading text-sm font-semibold tabular-nums text-brand-primary">
                    {formatInr(item.unitPrice)} each
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-full border border-brand-border bg-brand-bg">
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label={`Decrease quantity of ${item.productName}`}
                      onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-full text-brand-primary transition hover:bg-white disabled:opacity-50"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[2.25rem] text-center font-mono text-sm font-bold text-brand-primary">
                      {isBusy ? (
                        <Loader2 className="mx-auto h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        item.quantity
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label={`Increase quantity of ${item.productName}`}
                      onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-full text-brand-primary transition hover:bg-white disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="font-heading text-base font-bold tabular-nums text-brand-primary">
                      {formatInr(item.lineTotal)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    aria-label={`Remove ${item.productName}`}
                    onClick={() => handleRemoveItem(item.id)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border text-brand-muted transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <aside className="lg:col-span-4">
        <div className="sticky top-24 space-y-5 rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-heading text-lg font-bold text-brand-primary">
            Order Summary
          </h2>

          <form onSubmit={handleApplyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
                aria-hidden="true"
              />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code"
                aria-label="Coupon code"
                className="min-h-[44px] w-full rounded-full border border-brand-border bg-brand-bg/50 pl-9 pr-3 text-xs font-semibold uppercase text-brand-text focus:border-brand-secondary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={couponBusy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-primary px-4 font-heading text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white disabled:opacity-50"
            >
              {couponBusy ? "..." : "Apply"}
            </button>
          </form>

          <dl className="space-y-2.5 border-t border-brand-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-muted">Subtotal ({summary.itemCount} items)</dt>
              <dd className="font-heading font-semibold tabular-nums text-brand-primary">
                {formatInr(summary.subtotal)}
              </dd>
            </div>
            {summary.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount ({summary.appliedCouponCode})</dt>
                <dd className="font-heading font-semibold tabular-nums">
                  -{formatInr(summary.discountTotal)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-brand-muted">Shipping</dt>
              <dd className="font-heading font-semibold tabular-nums text-brand-primary">
                {summary.shippingTotal === 0 ? "FREE" : formatInr(summary.shippingTotal)}
              </dd>
            </div>
            {summary.gstEnabled && (
              <div className="flex justify-between">
                <dt className="text-brand-muted">Estimated GST</dt>
                <dd className="font-heading font-semibold tabular-nums text-brand-primary">
                  {formatInr(summary.taxTotal)}
                </dd>
              </div>
            )}
            <div className="flex justify-between border-t border-brand-border pt-3 text-base font-bold text-brand-primary">
              <dt>Total</dt>
              <dd className="font-heading tabular-nums">{formatInr(summary.grandTotal)}</dd>
            </div>
          </dl>

          <Link
            href="/checkout"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
