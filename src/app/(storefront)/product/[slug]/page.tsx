import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { getProductDetailBySlug } from "@/modules/catalogue/service";
import { getProductFallbackImage } from "@/modules/catalogue/fallback-image";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductReviewsSection } from "@/components/storefront/ProductReviewsSection";
import {
  VariantSelector,
  type ProductVariantOption,
  type VariantAttributeGroup,
} from "@/components/storefront/VariantSelector";

export const dynamic = "force-dynamic";

async function safeGetProduct(slug: string) {
  if (!process.env.DATABASE_URL) return null;
  try {
    return await getProductDetailBySlug(slug);
  } catch {
    return null;
  }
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

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-14 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-brand-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/shop" className="hover:underline">
          Shop
        </Link>
        {primaryCategory && (
          <>
            {" "}
            /{" "}
            <Link href={`/category/${primaryCategory.slug}`} className="hover:underline">
              {primaryCategory.name}
            </Link>
          </>
        )}{" "}
        / <span className="font-semibold text-brand-primary">{product.name}</span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6">
          <div className="aspect-[4/5] overflow-hidden rounded-3xl border border-brand-border bg-brand-mint/35">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                primaryImage?.url ||
                getProductFallbackImage({
                  categorySlug: primaryCategory?.slug,
                  categoryName: primaryCategory?.name,
                  productName: product.name,
                })
              }
              alt={primaryImage?.altText || product.name}
              className="h-full w-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {product.images.slice(0, 4).map((img) => (
                <div
                  key={img.id}
                  className="aspect-square overflow-hidden rounded-xl border border-brand-border bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.altText || product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Variant Selector */}
        <div className="lg:col-span-6">
          {primaryCategory && (
            <Link
              href={`/category/${primaryCategory.slug}`}
              className="inline-block rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary"
            >
              {primaryCategory.name}
            </Link>
          )}
          <h1 className="mt-3 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
            {product.name}
          </h1>
          {product.shortDescription && (
            <p className="mt-2 text-sm leading-relaxed text-brand-muted sm:text-base">
              {product.shortDescription}
            </p>
          )}

          <div className="mt-6">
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

          {/* Product Details */}
          <div className="mt-8 space-y-4 border-t border-brand-border pt-6">
            {product.description && (
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
                  Description
                </h2>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-brand-muted">
                  {product.description}
                </p>
              </div>
            )}

            {product.fabricDetails && (
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
                  Fabric &amp; Construction
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                  {product.fabricDetails}
                </p>
              </div>
            )}

            {product.careInstructions && (
              <div>
                <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
                  Wash &amp; Care Instructions
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                  {product.careInstructions}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-4 text-xs text-brand-muted">
              {product.hsnCode && <span className="font-mono">HSN: {product.hsnCode}</span>}
              <span className="font-mono">GST: {Number(product.gstRate)}%</span>
              <span>COD: {product.codAllowed ? "Available" : "Prepaid Only"}</span>
            </div>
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
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {product.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
