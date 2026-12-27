import type { ProductCardItem } from "@/components/storefront/ProductCard";

export interface CatalogSearchAttributeItem {
  id: string;
  value: string;
  slug: string;
  hexCode?: string | null;
  sortOrder?: number;
  attributeSlug: string;
}

export interface ElasticCatalogProduct extends ProductCardItem {
  description?: string | null;
  fabricDetails?: string | null;
  isFeatured?: boolean;
  createdAt?: string | Date;
  reviewsCount?: number;
  professions?: Array<{
    profession: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  allAttributes?: CatalogSearchAttributeItem[];
  variantSkus?: string[];
}

export type CatalogSortOption = "relevance" | "newest" | "popular" | "price_asc" | "price_desc";

export interface CatalogFilterState {
  search?: string;
  categorySlug?: string;
  professionSlug?: string;
  size?: string;
  colour?: string;
  material?: string;
  fitting?: string;
  sort?: CatalogSortOption;
  page?: number;
  pageSize?: number;
}

export interface ElasticSearchResult {
  engine: "elasticsearch" | "in-memory-elastic";
  items: ElasticCatalogProduct[];
  suggestions: ElasticCatalogProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Computes bounded Levenshtein distance for typo-tolerant fuzzy matching.
 */
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function scoreField(fieldText: string, queryNorm: string, tokens: string[], weight: number): number {
  if (!fieldText) return 0;
  const norm = normalizeText(fieldText);
  if (!norm) return 0;

  let score = 0;
  if (norm === queryNorm) {
    score += weight * 10;
  } else if (norm.startsWith(queryNorm)) {
    score += weight * 7;
  } else if (norm.includes(queryNorm)) {
    score += weight * 4.5;
  }

  const words = norm.split(" ");
  let matchedTokens = 0;
  for (const token of tokens) {
    let bestTokenScore = 0;
    for (const w of words) {
      if (w === token) {
        bestTokenScore = Math.max(bestTokenScore, weight * 3);
      } else if (w.startsWith(token)) {
        bestTokenScore = Math.max(bestTokenScore, weight * 2.2);
      } else if (w.includes(token)) {
        bestTokenScore = Math.max(bestTokenScore, weight * 1.4);
      } else if (token.length >= 3) {
        const dist = editDistance(token, w);
        const maxAllowed = token.length >= 5 ? 2 : 1;
        if (dist <= maxAllowed) {
          bestTokenScore = Math.max(bestTokenScore, weight * (dist === 1 ? 1.3 : 0.9));
        }
      }
    }
    if (bestTokenScore > 0) {
      matchedTokens++;
      score += bestTokenScore;
    }
  }

  if (tokens.length > 1 && matchedTokens === tokens.length) {
    score += weight * 2.5;
  }

  return score;
}

export function scoreProductMatch(product: ElasticCatalogProduct, rawQuery: string): number {
  const queryNorm = normalizeText(rawQuery);
  if (!queryNorm) return 1;
  const tokens = queryNorm.split(" ").filter(Boolean);
  if (tokens.length === 0) return 1;

  const categoryText = (product.categories ?? []).map((c) => `${c.category.name} ${c.category.slug}`).join(" ");
  const professionText = (product.professions ?? []).map((p) => `${p.profession.name} ${p.profession.slug}`).join(" ");
  const attrText = (product.allAttributes ?? []).map((a) => `${a.value} ${a.slug}`).join(" ");
  const skuText = (product.variantSkus ?? []).join(" ");

  const totalScore =
    scoreField(product.name, queryNorm, tokens, 10) +
    scoreField(categoryText, queryNorm, tokens, 6) +
    scoreField(professionText, queryNorm, tokens, 5.5) +
    scoreField(attrText, queryNorm, tokens, 4.5) +
    scoreField(skuText, queryNorm, tokens, 4) +
    scoreField(product.shortDescription ?? "", queryNorm, tokens, 3) +
    scoreField(product.fabricDetails ?? "", queryNorm, tokens, 2.5) +
    scoreField(product.description ?? "", queryNorm, tokens, 1.5);

  return totalScore;
}

function matchesAttribute(
  product: ElasticCatalogProduct,
  attributeSlugs: string[],
  filterValue: string
): boolean {
  const target = filterValue.trim().toLowerCase();
  if (!target) return true;
  const attrs = product.allAttributes ?? [];
  return attrs.some(
    (a) =>
      attributeSlugs.includes(a.attributeSlug.toLowerCase()) &&
      (a.slug.toLowerCase() === target || a.value.toLowerCase() === target)
  );
}

export function filterAndSortElasticCatalog(
  products: ElasticCatalogProduct[],
  filters: CatalogFilterState = {}
): ElasticSearchResult {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters.pageSize ?? 12)));
  const searchQuery = filters.search?.trim() ?? "";
  const hasSearch = searchQuery.length > 0;

  // 1. Apply structured facet filters first
  const filtered = products.filter((p) => {
    if (filters.categorySlug?.trim()) {
      const catTarget = filters.categorySlug.trim().toLowerCase();
      const hasCat = (p.categories ?? []).some((c) => c.category.slug.toLowerCase() === catTarget);
      if (!hasCat) return false;
    }
    if (filters.professionSlug?.trim()) {
      const profTarget = filters.professionSlug.trim().toLowerCase();
      const hasProf = (p.professions ?? []).some((pr) => pr.profession.slug.toLowerCase() === profTarget);
      if (!hasProf) return false;
    }
    if (filters.size?.trim() && !matchesAttribute(p, ["size"], filters.size)) {
      return false;
    }
    if (filters.colour?.trim() && !matchesAttribute(p, ["colour", "color"], filters.colour)) {
      return false;
    }
    if (filters.material?.trim() && !matchesAttribute(p, ["material", "fabric"], filters.material)) {
      return false;
    }
    if (filters.fitting?.trim() && !matchesAttribute(p, ["fitting", "fit"], filters.fitting)) {
      return false;
    }
    return true;
  });

  // 2. Score against Elastic fuzzy query (in-memory, zero DB round-trips)
  let scored: Array<{ product: ElasticCatalogProduct; score: number }>;
  if (hasSearch) {
    scored = filtered
      .map((product) => ({ product, score: scoreProductMatch(product, searchQuery) }))
      .filter((entry) => entry.score > 0);
  } else {
    scored = filtered.map((product) => ({ product, score: 1 }));
  }

  // 3. Sort (relevance wins when searching unless user chose explicit price sort)
  const sort = filters.sort ?? (hasSearch ? "relevance" : "newest");
  scored.sort((a, b) => {
    if (hasSearch && (sort === "relevance" || sort === "newest")) {
      if (b.score !== a.score) return b.score - a.score;
    }
    if (sort === "price_asc") {
      return Number(a.product.basePrice) - Number(b.product.basePrice);
    }
    if (sort === "price_desc") {
      return Number(b.product.basePrice) - Number(a.product.basePrice);
    }
    if (sort === "popular") {
      const featDiff = Number(Boolean(b.product.isFeatured)) - Number(Boolean(a.product.isFeatured));
      if (featDiff !== 0) return featDiff;
      const revDiff = (b.product.reviewsCount ?? 0) - (a.product.reviewsCount ?? 0);
      if (revDiff !== 0) return revDiff;
    }
    const timeA = a.product.createdAt ? new Date(a.product.createdAt).getTime() : 0;
    const timeB = b.product.createdAt ? new Date(b.product.createdAt).getTime() : 0;
    return timeB - timeA;
  });

  const ordered = scored.map((s) => s.product);
  const total = ordered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    engine: "in-memory-elastic",
    items: ordered.slice(start, start + pageSize),
    suggestions: ordered.slice(0, 6),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

/**
 * Queries an external Elasticsearch / OpenSearch cluster when ELASTICSEARCH_URL is configured.
 * Returns null when not configured or unreachable so callers safely use the cached in-memory index.
 */
export async function searchExternalElasticsearch(
  filters: CatalogFilterState
): Promise<{ slugs: string[]; total: number } | null> {
  const baseUrl = process.env.ELASTICSEARCH_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) return null;

  const indexName = process.env.ELASTICSEARCH_INDEX?.trim() || "anamika_products";
  const apiKey = process.env.ELASTICSEARCH_API_KEY?.trim();

  const filterClauses: Array<Record<string, unknown>> = [];
  if (filters.categorySlug) filterClauses.push({ term: { categorySlugs: filters.categorySlug } });
  if (filters.professionSlug) filterClauses.push({ term: { professionSlugs: filters.professionSlug } });
  if (filters.size) filterClauses.push({ term: { sizeSlugs: filters.size } });
  if (filters.colour) filterClauses.push({ term: { colourSlugs: filters.colour } });
  if (filters.material) filterClauses.push({ term: { materialSlugs: filters.material } });
  if (filters.fitting) filterClauses.push({ term: { fittingSlugs: filters.fitting } });

  const mustClauses: Array<Record<string, unknown>> = [];
  if (filters.search?.trim()) {
    mustClauses.push({
      multi_match: {
        query: filters.search.trim(),
        fields: [
          "name^4",
          "categoryNames^2",
          "professionNames^2",
          "shortDescription",
          "description",
          "fabricDetails",
          "attributeValues^2",
          "variantSkus",
        ],
        fuzziness: "AUTO",
      },
    });
  }

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `ApiKey ${apiKey}`;

    const res = await fetch(`${baseUrl}/${encodeURIComponent(indexName)}/_search`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        size: 100,
        _source: ["slug"],
        query: {
          bool: {
            must: mustClauses.length > 0 ? mustClauses : [{ match_all: {} }],
            filter: filterClauses,
          },
        },
      }),
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      hits?: {
        total?: { value?: number } | number;
        hits?: Array<{ _source?: { slug?: string } }>;
      };
    };

    const hits = data.hits?.hits ?? [];
    const slugs = hits.map((h) => h._source?.slug).filter((s): s is string => Boolean(s));
    const total =
      typeof data.hits?.total === "number"
        ? data.hits.total
        : (data.hits?.total?.value ?? slugs.length);

    return { slugs, total };
  } catch {
    return null;
  }
}
