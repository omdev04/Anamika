import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { safeGetProductDetailBySlug } from "@/modules/catalogue/storefront-helpers";
import { getProductFallbackImage } from "@/modules/catalogue/fallback-image";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductImageGallery } from "@/components/storefront/ProductImageGallery";
import { ProductReviewsSection } from "@/components/storefront/ProductReviewsSection";
import { ChevronDown } from "lucide-react";
import {
  VariantSelector,
  type ProductVariantOption,
  type VariantAttributeGroup,
} from "@/components/storefront/VariantSelector";

export const dynamic = "force-dynamic";

async function safeGetProduct(slug: string) {
  return safeGetProductDetailBySlug(slug);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await safeGetProduct(slug);
  if (!product) {
    return {
      title: "Product Not Found",
      description: "The requested product could not be found.",
      alternates: { canonical: `/product/${slug}` },
    };
  }
  return {
    title: product.metaTitle || product.name,
    description:
      product.metaDescription ||
      product.shortDescription ||
      `Shop ${product.name} from Anamika Garments.`,
    alternates: { canonical: `/product/${product.slug}` },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, { branding }, surgicalCapProduct] = await Promise.all([
    safeGetProduct(slug),
    getPublishedThemeAndBranding(),
    slug === "scrub-suit-ot-dress" ? safeGetProduct("surgical-cap") : Promise.resolve(null),
  ]);

  if (!product) {
    const surgicalCapCrossSell =
    surgicalCapProduct?.variants[0]
      ? {
          variantId: surgicalCapProduct.variants[0].id,
          price: Number(surgicalCapProduct.variants[0].price),
        }
      : null;

  return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <span className="rounded-full bg-brand-mint px-4 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          Catalogue Notice
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Product Not Found
        </h1>
        <p className="mt-3 text-sm text-brand-muted">
          This product may have been archived or is not currently published. Browse our active
          catalogue or contact us on WhatsApp for assistance.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
          >
            Back to Shop
          </Link>
          <Link
            href="/size-chart"
            className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary px-6 font-heading text-xs font-semibold text-brand-primary"
          >
            View Size Chart
          </Link>
        </div>
      </div>
    );
  }

  const basePrice = Number(product.basePrice);
  const compareAtPrice = product.compareAtPrice ? Number(product.compareAtPrice) : null;

  const attributeGroups: VariantAttributeGroup[] = product.groupedAttributes.map((g) => ({
    id: g.id,
    name: g.name,
    slug: g.slug,
    type: g.type,
    values: g.values.map((v) => ({
      id: v.id,
      value: v.value,
      slug: v.slug,
      hexCode: v.hexCode,
    })),
  }));

  const variants: ProductVariantOption[] = product.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    price: Number(v.price),
    compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
    attributeValueIds: v.attributeValues.map((av) => av.attributeValueId),
    hasInventoryRecord: Boolean(v.inventory),
    availableStock: v.inventory
      ? v.inventory.quantityOnHand - v.inventory.reservedQuantity
      : 0,
    allowBackorder: v.inventory?.allowBackorder ?? false,
  }));

  const primaryCategory = product.categories[0]?.category;
  const primaryImage = product.images[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description || product.name,
    image: product.images.map((img) => img.url),
    sku: variants[0]?.sku || product.slug,
    brand: {
      "@type": "Brand",
      name: branding.storeName,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: basePrice,
      availability: variants.some(
        (v) => v.hasInventoryRecord && (v.allowBackorder || v.availableStock > 0)
      )
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  const surgicalCapCrossSell =
    surgicalCapProduct?.variants[0]
      ? {
          variantId: surgicalCapProduct.variants[0].id,
          price: Number(surgicalCapProduct.variants[0].price),
        }
      : null;

  const fallbackImageUrl = getProductFallbackImage({
    categorySlug: primaryCategory?.slug,
    categoryName: primaryCategory?.name,
    productName: product.name,
  });

  const galleryImages =
    product.images.length > 0
      ? product.images.map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.altText || product.name,
        }))
      : [
          {
            id: `${product.id}-fallback`,
            url: fallbackImageUrl,
            alt: product.name,
          },
        ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-4 sm:px-6 sm:pt-6 md:pb-14 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 overflow-hidden text-xs text-brand-muted">
        <Link href="/" className="shrink-0 hover:text-brand-primary hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/shop" className="shrink-0 hover:text-brand-primary hover:underline">
          Shop
        </Link>
        {primaryCategory && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              href={`/category/${primaryCategory.slug}`}
              className="hidden shrink-0 hover:text-brand-primary hover:underline sm:inline"
            >
              {primaryCategory.name}
            </Link>
          </>
        )}
        <span aria-hidden="true" className="hidden sm:inline">/</span>
        <span className="truncate font-semibold text-brand-primary">{product.name}</span>
      </nav>

      <div className="mt-4 grid grid-cols-1 gap-6 sm:mt-6 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Interactive Image Gallery */}
        <div className="min-w-0 lg:col-span-6">
          <ProductImageGallery images={galleryImages} productName={product.name} />
        </div>

        {/* Sticky Product Info & Variant Selector */}
        <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-6 lg:self-start">
          {primaryCategory && (
            <Link
              href={`/category/${primaryCategory.slug}`}
              className="inline-block font-heading text-[11px] font-bold uppercase tracking-wider text-brand-secondary hover:underline"
            >
              {primaryCategory.name}
            </Link>
          )}
          <h1 className="mt-1 font-heading text-xl font-bold leading-snug text-brand-primary sm:text-2xl lg:text-3xl">
            {product.name}
          </h1>
          {product.shortDescription && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-brand-muted">
              {product.shortDescription}
            </p>
          )}

          <div className="mt-4 sm:mt-5">
            <VariantSelector
              productName={product.name}
              productSlug={product.slug}
              categorySlug={primaryCategory?.slug ?? ""}
              basePrice={basePrice}
              compareAtPrice={compareAtPrice}
              isCustomisable={product.isCustomisable}
              whatsappNumber={branding.whatsappNumber}
              sizeChart={product.sizeChart}
              surgicalCapCrossSell={surgicalCapCrossSell}
              attributeGroups={attributeGroups}
              variants={variants}
            />
          </div>

          {/* Collapsible Product Details Accordions */}
          <div className="mt-6 divide-y divide-brand-border/80 border-y border-brand-border/80">
            {product.description && (
              <details open className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                  <span>Description</span>
                  <ChevronDown
                    className="h-4 w-4 text-brand-muted transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-muted">
                  {product.description}
                </p>
              </details>
            )}

            {product.fabricDetails && (
              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                  <span>Fabric &amp; Construction</span>
                  <ChevronDown
                    className="h-4 w-4 text-brand-muted transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                  {product.fabricDetails}
                </p>
              </details>
            )}

            {product.careInstructions && (
              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                  <span>Wash &amp; Care</span>
                  <ChevronDown
                    className="h-4 w-4 text-brand-muted transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                  {product.careInstructions}
                </p>
              </details>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-brand-muted">
            {product.hsnCode && <span className="font-mono">HSN: {product.hsnCode}</span>}
            <span className="font-mono">GST: {Number(product.gstRate)}%</span>
            <span>{product.codAllowed ? "COD Available" : "Prepaid Only"}</span>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <ProductReviewsSection
        productId={product.id}
        productName={product.name}
        initialReviews={product.approvedReviews.map((r) => ({
          id: r.id,
          authorName: r.authorName,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          isVerified: r.isVerified,
          createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
        }))}
      />

      {/* Related Products */}
      {product.relatedProducts.length > 0 && (
        <section className="mt-14 border-t border-brand-border pt-10">
          <h2 className="font-heading text-xl font-bold text-brand-primary sm:text-2xl">
            Related Apparel
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {product.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
