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
    title: `${title} — Category`,
    description: `Shop ${title} medical and professional apparel from Anamika Garments.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const sort = (pickQueryParam(query.sort) as CatalogSortOption | undefined) ?? "newest";
  const page = Math.max(1, Number(pickQueryParam(query.page) ?? "1") || 1);

  const [taxonomies, products] = await Promise.all([
    safeGetStorefrontTaxonomies(),
    safeGetAllStorefrontCatalogForSearch(),
  ]);

  const category = taxonomies.categories.find((c) => c.slug === slug);
  const heading = category?.name ?? formatSlugTitle(slug);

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
          {heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-muted">
          {category?.description ||
            `Explore clinical-grade ${heading.toLowerCase()} crafted for daily comfort and durability.`}
        </p>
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
          initialSearch={pickQueryParam(query.search) ?? ""}
          initialCategory={pickQueryParam(query.category) ?? slug}
          initialProfession={pickQueryParam(query.profession) ?? ""}
          initialSize={pickQueryParam(query.size) ?? ""}
          initialColour={pickQueryParam(query.colour) ?? ""}
          initialMaterial={pickQueryParam(query.material) ?? ""}
          initialFitting={pickQueryParam(query.fitting) ?? ""}
          initialSort={sort}
          initialPage={page}
          basePath={`/category/${slug}`}
          pageSize={12}
        />
      </Suspense>
    </div>
  );
}
