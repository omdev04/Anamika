"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, MessageCircle, Ruler, ShoppingBag } from "lucide-react";
import { formatInr } from "./ProductCard";
import { SizeChartModal } from "./SizeChartModal";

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
  basePrice: number;
  compareAtPrice: number | null;
  isCustomisable: boolean;
  whatsappNumber: string;
  sizeChart?: unknown;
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
  basePrice,
  compareAtPrice,
  isCustomisable,
  whatsappNumber,
  sizeChart,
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
      setAddedNotice(true);
      window.setTimeout(() => setAddedNotice(false), 3000);
      return;
    }

    setAddingToCart(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariant.id,
          quantity: 1,
          customText: customText.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCartError(data.error || "Unable to add item to cart.");
        return;
      }
      if (redirectToCheckout) {
        router.push("/checkout");
        return;
      }
      setAddedNotice(true);
      window.setTimeout(() => setAddedNotice(false), 3000);
    } catch {
      setCartError("Network error while adding to cart.");
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-mono text-2xl font-bold text-brand-primary sm:text-3xl">
          {formatInr(displayPrice)}
        </span>
        {displayCompareAt && displayCompareAt > displayPrice && (
          <span className="font-mono text-base text-brand-muted line-through">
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

      {selectedVariant && (
        <p className="font-mono text-xs text-brand-muted">SKU: {selectedVariant.sku}</p>
      )}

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
            Custom Embroidery / Name Plate Text (Optional)
          </label>
          <input
            id="custom-embroidery-input"
            type="text"
            maxLength={40}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="e.g. Dr. Anamika Sharma — Dept. of Surgery"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
          />
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-brand-primary">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p>No replacement or return. Please check the size chart before ordering.</p>
      </div>

      {cartError && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {cartError}
        </p>
      )}

      <div className="hidden gap-3 md:flex">
        <button
          type="button"
          disabled={!inStock || addingToCart}
          onClick={() => handleAddAction(false)}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {addedNotice ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Added to Cart</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{inStock ? (addingToCart ? "Adding..." : "Add to Cart") : "Out of Stock"}</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={!inStock || addingToCart}
          onClick={() => handleAddAction(true)}
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-brand-primary px-5 font-heading text-sm font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Buy Now
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-brand-border px-4 font-heading text-sm font-semibold text-brand-primary transition hover:border-brand-primary"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>

      {/* Sticky Mobile CTA Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-border bg-white/95 p-3 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-xs font-semibold text-brand-primary">
              {productName}
            </p>
            <p className="font-mono text-sm font-bold text-brand-secondary">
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
    </div>
  );
}
