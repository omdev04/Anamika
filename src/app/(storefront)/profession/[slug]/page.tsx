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

function formatSlugTitle(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const title = formatSlugTitle(slug);
  return {
    title: `${title} Apparel`,
    description: `Dedicated medical and professional uniforms for ${title}.`,
    alternates: { canonical: `/profession/${slug}` },
  };
}

export default async function ProfessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const sort = (pickQueryParam(query.sort) as StorefrontSort | undefined) ?? "newest";
  const page = Math.max(1, Number(pickQueryParam(query.page) ?? "1") || 1);

  const [taxonomies, result] = await Promise.all([
    safeGetStorefrontTaxonomies(),
    safeQueryStorefrontProducts({
      professionSlug: slug,
      categorySlug: pickQueryParam(query.category),
      search: pickQueryParam(query.search),
      size: pickQueryParam(query.size),
      colour: pickQueryParam(query.colour),
      material: pickQueryParam(query.material),
      fitting: pickQueryParam(query.fitting),
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  const profession = taxonomies.professions.find((p) => p.slug === slug);
  const heading = profession?.name ?? formatSlugTitle(slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-xs text-brand-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/shop" className="hover:underline">
          Shop
        </Link>{" "}
        / <span className="font-semibold text-brand-primary">{heading}</span>
      </nav>

      <div className="mt-3 border-b border-brand-border pb-6">
        <h1 className="font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Uniforms for {heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-muted">
          {profession?.description ||
            `Purpose-built medical coats, scrubs, and accessories tailored for ${heading.toLowerCase()}.`}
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
                No uniforms listed for {heading} yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
                Browse our full catalogue or send us a bulk enquiry for custom departmental kits.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
              >
                View All Products
              </Link>
            </div>
          )}

          <StorefrontPagination
            basePath={`/profession/${slug}`}
            queryParams={query}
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
