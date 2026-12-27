import { NextResponse } from "next/server";
import { z } from "zod";
import {
  filterAndSortElasticCatalog,
  searchExternalElasticsearch,
  type CatalogSortOption,
} from "@/lib/elastic-search";
import { safeGetAllStorefrontCatalogForSearch } from "@/modules/catalogue/storefront-helpers";

const searchQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  search: z.string().trim().max(200).optional(),
  category: z.string().trim().max(120).optional(),
  profession: z.string().trim().max(120).optional(),
  size: z.string().trim().max(64).optional(),
  colour: z.string().trim().max(64).optional(),
  material: z.string().trim().max(64).optional(),
  fitting: z.string().trim().max(64).optional(),
  sort: z.enum(["relevance", "newest", "popular", "price_asc", "price_desc"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const parsed = searchQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid search query" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const search = d.q ?? d.search ?? "";
  const filters = {
    search,
    categorySlug: d.category,
    professionSlug: d.profession,
    size: d.size,
    colour: d.colour,
    material: d.material,
    fitting: d.fitting,
    sort: d.sort as CatalogSortOption | undefined,
    page: d.page ?? 1,
    pageSize: d.pageSize ?? 12,
  };

  // Uses 120s cached catalog index — zero per-keystroke MySQL queries
  const catalog = await safeGetAllStorefrontCatalogForSearch();

  // Optional external Elasticsearch cluster when ELASTICSEARCH_URL is configured in .env
  const external = await searchExternalElasticsearch(filters);
  if (external) {
    const bySlug = new Map(catalog.map((p) => [p.slug, p]));
    const matched = external.slugs
      .map((s) => bySlug.get(s))
      .filter((p): p is (typeof catalog)[number] => Boolean(p));
    const page = filters.page;
    const pageSize = filters.pageSize;
    const total = matched.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (Math.min(page, totalPages) - 1) * pageSize;
    return NextResponse.json({
      engine: "elasticsearch",
      items: matched.slice(start, start + pageSize),
      suggestions: matched.slice(0, 6),
      total,
      page: Math.min(page, totalPages),
      pageSize,
      totalPages,
    });
  }

  const result = filterAndSortElasticCatalog(catalog, filters);
  return NextResponse.json(result);
}
