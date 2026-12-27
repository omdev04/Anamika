import { PublishStatus } from "@prisma/client";
import { cachedQuery } from "@/lib/cache";
import { prisma } from "@/lib/db";
import type { ElasticCatalogProduct } from "@/lib/elastic-search";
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

/**
 * Loads the published storefront catalogue once per cache window (120s) for
 * Elastic-style fuzzy search & instant facet filtering with zero per-keystroke DB hits.
 */
export async function safeGetAllStorefrontCatalogForSearch(): Promise<ElasticCatalogProduct[]> {
  if (!process.env.DATABASE_URL) return [];
  return cachedQuery(
    ["storefront-elastic-catalog-v1"],
    async () => {
      try {
        const rows = await prisma.product.findMany({
          where: { status: PublishStatus.PUBLISHED, archivedAt: null },
          orderBy: { createdAt: "desc" },
          include: {
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 6,
            },
            categories: {
              include: {
                category: { select: { id: true, name: true, slug: true } },
              },
            },
            professions: {
              include: {
                profession: { select: { id: true, name: true, slug: true } },
              },
            },
            attributeValues: {
              where: { attributeValue: { archivedAt: null } },
              select: {
                attributeValue: {
                  select: {
                    id: true,
                    value: true,
                    slug: true,
                    hexCode: true,
                    sortOrder: true,
                    attribute: { select: { slug: true } },
                  },
                },
              },
            },
            variants: {
              where: { archivedAt: null, isActive: true },
              select: {
                id: true,
                sku: true,
                price: true,
                compareAtPrice: true,
                inventory: {
                  select: {
                    quantityOnHand: true,
                    reservedQuantity: true,
                    allowBackorder: true,
                  },
                },
              },
            },
            _count: { select: { reviews: true } },
          },
        });

        return rows.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          shortDescription: p.shortDescription,
          description: p.description,
          fabricDetails: p.fabricDetails,
          isFeatured: p.isFeatured,
          isCustomisable: p.isCustomisable,
          createdAt: p.createdAt.toISOString(),
          reviewsCount: p._count.reviews,
          basePrice: Number(p.basePrice),
          compareAtPrice: p.compareAtPrice !== null ? Number(p.compareAtPrice) : null,
          images: p.images.map((img) => ({
            url: img.url,
            altText: img.altText,
          })),
          categories: p.categories.map((c) => ({
            category: c.category,
          })),
          professions: p.professions.map((pr) => ({
            profession: pr.profession,
          })),
          attributeValues: p.attributeValues
            .filter((av) => ["colour", "color"].includes(av.attributeValue.attribute.slug.toLowerCase()))
            .map((av) => ({
              attributeValue: {
                id: av.attributeValue.id,
                value: av.attributeValue.value,
                slug: av.attributeValue.slug,
                hexCode: av.attributeValue.hexCode,
                sortOrder: av.attributeValue.sortOrder,
              },
            })),
          allAttributes: p.attributeValues.map((av) => ({
            id: av.attributeValue.id,
            value: av.attributeValue.value,
            slug: av.attributeValue.slug,
            hexCode: av.attributeValue.hexCode,
            sortOrder: av.attributeValue.sortOrder,
            attributeSlug: av.attributeValue.attribute.slug,
          })),
          variantSkus: p.variants.map((v) => v.sku),
          variants: p.variants.map((v) => ({
            id: v.id,
            price: Number(v.price),
            inventory: v.inventory,
          })),
        }));
      } catch {
        return [];
      }
    },
    { revalidate: 120, tags: ["catalogue"] }
  );
}
