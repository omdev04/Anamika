import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CatalogueToolbar } from "@/components/storefront/CatalogueToolbar";
import { FilterDrawer } from "@/components/storefront/FilterDrawer";
import { ProductCard } from "@/components/storefront/ProductCard";
import { StorefrontPagination } from "@/components/storefront/StorefrontPagination";
import type { StorefrontSort } from "@/modules/catalogue/service";
import {
  pickQueryParam,
  safeGetStorefrontTaxonomies,
  safeQueryStorefrontProducts,
} from "@/modules/catalogue/storefront-helpers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Medical & Professional Apparel",
  description:
    "Browse medical aprons, OT scrubs, nursing uniforms, lab coats, industrial wear, and custom name plates.",
  alternates: { canonical: "/shop" },
};

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const search = pickQueryParam(params.search);
  const categorySlug = pickQueryParam(params.category);
  const professionSlug = pickQueryParam(params.profession);
  const size = pickQueryParam(params.size);
  const colour = pickQueryParam(params.colour);
  const material = pickQueryParam(params.material);
  const fitting = pickQueryParam(params.fitting);
  const sort = (pickQueryParam(params.sort) as StorefrontSort | undefined) ?? "newest";
  const page = Math.max(1, Number(pickQueryParam(params.page) ?? "1") || 1);

  const [result, taxonomies] = await Promise.all([
    safeQueryStorefrontProducts({
      search,
      categorySlug,
      professionSlug,
      size,
      colour,
      material,
      fitting,
      sort,
      page,
      pageSize: 12,
    }),
    safeGetStorefrontTaxonomies(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="border-b border-brand-border pb-4">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-heading text-xl font-bold text-brand-primary sm:text-2xl">
            Shop All
          </h1>
          <Link
            href="/size-chart"
            className="shrink-0 font-heading text-xs font-semibold text-brand-secondary underline underline-offset-2 hover:text-brand-primary"
          >
            Size Chart
          </Link>
        </div>

        {/* Quick Category Selector (single scrollable row on mobile) */}
        {taxonomies.categories.length > 0 && (
          <div
            className="-mx-4 mt-3.5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
            aria-label="Product Types"
          >
            <Link
              href="/shop"
              className={`inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 font-heading text-xs font-semibold transition ${
                !categorySlug
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
              }`}
            >
              All
            </Link>
            {taxonomies.categories.map((cat) => {
              const active = categorySlug === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  className={`inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 font-heading text-xs font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                  }`}
                >
                  {cat.name}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-5 sm:mt-6 sm:gap-6 lg:flex-row lg:items-start">
        <Suspense fallback={<div className="h-12 w-full rounded-xl bg-white lg:w-64" />}>
          <FilterDrawer
            categories={taxonomies.categories.map((c) => ({ label: c.name, value: c.slug }))}
            professions={taxonomies.professions.map((p) => ({ label: p.name, value: p.slug }))}
            sizes={taxonomies.attributes.sizes}
            colours={taxonomies.attributes.colours}
            materials={taxonomies.attributes.materials}
            fittings={taxonomies.attributes.fittings}
            totalCount={result.total}
          />
        </Suspense>

        <div className="min-w-0 flex-1">
          <Suspense fallback={<div className="mb-5 h-16 w-full rounded-2xl bg-white" />}>
            <CatalogueToolbar shownCount={result.items.length} totalCount={result.total} />
          </Suspense>

          {result.items.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center">
              <h2 className="font-heading text-lg font-semibold text-brand-primary">
                No matching products found
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
                Try clearing your active filters or contact our team for custom sizing and bulk
                orders.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  href="/shop"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
                >
                  Reset Filters
                </Link>
                <Link
                  href="/contact#bulk-enquiry"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary"
                >
                  Bulk Enquiry
                </Link>
              </div>
            </div>
          )}

          <StorefrontPagination
            basePath="/shop"
            queryParams={params}
            page={result.page}
            totalPages={result.totalPages}
            total={result.total}
            pageSize={result.pageSize}
          />
        </div>
      </div>
    </div>
  );
}
