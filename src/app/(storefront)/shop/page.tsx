import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { FilterDrawer } from "@/components/storefront/FilterDrawer";
import { ProductCard } from "@/components/storefront/ProductCard";
import type { StorefrontSort } from "@/modules/catalogue/service";
import {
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

function pickParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const search = pickParam(params.search);
  const categorySlug = pickParam(params.category);
  const professionSlug = pickParam(params.profession);
  const size = pickParam(params.size);
  const colour = pickParam(params.colour);
  const material = pickParam(params.material);
  const sort = (pickParam(params.sort) as StorefrontSort | undefined) ?? "newest";
  const page = Math.max(1, Number(pickParam(params.page) ?? "1") || 1);

  const [result, taxonomies] = await Promise.all([
    safeQueryStorefrontProducts({
      search,
      categorySlug,
      professionSlug,
      size,
      colour,
      material,
      sort,
      page,
      pageSize: 16,
    }),
    safeGetStorefrontTaxonomies(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="border-b border-brand-border pb-6">
        <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
          Storefront Catalogue
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Shop All Apparel
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-muted">
          Filter by profession, category, size, colour, or fabric. Please review our{" "}
          <Link href="/size-chart" className="font-semibold text-brand-secondary underline">
            size chart
          </Link>{" "}
          before ordering.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        <Suspense fallback={<div className="h-12 w-full rounded-xl bg-white lg:w-64" />}>
          <FilterDrawer
            categories={taxonomies.categories.map((c) => ({ label: c.name, value: c.slug }))}
            professions={taxonomies.professions.map((p) => ({ label: p.name, value: p.slug }))}
            sizes={taxonomies.attributes.sizes}
            colours={taxonomies.attributes.colours}
            materials={taxonomies.attributes.materials}
            totalCount={result.total}
          />
        </Suspense>

        <div className="min-w-0 flex-1">
          <div className="mb-4 hidden items-center justify-between lg:flex">
            <p className="font-mono text-xs text-brand-muted">
              Showing {result.items.length} of {result.total} products
            </p>
          </div>

          {result.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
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

          {result.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              {page > 1 && (
                <Link
                  href={`/shop?page=${page - 1}`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-brand-border bg-white px-4 font-heading text-xs font-semibold text-brand-primary"
                >
                  Previous
                </Link>
              )}
              <span className="font-mono text-xs text-brand-muted">
                Page {result.page} of {result.totalPages}
              </span>
              {page < result.totalPages && (
                <Link
                  href={`/shop?page=${page + 1}`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-brand-border bg-white px-4 font-heading text-xs font-semibold text-brand-primary"
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
