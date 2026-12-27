import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ShopCatalogClient } from "@/components/storefront/ShopCatalogClient";
import type { CatalogSortOption } from "@/lib/elastic-search";
import {
  pickQueryParam,
  safeGetAllStorefrontCatalogForSearch,
  safeGetStorefrontTaxonomies,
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
  const search = pickQueryParam(params.search) ?? "";
  const categorySlug = pickQueryParam(params.category) ?? "";
  const professionSlug = pickQueryParam(params.profession) ?? "";
  const size = pickQueryParam(params.size) ?? "";
  const colour = pickQueryParam(params.colour) ?? "";
  const material = pickQueryParam(params.material) ?? "";
  const fitting = pickQueryParam(params.fitting) ?? "";
  const sort = (pickQueryParam(params.sort) as CatalogSortOption | undefined) ?? "newest";
  const page = Math.max(1, Number(pickQueryParam(params.page) ?? "1") || 1);

  const [products, taxonomies] = await Promise.all([
    safeGetAllStorefrontCatalogForSearch(),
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
      </div>

      <Suspense fallback={<div className="mt-6 h-64 w-full rounded-2xl bg-white" />}>
        <ShopCatalogClient
          products={products}
          categories={taxonomies.categories.map((c) => ({ label: c.name, value: c.slug }))}
          professions={taxonomies.professions.map((p) => ({ label: p.name, value: p.slug }))}
          sizes={taxonomies.attributes.sizes}
          colours={taxonomies.attributes.colours}
          materials={taxonomies.attributes.materials}
          fittings={taxonomies.attributes.fittings}
          initialSearch={search}
          initialCategory={categorySlug}
          initialProfession={professionSlug}
          initialSize={size}
          initialColour={colour}
          initialMaterial={material}
          initialFitting={fitting}
          initialSort={sort}
          initialPage={page}
          basePath="/shop"
          pageSize={12}
        />
      </Suspense>
    </div>
  );
}
