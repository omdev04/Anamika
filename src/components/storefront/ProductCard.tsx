import Link from "next/link";
import { getProductFallbackImage } from "@/modules/catalogue/fallback-image";
import { ProductCardImageSlider } from "./ProductCardImageSlider";

export interface ProductCardColourSwatch {
  id: string;
  value: string;
  slug: string;
  hexCode?: string | null;
  sortOrder?: number;
}

export interface ProductCardItem {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  basePrice: number | string | { toString(): string };
  compareAtPrice?: number | string | { toString(): string } | null;
  isCustomisable?: boolean;
  images?: Array<{
    url: string;
    altText?: string | null;
  }>;
  categories?: Array<{
    category: {
      name: string;
      slug: string;
    };
  }>;
  attributeValues?: Array<{
    attributeValue: ProductCardColourSwatch;
  }>;
  variants?: Array<{
    id: string;
    price: number | string | { toString(): string };
    inventory?: {
      quantityOnHand: number;
      reservedQuantity: number;
      allowBackorder: boolean;
    } | null;
  }>;
}

const FALLBACK_COLOUR_HEX: Record<string, string> = {
  white: "#FFFFFF",
  black: "#111827",
  navy: "#0F294A",
  "navy blue": "#0F294A",
  "royal blue": "#1D4ED8",
  "sky blue": "#7DD3FC",
  "ceal blue": "#3B82A6",
  blue: "#2563EB",
  teal: "#0F766E",
  "bottle green": "#14532D",
  "surgical green": "#166534",
  green: "#15803D",
  maroon: "#6B122D",
  burgundy: "#5E1031",
  wine: "#5B1B33",
  purple: "#581C87",
  lavender: "#A78BFA",
  pink: "#EC4899",
  "baby pink": "#F9A8D4",
  peach: "#FDBA74",
  yellow: "#EAB308",
  orange: "#EA580C",
  red: "#B91C1C",
  grey: "#6B7280",
  gray: "#6B7280",
  charcoal: "#374151",
  camel: "#C19A6B",
  beige: "#D6C6B0",
  brown: "#78350F",
  gold: "#C9A227",
  "brass coated": "#C9A227",
};

function resolveSwatchHex(swatch: ProductCardColourSwatch): string {
  if (swatch.hexCode && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(swatch.hexCode.trim())) {
    return swatch.hexCode.trim();
  }
  const key = swatch.value.trim().toLowerCase();
  const slugKey = swatch.slug.trim().toLowerCase().replace(/-/g, " ");
  return FALLBACK_COLOUR_HEX[key] || FALLBACK_COLOUR_HEX[slugKey] || "#64748B";
}

function toNumber(value: number | string | { toString(): string } | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return Number(typeof value === "object" ? value.toString() : value);
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProductCard({ product }: { product: ProductCardItem }) {
  const basePrice = toNumber(product.basePrice);
  const compareAtPrice = toNumber(product.compareAtPrice);
  const hasDiscount = compareAtPrice > basePrice && basePrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((compareAtPrice - basePrice) / compareAtPrice) * 100)
    : 0;

  const primaryImage = product.images?.[0];
  const categoryName = product.categories?.[0]?.category.name;
  const categorySlug = product.categories?.[0]?.category.slug;
  const fallbackImageUrl = getProductFallbackImage({
    categorySlug,
    categoryName,
    productName: product.name,
  });
  const displayImageUrl = primaryImage?.url || fallbackImageUrl;

  const sliderImages =
    product.images && product.images.length > 0
      ? product.images.map((img) => ({
          url: img.url,
          alt: img.altText || product.name,
        }))
      : [{ url: displayImageUrl, alt: product.name }];

  const hasVariants = (product.variants?.length ?? 0) > 0;
  const isInStock = !hasVariants
    ? true
    : product.variants!.some(
        (v) =>
          Boolean(v.inventory) &&
          (v.inventory!.allowBackorder ||
            v.inventory!.quantityOnHand - v.inventory!.reservedQuantity > 0)
      );

  const badgeLabel = hasDiscount
    ? `${discountPct}% OFF`
    : product.isCustomisable
      ? "Custom"
      : null;

  // Deduplicate & sort colour swatches
  const seenColours = new Set<string>();
  const colours: Array<{ id: string; label: string; hex: string }> = [];
  const rawColours = [...(product.attributeValues ?? [])].sort(
    (a, b) => (a.attributeValue.sortOrder ?? 0) - (b.attributeValue.sortOrder ?? 0)
  );
  for (const entry of rawColours) {
    const av = entry.attributeValue;
    if (!av || seenColours.has(av.slug)) continue;
    seenColours.add(av.slug);
    colours.push({
      id: av.id,
      label: av.value,
      hex: resolveSwatchHex(av),
    });
  }

  const MAX_SWATCHES = 5;
  const visibleColours = colours.slice(0, MAX_SWATCHES);
  const extraColourCount = Math.max(0, colours.length - MAX_SWATCHES);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-brand-border/80 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-md sm:rounded-2xl">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-brand-mint/30"
      >
        <ProductCardImageSlider
          images={sliderImages}
          productName={product.name}
          fallbackUrl={fallbackImageUrl}
        />

        {badgeLabel && (
          <span
            className={`absolute left-2 top-2 rounded-full px-2 py-0.5 font-heading text-[10px] font-semibold shadow-sm sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[11px] ${
              hasDiscount
                ? "bg-brand-accent text-white"
                : "bg-white/95 text-brand-primary backdrop-blur-sm"
            }`}
          >
            {badgeLabel}
          </span>
        )}

        {!isInStock && (
          <span className="absolute bottom-2 left-2 rounded-full bg-slate-900/80 px-2 py-0.5 font-heading text-[10px] font-medium text-white backdrop-blur-sm sm:bottom-3 sm:left-3">
            Out of Stock
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
        {categoryName && (
          <span className="hidden truncate font-heading text-[10px] font-semibold uppercase tracking-wider text-brand-secondary sm:block">
            {categoryName}
          </span>
        )}

        <h3 className="line-clamp-2 font-heading text-[13px] font-medium leading-snug text-brand-text sm:mt-1 sm:text-sm sm:font-semibold">
          <Link
            href={`/product/${product.slug}`}
            className="transition hover:text-brand-primary"
          >
            {product.name}
          </Link>
        </h3>

        {visibleColours.length > 0 && (
          <div
            className="mt-2 flex items-center gap-1.5"
            aria-label={`Available colours: ${colours.map((c) => c.label).join(", ")}`}
          >
            {visibleColours.map((colour, idx) => (
              <span
                key={colour.id}
                title={colour.label}
                className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-black/15 sm:h-4 sm:w-4 ${
                  idx === 0 ? "ring-1 ring-brand-primary ring-offset-[1.5px]" : ""
                }`}
                style={{ backgroundColor: colour.hex }}
              />
            ))}
            {extraColourCount > 0 && (
              <span className="pl-0.5 font-mono text-[10px] font-semibold text-brand-muted">
                +{extraColourCount}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-2">
          <span className="font-heading text-[15px] font-bold tracking-tight tabular-nums text-brand-primary sm:text-base">
            {formatInr(basePrice)}
          </span>
          {hasDiscount && (
            <span className="font-heading text-xs tabular-nums text-brand-muted line-through">
              {formatInr(compareAtPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
