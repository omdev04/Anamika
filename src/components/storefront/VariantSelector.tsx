"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { notifyCartDelta, notifyCartUpdated } from "@/lib/cart-events";
import { AlertTriangle, Check, MessageCircle, Plus, Ruler, ShoppingBag, Sparkles } from "lucide-react";
import { formatInr } from "./ProductCard";
import { SizeChartModal } from "./SizeChartModal";
import { CustomOrderModal } from "./CustomOrderModal";

export interface VariantAttributeGroup {
  id: string;
  name: string;
  slug: string;
  type: string;
  values: Array<{
    id: string;
    value: string;
    slug: string;
    hexCode: string | null;
  }>;
}

export interface ProductVariantOption {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  attributeValueIds: string[];
  hasInventoryRecord: boolean;
  availableStock: number;
  allowBackorder: boolean;
}

interface VariantSelectorProps {
  productName: string;
  productSlug?: string;
  categorySlug?: string;
  basePrice: number;
  compareAtPrice: number | null;
  isCustomisable: boolean;
  whatsappNumber: string;
  sizeChart?: unknown;
  surgicalCapCrossSell?: { variantId: string; price: number } | null;
  attributeGroups: VariantAttributeGroup[];
  variants: ProductVariantOption[];
}

function isVariantInStock(variant: ProductVariantOption): boolean {
  return (
    variant.hasInventoryRecord &&
    (variant.allowBackorder || variant.availableStock > 0)
  );
}

export function VariantSelector({
  productName,
  productSlug = "",
  categorySlug = "",
  basePrice,
  compareAtPrice,
  isCustomisable,
  whatsappNumber,
  sizeChart,
  surgicalCapCrossSell = null,
  attributeGroups,
  variants,
}: VariantSelectorProps) {
  const initialSelections = useMemo(() => {
    const firstAvailable = variants.find(isVariantInStock) ?? variants[0];
    const map: Record<string, string> = {};
    if (firstAvailable) {
      for (const group of attributeGroups) {
        const match = group.values.find((val) =>
          firstAvailable.attributeValueIds.includes(val.id)
        );
        if (match) {
          map[group.id] = match.id;
        }
      }
    }
    return map;
  }, [attributeGroups, variants]);

  const router = useRouter();
  const [selected, setSelected] = useState<Record<string, string>>(initialSelections);
  const [customText, setCustomText] = useState("");
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [customOrderOpen, setCustomOrderOpen] = useState(false);
  const [capAdded, setCapAdded] = useState(false);
  const [addingCap, setAddingCap] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  const selectedVariant = useMemo(() => {
    if (variants.length === 0) return null;
    return (
      variants.find((variant) =>
        attributeGroups.every(
          (group) =>
            !selected[group.id] || variant.attributeValueIds.includes(selected[group.id])
        )
      ) ?? null
    );
  }, [attributeGroups, selected, variants]);

  /**
   * An option is selectable if at least one in-stock variant includes it,
   * preventing deadlocks when valid combinations are sparse (e.g. S+White and M+Navy).
   */
  const isValueAvailable = (valueId: string): boolean => {
    if (variants.length === 0) return true;
    return variants.some(
      (variant) => isVariantInStock(variant) && variant.attributeValueIds.includes(valueId)
    );
  };

  const handleSelectValue = (groupId: string, valueId: string) => {
    const candidate = { ...selected, [groupId]: valueId };
    const exactMatch = variants.find(
      (variant) =>
        isVariantInStock(variant) &&
        attributeGroups.every(
          (group) =>
            !candidate[group.id] || variant.attributeValueIds.includes(candidate[group.id])
        )
    );

    if (exactMatch || variants.length === 0) {
      setSelected(candidate);
      return;
    }

    // Auto-select the first available variant containing the clicked value
    const fallbackVariant =
      variants.find(
        (variant) => isVariantInStock(variant) && variant.attributeValueIds.includes(valueId)
      ) ?? variants.find((variant) => variant.attributeValueIds.includes(valueId));

    if (fallbackVariant) {
      const nextSelections: Record<string, string> = {};
      for (const group of attributeGroups) {
        const match = group.values.find((val) =>
          fallbackVariant.attributeValueIds.includes(val.id)
        );
        if (match) {
          nextSelections[group.id] = match.id;
        }
      }
      setSelected(nextSelections);
      return;
    }

    setSelected(candidate);
  };

  const displayPrice = selectedVariant ? selectedVariant.price : basePrice;
  const displayCompareAt = selectedVariant ? selectedVariant.compareAtPrice : compareAtPrice;
  const inStock = selectedVariant
    ? isVariantInStock(selectedVariant)
    : variants.length === 0;

  const whatsappDigits = whatsappNumber.replace(/\D/g, "") || "919876543210";
  const selectedLabels = attributeGroups
    .map((g) => g.values.find((v) => v.id === selected[g.id])?.value)
    .filter(Boolean)
    .join(", ");

  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hello! I want to enquire about ${productName}${
      selectedLabels ? ` (${selectedLabels})` : ""
    }${selectedVariant ? ` [SKU: ${selectedVariant.sku}]` : ""}${
      customText.trim() ? ` - Customisation: ${customText.trim()}` : ""
    }.`
  )}`;

  const handleAddAction = async (redirectToCheckout = false) => {
    setCartError(null);
    if (!selectedVariant) {
      setCartError("Please select an available option before adding to cart.");
      return;
    }

    // Instant 0ms optimistic navbar badge & confirmation feedback
    notifyCartDelta(1);
    if (!redirectToCheckout) {
      setAddedNotice(true);
      window.setTimeout(() => setAddedNotice(false), 3500);
    } else {
      setAddingToCart(true);
    }

    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariant.id,
          quantity: 1,
          customText: customText.trim() || undefined,
          fast: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Roll back optimistic badge increment on server rejection
        notifyCartDelta(-1);
        setAddedNotice(false);
        setCartError(data.error || "Unable to add item to cart. Please try again.");
        return;
      }
      // Sync authoritative server count into navbar + localStorage
      notifyCartUpdated(data);
      if (redirectToCheckout) {
        router.push("/checkout");
      }
    } catch {
      notifyCartDelta(-1);
      setAddedNotice(false);
      setCartError("Network error while adding to cart.");
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-heading text-2xl font-bold tabular-nums text-brand-primary sm:text-3xl">
          {formatInr(displayPrice)}
        </span>
        {displayCompareAt && displayCompareAt > displayPrice && (
          <span className="font-heading text-base tabular-nums text-brand-muted line-through">
            {formatInr(displayCompareAt)}
          </span>
        )}
        <span
          className={`rounded-full px-3 py-1 font-heading text-xs font-semibold ${
            inStock ? "bg-brand-mint text-brand-secondary" : "bg-slate-100 text-slate-700"
          }`}
        >
          {inStock ? "In Stock" : "Out of Stock"}
        </span>
      </div>

      {attributeGroups.map((group) => (
        <div key={group.id}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              {group.name}
            </span>
            {group.slug === "size" && (
              <button
                type="button"
                onClick={() => setSizeModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1 px-2 font-heading text-xs font-semibold text-brand-secondary underline underline-offset-4"
              >
                <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                Size Chart
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {group.values.map((val) => {
              const isSelected = selected[group.id] === val.id;
              const available = isValueAvailable(val.id);

              return (
                <button
                  key={val.id}
                  type="button"
                  disabled={!available}
                  onClick={() => handleSelectValue(group.id, val.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 font-heading text-xs font-semibold transition ${
                    isSelected
                      ? "border-brand-primary bg-brand-primary text-white"
                      : available
                        ? "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                        : "cursor-not-allowed border-brand-border/60 bg-gray-100 text-gray-400 line-through"
                  }`}
                >
                  {val.hexCode && (
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: val.hexCode }}
                      aria-hidden="true"
                    />
                  )}
                  <span>{val.value}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {attributeGroups.every((g) => g.slug !== "size") && (
        <div>
          <button
            type="button"
            onClick={() => setSizeModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-heading text-xs font-semibold text-brand-secondary underline underline-offset-4"
          >
            <Ruler className="h-4 w-4" aria-hidden="true" />
            Check Size Chart Before Ordering
          </button>
        </div>
      )}

      {isCustomisable && (
        <div>
          <label
            htmlFor="custom-embroidery-input"
            className="block font-heading text-xs font-bold uppercase tracking-wider text-brand-primary"
          >
            Custom Embroidery / Name / Logo Printing Note (Optional)
          </label>
          <input
            id="custom-embroidery-input"
            type="text"
            maxLength={40}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g. Dr. Anamika Sharma — Dept. of Surgery (quote confirmed after enquiry)"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
          />
        </div>
      )}

      {productSlug === "gents-dress-material" && (
        <div className="rounded-xl border border-brand-border bg-brand-mint/30 p-3 text-xs text-brand-primary">
          <span className="font-heading font-bold">Per-Metre Rate: ₹250 / metre</span> — 3.5m (₹875) ·
          4m (₹1,000) · 5m (₹1,250). Select your metre cut above.
        </div>
      )}

      {(productSlug === "gents-nursing-uniform-shirt" ||
        productSlug === "gents-nursing-uniform-pant") && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-mint/30 p-3 text-xs text-brand-primary">
          <span>
            <strong>Shirt + Pant Set Offer: ₹1,710</strong> (Camel only · Save ₹100 when buying both)
          </span>
          <Link
            href={
              productSlug === "gents-nursing-uniform-shirt"
                ? "/product/gents-nursing-uniform-pant"
                : "/product/gents-nursing-uniform-shirt"
            }
            className="font-heading font-semibold text-brand-secondary underline underline-offset-4"
          >
            {productSlug === "gents-nursing-uniform-shirt"
              ? "View Matching Pant (₹860)"
              : "View Matching Shirt (₹950)"}
          </Link>
        </div>
      )}

      {surgicalCapCrossSell && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border bg-brand-mint/35 p-3.5">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Buy Together with Scrub Suit
            </p>
            <p className="text-sm font-semibold text-brand-primary">
              Surgical Cap — {formatInr(surgicalCapCrossSell.price)}
            </p>
          </div>
          <button
            type="button"
            disabled={addingCap}
            onClick={async () => {
              setAddingCap(true);
              try {
                const res = await fetch("/api/cart", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    variantId: surgicalCapCrossSell.variantId,
                    quantity: 1,
                  }),
                });
                if (res.ok) {
                  const capData = await res.json().catch(() => null);
                  notifyCartUpdated(capData);
                  setCapAdded(true);
                  router.refresh();
                }
              } finally {
                setAddingCap(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-brand-primary bg-white px-4 font-heading text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white disabled:opacity-50"
          >
            {capAdded ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cap Added</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{addingCap ? "Adding..." : "Add Surgical Cap"}</span>
              </>
            )}
          </button>
        </div>
      )}

      {(["doctor-aprons", "scrubs-ot-dress", "nursing-uniforms", "name-plates"].includes(
        categorySlug
      ) ||
        productSlug === "id-card-lanyard-with-holder") && (
        <button
          type="button"
          onClick={() => setCustomOrderOpen(true)}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-secondary bg-brand-mint/25 px-4 font-heading text-xs font-semibold text-brand-primary transition hover:bg-brand-mint/45"
        >
          <Sparkles className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
          <span>Request a Custom Order (Exact Measurements / Hospital Logo / Custom Design)</span>
        </button>
      )}

      {["doctor-aprons", "scrubs-ot-dress", "nursing-uniforms"].includes(categorySlug) ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-brand-primary">
          <div className="flex items-center gap-2 font-heading font-bold uppercase tracking-wider text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>Important Note</span>
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-4 leading-relaxed text-amber-950">
            <li>Customized products are available on customer request.</li>
            <li>
              Customers can request specific names, designs or personalized templates wherever
              applicable.
            </li>
            <li>Customized template preparation requires approximately 3–4 working days.</li>
            <li>Advance payment is mandatory for customized orders.</li>
            <li>Customized orders will be delivered within 10 days from the date of order confirmation.</li>
            <li>
              Customized products cannot be returned, exchanged, changed or altered once made.
              Please check size, measurements, colour, design, logo and all other details before
              ordering.
            </li>
          </ol>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-brand-primary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>No replacement or return. Please check the size chart before ordering.</p>
        </div>
      )}

      {cartError && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {cartError}
        </p>
      )}

      {addedNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800"
        >
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            Added to your cart!
          </span>
          <Link
            href="/cart"
            className="shrink-0 font-heading underline underline-offset-2 hover:text-emerald-950"
          >
            View Cart →
          </Link>
        </div>
      )}

      <div className="hidden flex-col gap-2.5 md:flex">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!inStock || addingToCart}
            onClick={() => handleAddAction(false)}
            className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand-primary-button px-4 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {addedNotice ? (
              <>
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{inStock ? (addingToCart ? "Adding..." : "Add to Cart") : "Out of Stock"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!inStock || addingToCart}
            onClick={() => handleAddAction(true)}
            className="inline-flex h-12 w-full items-center justify-center whitespace-nowrap rounded-full border border-brand-primary bg-white px-4 font-heading text-sm font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Buy Now
          </button>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-brand-border bg-white px-4 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary hover:bg-brand-mint/30"
        >
          <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Enquire on WhatsApp</span>
        </a>
      </div>

      {/* Sticky Mobile CTA Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-border bg-white/95 p-3 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-xs font-semibold text-brand-primary">
              {productName}
            </p>
            <p className="font-heading text-sm font-bold tabular-nums text-brand-secondary">
              {formatInr(displayPrice)}
            </p>
          </div>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Order via WhatsApp"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-primary px-3 font-heading text-xs font-semibold text-brand-primary"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            disabled={!inStock || addingToCart}
            onClick={() => handleAddAction(false)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>{addedNotice ? "Added" : inStock ? "Add to Cart" : "Sold Out"}</span>
          </button>
        </div>
      </div>

      <SizeChartModal
        open={sizeModalOpen}
        onClose={() => setSizeModalOpen(false)}
        sizeChart={sizeChart}
      />

      <CustomOrderModal
        open={customOrderOpen}
        onClose={() => setCustomOrderOpen(false)}
        productName={productName}
        whatsappNumber={whatsappNumber}
      />
    </div>
  );
}
