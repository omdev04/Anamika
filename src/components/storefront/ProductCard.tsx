import Link from "next/link";
import { Sparkles } from "lucide-react";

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

  const hasVariants = (product.variants?.length ?? 0) > 0;
  const isInStock = !hasVariants
    ? true
    : product.variants!.some((v) => {
        if (!v.inventory) return true;
        return (
          v.inventory.allowBackorder ||
          v.inventory.quantityOnHand - v.inventory.reservedQuantity > 0
        );
      });

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white transition hover:-translate-y-0.5 hover:border-brand-primary/40 hover:shadow-md">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-brand-mint/40"
      >
        {primaryImage?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={primaryImage.url}
            alt={primaryImage.altText || product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-brand-primary/60">
            <span className="rounded-full bg-white px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
              {categoryName || "Anamika Apparel"}
            </span>
            <span className="font-heading text-sm font-semibold text-brand-primary">
              {product.name}
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-brand-accent px-2.5 py-1 font-heading text-[11px] font-semibold text-white">
              {discountPct}% OFF
            </span>
          )}
          {product.isCustomisable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-2.5 py-1 font-heading text-[11px] font-semibold text-white">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Customisable
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {categoryName && (
          <span className="font-heading text-[11px] font-semibold uppercase tracking-wider text-brand-secondary">
            {categoryName}
          </span>
        )}
        <h3 className="mt-1 line-clamp-2 font-heading text-base font-semibold text-brand-primary">
          <Link href={`/product/${product.slug}`} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        {product.shortDescription && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-muted">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto flex items-baseline justify-between gap-2 pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-base font-semibold text-brand-primary">
              {formatInr(basePrice)}
            </span>
            {hasDiscount && (
              <span className="font-mono text-xs text-brand-muted line-through">
                {formatInr(compareAtPrice)}
              </span>
            )}
          </div>
          <span
            className={`font-heading text-[11px] font-semibold ${
              isInStock ? "text-brand-secondary" : "text-brand-accent"
            }`}
          >
            {isInStock ? "In Stock" : "Out of Stock"}
          </span>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-full bg-brand-primary-button px-4 font-heading text-xs font-semibold text-brand-button-text transition hover:opacity-90"
        >
          View Options
        </Link>
      </div>
    </article>
  );
}
