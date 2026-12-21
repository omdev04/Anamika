import { PublishStatus } from "@prisma/client";
import { cachedQuery } from "@/lib/cache";
import { prisma } from "@/lib/db";
import {
  getProductDetailBySlug,
  queryStorefrontProducts,
  type ProductQueryFilters,
} from "@/modules/catalogue/service";

export interface StorefrontTaxonomyItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl?: string | null;
}

export interface StorefrontAttributeFilters {
  sizes: Array<{ label: string; value: string }>;
  colours: Array<{ label: string; value: string }>;
  materials: Array<{ label: string; value: string }>;
  fittings: Array<{ label: string; value: string }>;
}

/**
 * Safely queries storefront products, returning an empty paginated result if MySQL is unavailable.
 */
export async function safeQueryStorefrontProducts(filters: ProductQueryFilters = {}) {
  if (!process.env.DATABASE_URL) {
    return {
      items: [],
      total: 0,
      page: filters.page ?? 1,
      pageSize: filters.pageSize ?? 20,
      totalPages: 1,
    };
  }
  return cachedQuery(
    ["storefront-products-v3", JSON.stringify(filters)],
    async () => {
      try {
        return await queryStorefrontProducts(filters);
      } catch {
        return {
          items: [],
          total: 0,
          page: filters.page ?? 1,
          pageSize: filters.pageSize ?? 20,
          totalPages: 1,
        };
      }
    },
    { revalidate: 60, tags: ["catalogue"] }
  );
}

/**
 * Safely fetches active categories and professions for storefront navigation and filters.
 */
export async function safeGetStorefrontTaxonomies(): Promise<{
  categories: StorefrontTaxonomyItem[];
  professions: StorefrontTaxonomyItem[];
  attributes: StorefrontAttributeFilters;
}> {
  if (!process.env.DATABASE_URL) {
    return {
      categories: [],
      professions: [],
      attributes: { sizes: [], colours: [], materials: [], fittings: [] },
    };
  }
  return cachedQuery(
    ["storefront-taxonomies-v2"],
    async () => {
      try {
        const [categories, professions, attrValues] = await Promise.all([
          prisma.category.findMany({
            where: { status: PublishStatus.PUBLISHED, archivedAt: null },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: { id: true, name: true, slug: true, description: true, imageUrl: true },
          }),
          prisma.profession.findMany({
            where: { status: PublishStatus.PUBLISHED },
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: { id: true, name: true, slug: true, description: true, imageUrl: true },
          }),
          prisma.attributeValue.findMany({
            where: { archivedAt: null },
            orderBy: { sortOrder: "asc" },
            select: {
              value: true,
              slug: true,
              attribute: { select: { slug: true } },
            },
          }),
        ]);

        const sizes: Array<{ label: string; value: string }> = [];
        const colours: Array<{ label: string; value: string }> = [];
        const materials: Array<{ label: string; value: string }> = [];
        const fittings: Array<{ label: string; value: string }> = [];

        for (const av of attrValues) {
          const attrSlug = av.attribute.slug;
          const item = { label: av.value, value: av.slug };
          if (attrSlug === "size") sizes.push(item);
          else if (attrSlug === "colour" || attrSlug === "color") colours.push(item);
          else if (attrSlug === "material" || attrSlug === "fabric") materials.push(item);
          else if (attrSlug === "fitting" || attrSlug === "fit") fittings.push(item);
        }

        return {
          categories,
          professions,
          attributes: { sizes, colours, materials, fittings },
        };
      } catch {
        return {
          categories: [],
          professions: [],
          attributes: { sizes: [], colours: [], materials: [], fittings: [] },
        };
      }
    },
    { revalidate: 120, tags: ["catalogue"] }
  );
}

export async function safeGetPublishedFaqs() {
  if (!process.env.DATABASE_URL) return [];
  return cachedQuery(
    ["published-faqs"],
    async () => {
      try {
        return await prisma.faq.findMany({
          where: { status: PublishStatus.PUBLISHED },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: { id: true, question: true, answer: true, category: true },
        });
      } catch {
        return [];
      }
    },
    { revalidate: 120, tags: ["cms"] }
  );
}

export function pickQueryParam(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function buildPaginationHref(
  basePath: string,
  searchParams: Record<string, string | string[] | undefined>,
  nextPage: number
): string {
  const qs = new URLSearchParams();
  for (const [key, raw] of Object.entries(searchParams)) {
    if (key === "page") continue;
    const val = pickQueryParam(raw);
    if (val) {
      qs.set(key, val);
    }
  }
  qs.set("page", String(nextPage));
  return `${basePath}?${qs.toString()}`;
}

export async function safeGetProductDetailBySlug(slug: string) {
  if (!process.env.DATABASE_URL) return null;
  const normalized = slug.trim();
  if (!normalized) return null;
  return cachedQuery(
    ["product-detail", normalized],
    async () => {
      try {
        return await getProductDetailBySlug(normalized);
      } catch {
        return null;
      }
    },
    { revalidate: 120, tags: ["catalogue"] }
  );
}

export async function safeGetPolicyPage(slug: string) {
  if (!process.env.DATABASE_URL) return null;
  return cachedQuery(
    ["policy-page", slug],
    async () => {
      try {
        return await prisma.page.findFirst({
          where: { slug, status: PublishStatus.PUBLISHED },
          select: {
            title: true,
            slug: true,
            contentMarkdown: true,
            metaTitle: true,
            metaDescription: true,
          },
        });
      } catch {
        return null;
      }
    },
    { revalidate: 120, tags: ["cms"] }
  );
}
