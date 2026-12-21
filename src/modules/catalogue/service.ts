import { Prisma, PublishStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export type StorefrontSort = "newest" | "popular" | "price_asc" | "price_desc";

export interface ProductQueryFilters {
  search?: string;
  categorySlug?: string;
  professionSlug?: string;
  size?: string;
  colour?: string;
  material?: string;
  fitting?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: StorefrontSort;
  page?: number;
  pageSize?: number;
}

export interface AdminProductQueryFilters {
  search?: string;
  status?: PublishStatus;
  includeArchived?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CreateProductInput {
  name: string;
  slug?: string;
  shortDescription?: string | null;
  description?: string | null;
  fabricDetails?: string | null;
  careInstructions?: string | null;
  hsnCode?: string | null;
  gstRate?: number;
  basePrice: number;
  compareAtPrice?: number | null;
  isCustomisable?: boolean;
  codAllowed?: boolean;
  isFeatured?: boolean;
  status?: PublishStatus;
  initialStock?: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  categoryIds?: string[];
  professionIds?: string[];
  attributeIds?: string[];
  attributeValueIds?: string[];
  images?: Array<{
    url: string;
    altText?: string | null;
    sortOrder?: number;
    isPrimary?: boolean;
  }>;
}

export type UpdateProductInput = Partial<
  Omit<
    CreateProductInput,
    "categoryIds" | "professionIds" | "attributeIds" | "attributeValueIds" | "images"
  >
>;

export class CatalogueValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "CatalogueValidationError";
  }
}

export class CatalogueNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Product not found") {
    super(message);
    this.name = "CatalogueNotFoundError";
  }
}

export class CatalogueConflictError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "CatalogueConflictError";
  }
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildAttributeFilterCondition(
  attributeSlugs: string[],
  value: string
): Prisma.ProductWhereInput {
  const normalized = value.trim();
  const attrFilter: Prisma.AttributeValueWhereInput = {
    archivedAt: null,
    attribute: { slug: { in: attributeSlugs } },
    OR: [{ slug: normalized }, { value: normalized }],
  };

  return {
    OR: [
      {
        attributeValues: {
          some: { attributeValue: attrFilter },
        },
      },
      {
        variants: {
          some: {
            archivedAt: null,
            isActive: true,
            attributeValues: {
              some: { attributeValue: attrFilter },
            },
          },
        },
      },
    ],
  };
}

/**
 * Builds a Prisma ProductWhereInput for public storefront queries,
 * always excluding DRAFT, ARCHIVED, and soft-deleted products.
 */
export function buildStorefrontProductWhere(
  filters: ProductQueryFilters = {}
): Prisma.ProductWhereInput {
  const andConditions: Prisma.ProductWhereInput[] = [];

  const search = filters.search?.trim();
  if (search) {
    andConditions.push({
      OR: [
        { name: { contains: search } },
        { shortDescription: { contains: search } },
        { description: { contains: search } },
        { metaTitle: { contains: search } },
        {
          variants: {
            some: {
              sku: { contains: search },
              archivedAt: null,
              isActive: true,
            },
          },
        },
      ],
    });
  }

  if (filters.categorySlug?.trim()) {
    andConditions.push({
      categories: {
        some: {
          category: {
            slug: filters.categorySlug.trim(),
            status: PublishStatus.PUBLISHED,
            archivedAt: null,
          },
        },
      },
    });
  }

  if (filters.professionSlug?.trim()) {
    andConditions.push({
      professions: {
        some: {
          profession: {
            slug: filters.professionSlug.trim(),
            status: PublishStatus.PUBLISHED,
          },
        },
      },
    });
  }

  if (filters.size?.trim()) {
    andConditions.push(buildAttributeFilterCondition(["size"], filters.size));
  }

  if (filters.colour?.trim()) {
    andConditions.push(buildAttributeFilterCondition(["colour", "color"], filters.colour));
  }

  if (filters.material?.trim()) {
    andConditions.push(buildAttributeFilterCondition(["material", "fabric"], filters.material));
  }

  if (filters.fitting?.trim()) {
    andConditions.push(buildAttributeFilterCondition(["fitting", "fit"], filters.fitting));
  }

  const where: Prisma.ProductWhereInput = {
    status: PublishStatus.PUBLISHED,
    archivedAt: null,
  };

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.basePrice = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  return where;
}

function resolveStorefrontOrderBy(
  sort: StorefrontSort = "newest"
): Prisma.ProductOrderByWithRelationInput | Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return { basePrice: "asc" };
    case "price_desc":
      return { basePrice: "desc" };
    case "popular":
      return [{ isFeatured: "desc" }, { reviews: { _count: "desc" } }, { createdAt: "desc" }];
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}

export async function queryStorefrontProducts(filters: ProductQueryFilters = {}) {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters.pageSize ?? 20)));
  const skip = (page - 1) * pageSize;

  const where = buildStorefrontProductWhere(filters);
  const orderBy = resolveStorefrontOrderBy(filters.sort);

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      include: {
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 6,
        },
        categories: {
          include: {
            category: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        professions: {
          include: {
            profession: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        attributeValues: {
          where: {
            attributeValue: {
              archivedAt: null,
              attribute: { slug: { in: ["colour", "color"] } },
            },
          },
          select: {
            attributeValue: {
              select: {
                id: true,
                value: true,
                slug: true,
                hexCode: true,
                sortOrder: true,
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
              select: { quantityOnHand: true, reservedQuantity: true, allowBackorder: true },
            },
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getProductDetailBySlug(slug: string) {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) {
    return null;
  }

  const product = await prisma.product.findFirst({
    where: {
      slug: normalizedSlug,
      status: PublishStatus.PUBLISHED,
      archivedAt: null,
    },
    include: {
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      categories: {
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      },
      professions: {
        include: {
          profession: {
            select: { id: true, name: true, slug: true },
          },
        },
      },
      attributes: {
        orderBy: { sortOrder: "asc" },
        include: { attribute: true },
      },
      attributeValues: {
        where: { attributeValue: { archivedAt: null } },
        include: {
          attributeValue: {
            include: { attribute: true },
          },
        },
      },
      variants: {
        where: { archivedAt: null, isActive: true },
        include: {
          inventory: {
            select: {
              quantityOnHand: true,
              reservedQuantity: true,
              lowStockThreshold: true,
              allowBackorder: true,
            },
          },
          attributeValues: {
            include: {
              attributeValue: {
                include: { attribute: true },
              },
            },
          },
        },
      },
      reviews: {
        where: { status: PublishStatus.PUBLISHED },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!product) {
    return null;
  }

  const groupedMap = new Map<
    string,
    {
      id: string;
      name: string;
      slug: string;
      type: string;
      values: Array<{
        id: string;
        value: string;
        slug: string;
        hexCode: string | null;
      }>;
    }
  >();

  for (const pav of product.attributeValues) {
    const val = pav.attributeValue;
    const attr = val.attribute;
    let group = groupedMap.get(attr.id);
    if (!group) {
      group = {
        id: attr.id,
        name: attr.name,
        slug: attr.slug,
        type: attr.type,
        values: [],
      };
      groupedMap.set(attr.id, group);
    }
    if (!group.values.some((v) => v.id === val.id)) {
      group.values.push({
        id: val.id,
        value: val.value,
        slug: val.slug,
        hexCode: val.hexCode ?? null,
      });
    }
  }

  const categoryIds = product.categories.map((c) => c.categoryId);
  const categorySlugs = product.categories.map((c) => c.category.slug);

  const sizeChartKeys = [
    ...categorySlugs.map((catSlug) => `size_chart:${catSlug}`),
    "size_chart",
  ];

  const [sizeChartSetting, relatedProducts] = await Promise.all([
    prisma.storeSetting
      .findFirst({
        where: { key: { in: sizeChartKeys } },
      })
      .catch(() => null),
    categoryIds.length > 0
      ? prisma.product.findMany({
          where: {
            id: { not: product.id },
            status: PublishStatus.PUBLISHED,
            archivedAt: null,
            categories: {
              some: { categoryId: { in: categoryIds } },
            },
          },
          take: 4,
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
          include: {
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
          },
        })
      : Promise.resolve([]),
  ]);

  let sizeChart: unknown = null;
  if (sizeChartSetting?.valueJson) {
    try {
      sizeChart = JSON.parse(sizeChartSetting.valueJson);
    } catch {
      sizeChart = null;
    }
  }

  return {
    ...product,
    groupedAttributes: Array.from(groupedMap.values()),
    sizeChart,
    relatedProducts,
    approvedReviews: product.reviews,
  };
}

function cartesianProduct(groups: string[][]): string[][] {
  return groups.reduce<string[][]>(
    (acc, group) => {
      const next: string[][] = [];
      for (const prefix of acc) {
        for (const item of group) {
          next.push([...prefix, item]);
        }
      }
      return next;
    },
    [[]]
  );
}

function buildComboKey(attributeValueIds: string[]): string {
  return [...attributeValueIds].sort().join("|");
}

function allocateUniqueSku(baseSlug: string, valueSlugs: string[], usedSkus: Set<string>): string {
  const rawBase = `${baseSlug}-${valueSlugs.join("-")}`
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  const prefix = rawBase || "SKU";
  if (!usedSkus.has(prefix)) {
    usedSkus.add(prefix);
    return prefix;
  }

  let suffix = 2;
  while (usedSkus.has(`${prefix}-${suffix}`)) {
    suffix += 1;
  }
  const uniqueSku = `${prefix}-${suffix}`;
  usedSkus.add(uniqueSku);
  return uniqueSku;
}

/**
 * Generates a Cartesian product of attributeValueGroups for a product,
 * skipping duplicate combinations already present on the product and
 * guaranteeing globally unique SKUs.
 */
export async function generateVariantMatrix(
  productId: string,
  attributeValueGroups: string[][]
) {
  if (!productId?.trim()) {
    throw new CatalogueValidationError("productId is required");
  }

  if (!Array.isArray(attributeValueGroups) || attributeValueGroups.length === 0) {
    throw new CatalogueValidationError("attributeValueGroups must contain at least one group");
  }

  const sanitizedGroups = attributeValueGroups.map((group) =>
    Array.from(new Set(group.map((id) => id.trim()).filter(Boolean)))
  );

  if (sanitizedGroups.some((group) => group.length === 0)) {
    throw new CatalogueValidationError("Every attribute value group must contain at least one ID");
  }

  const seenAcrossGroups = new Set<string>();
  for (const group of sanitizedGroups) {
    for (const id of group) {
      if (seenAcrossGroups.has(id)) {
        throw new CatalogueValidationError(
          `Duplicate attribute value ID across groups: ${id}`
        );
      }
      seenAcrossGroups.add(id);
    }
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      slug: true,
      name: true,
      basePrice: true,
      archivedAt: true,
    },
  });

  if (!product || product.archivedAt !== null) {
    throw new CatalogueNotFoundError("Product not found or archived");
  }

  const allRequestedIds = Array.from(seenAcrossGroups);
  const attributeValues = await prisma.attributeValue.findMany({
    where: {
      id: { in: allRequestedIds },
      archivedAt: null,
    },
    include: {
      attribute: {
        select: { id: true, slug: true, sortOrder: true },
      },
    },
  });

  const valueMap = new Map(attributeValues.map((av) => [av.id, av]));
  for (const id of allRequestedIds) {
    if (!valueMap.has(id)) {
      throw new CatalogueValidationError(`Attribute value not found or archived: ${id}`);
    }
  }

  const seenAttributeIds = new Set<string>();
  for (const group of sanitizedGroups) {
    const groupAttrIds = new Set(group.map((id) => valueMap.get(id)!.attribute.id));
    for (const attrId of groupAttrIds) {
      if (seenAttributeIds.has(attrId)) {
        throw new CatalogueValidationError(
          `Duplicate attribute across groups: ${attrId}`
        );
      }
    }
    for (const attrId of groupAttrIds) {
      seenAttributeIds.add(attrId);
    }
  }

  const rawCombos = cartesianProduct(sanitizedGroups);

  return prisma.$transaction(async (tx) => {
    const existingVariants = await tx.productVariant.findMany({
      where: { productId },
      include: {
        attributeValues: {
          select: { attributeValueId: true },
        },
      },
    });

    const existingComboKeys = new Set<string>(
      existingVariants.map((v) =>
        buildComboKey(v.attributeValues.map((av) => av.attributeValueId))
      )
    );

    const seenInputKeys = new Set<string>();
    const newCombos: string[][] = [];
    let skippedCount = 0;

    for (const combo of rawCombos) {
      const key = buildComboKey(combo);
      if (existingComboKeys.has(key) || seenInputKeys.has(key)) {
        skippedCount += 1;
        continue;
      }
      seenInputKeys.add(key);
      newCombos.push(combo);
    }

    if (newCombos.length === 0) {
      return {
        created: [],
        skippedCount,
      };
    }

    const candidatePrefixes = Array.from(
      new Set(
        newCombos.map((combo) => {
          const orderedVals = [...combo]
            .map((id) => valueMap.get(id)!)
            .sort((a, b) => a.attribute.sortOrder - b.attribute.sortOrder);
          return `${product.slug}-${orderedVals.map((v) => v.slug).join("-")}`
            .toUpperCase()
            .replace(/[^A-Z0-9-]+/g, "-")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "");
        })
      )
    );

    const collidingVariants = await tx.productVariant.findMany({
      where: {
        OR: candidatePrefixes.map((prefix) => ({
          sku: { startsWith: prefix },
        })),
      },
      select: { sku: true },
    });

    const usedSkus = new Set<string>(collidingVariants.map((v) => v.sku));
    for (const v of existingVariants) {
      usedSkus.add(v.sku);
    }

    const created = [];

    for (const combo of newCombos) {
      const orderedVals = [...combo]
        .map((id) => valueMap.get(id)!)
        .sort((a, b) => a.attribute.sortOrder - b.attribute.sortOrder);

      const sku = allocateUniqueSku(
        product.slug,
        orderedVals.map((v) => v.slug),
        usedSkus
      );
      const title = orderedVals.map((v) => v.value).join(" / ");

      const variant = await tx.productVariant.create({
        data: {
          productId: product.id,
          sku,
          title,
          price: product.basePrice,
        },
      });

      await tx.variantAttributeValue.createMany({
        data: combo.map((attributeValueId) => ({
          variantId: variant.id,
          attributeValueId,
        })),
      });

      await tx.inventory.create({
        data: {
          variantId: variant.id,
          quantityOnHand: 0,
          reservedQuantity: 0,
        },
      });

      created.push(variant);
    }

    return {
      created,
      skippedCount,
    };
  });
}

export async function listAdminProducts(filters: AdminProductQueryFilters = {}) {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters.pageSize ?? 20)));
  const skip = (page - 1) * pageSize;

  const where: Prisma.ProductWhereInput = {
    ...(filters.includeArchived ? {} : { archivedAt: null }),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.search?.trim()
      ? {
          OR: [
            { name: { contains: filters.search.trim() } },
            { slug: { contains: filters.search.trim() } },
            { variants: { some: { sku: { contains: filters.search.trim() } } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
        _count: { select: { variants: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdminProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      categories: { include: { category: true } },
      professions: { include: { profession: true } },
      attributes: { orderBy: { sortOrder: "asc" }, include: { attribute: true } },
      attributeValues: { include: { attributeValue: { include: { attribute: true } } } },
      variants: {
        where: { archivedAt: null },
        include: {
          inventory: true,
          attributeValues: { include: { attributeValue: true } },
        },
      },
    },
  });

  if (!product) {
    throw new CatalogueNotFoundError();
  }

  return product;
}

export async function createProduct(input: CreateProductInput) {
  const baseSlug = slugify(input.slug ?? input.name);
  if (!baseSlug) {
    throw new CatalogueValidationError("Product slug cannot be empty");
  }

  let slug = baseSlug;
  const existing = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (existing) {
    if (input.slug?.trim()) {
      throw new CatalogueConflictError(`Product slug already exists: ${slug}`);
    }
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const autoSkuBase =
    slug
      .replace(/[^a-z0-9]+/gi, "")
      .toUpperCase()
      .slice(0, 8) || "ITEM";
  const autoSku = `AG-${autoSkuBase}-${Math.floor(100 + Math.random() * 900)}`;

  return prisma.product.create({
    data: {
      name: input.name.trim(),
      slug,
      shortDescription: input.shortDescription ?? null,
      description: input.description ?? null,
      fabricDetails: input.fabricDetails ?? null,
      careInstructions: input.careInstructions ?? null,
      hsnCode: input.hsnCode ?? null,
      gstRate: input.gstRate ?? 5.0,
      basePrice: input.basePrice,
      compareAtPrice: input.compareAtPrice ?? null,
      isCustomisable: input.isCustomisable ?? false,
      codAllowed: input.codAllowed ?? true,
      isFeatured: input.isFeatured ?? false,
      status: input.status ?? PublishStatus.DRAFT,
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
      ...(input.initialStock !== undefined
        ? {
            variants: {
              create: {
                sku: autoSku,
                title: "Standard",
                price: input.basePrice,
                compareAtPrice: input.compareAtPrice ?? null,
                isActive: true,
                inventory: {
                  create: {
                    quantityOnHand: Math.max(0, Math.floor(input.initialStock)),
                    reservedQuantity: 0,
                    lowStockThreshold: 5,
                    allowBackorder: false,
                  },
                },
              },
            },
          }
        : {}),
      ...(input.categoryIds?.length
        ? {
            categories: {
              create: input.categoryIds.map((categoryId, idx) => ({
                categoryId,
                isPrimary: idx === 0,
              })),
            },
          }
        : {}),
      ...(input.professionIds?.length
        ? {
            professions: {
              create: input.professionIds.map((professionId) => ({ professionId })),
            },
          }
        : {}),
      ...(input.attributeIds?.length
        ? {
            attributes: {
              create: input.attributeIds.map((attributeId, idx) => ({
                attributeId,
                sortOrder: idx,
              })),
            },
          }
        : {}),
      ...(input.attributeValueIds?.length
        ? {
            attributeValues: {
              create: input.attributeValueIds.map((attributeValueId) => ({
                attributeValueId,
              })),
            },
          }
        : {}),
      ...(input.images?.length
        ? {
            images: {
              create: input.images.map((img, idx) => ({
                url: img.url,
                altText: img.altText ?? null,
                sortOrder: img.sortOrder ?? idx,
                isPrimary: img.isPrimary ?? idx === 0,
              })),
            },
          }
        : {}),
    },
    include: {
      variants: { select: { id: true } },
    },
  });
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true, slug: true } });
  if (!existing) {
    throw new CatalogueNotFoundError();
  }

  let nextSlug: string | undefined;
  if (input.slug !== undefined) {
    nextSlug = slugify(input.slug);
    if (!nextSlug) {
      throw new CatalogueValidationError("Product slug cannot be empty");
    }
    if (nextSlug !== existing.slug) {
      const collision = await prisma.product.findUnique({
        where: { slug: nextSlug },
        select: { id: true },
      });
      if (collision) {
        throw new CatalogueConflictError(`Product slug already exists: ${nextSlug}`);
      }
    }
  }

  return prisma.product.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
      ...(input.shortDescription !== undefined ? { shortDescription: input.shortDescription } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.fabricDetails !== undefined ? { fabricDetails: input.fabricDetails } : {}),
      ...(input.careInstructions !== undefined ? { careInstructions: input.careInstructions } : {}),
      ...(input.hsnCode !== undefined ? { hsnCode: input.hsnCode } : {}),
      ...(input.gstRate !== undefined ? { gstRate: input.gstRate } : {}),
      ...(input.basePrice !== undefined ? { basePrice: input.basePrice } : {}),
      ...(input.compareAtPrice !== undefined ? { compareAtPrice: input.compareAtPrice } : {}),
      ...(input.isCustomisable !== undefined ? { isCustomisable: input.isCustomisable } : {}),
      ...(input.codAllowed !== undefined ? { codAllowed: input.codAllowed } : {}),
      ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle } : {}),
      ...(input.metaDescription !== undefined ? { metaDescription: input.metaDescription } : {}),
    },
  });
}

export async function archiveProduct(id: string) {
  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new CatalogueNotFoundError();
  }

  return prisma.product.update({
    where: { id },
    data: {
      status: PublishStatus.ARCHIVED,
      archivedAt: new Date(),
    },
  });
}
