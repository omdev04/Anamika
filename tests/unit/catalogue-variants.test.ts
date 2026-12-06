import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    product: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    productVariant: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    variantAttributeValue: {
      createMany: vi.fn(),
    },
    attribute: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    attributeValue: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    inventory: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    storeSetting: {
      findFirst: vi.fn(),
    },
    session: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

import {
  buildStorefrontProductWhere,
  generateVariantMatrix,
  getProductDetailBySlug,
  queryStorefrontProducts,
} from "@/modules/catalogue/service";
import {
  InsufficientStockError,
  adjustInventory,
} from "@/modules/inventory/service";

describe("Catalogue, Variant Matrix & Inventory Services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (callbackOrOps: unknown) => {
      if (typeof callbackOrOps === "function") {
        return callbackOrOps(mockPrisma);
      }
      return Promise.all(callbackOrOps as Promise<unknown>[]);
    });
  });

  describe("generateVariantMatrix", () => {
    it("generates Cartesian combinations, skips existing combinations, and enforces unique SKUs", async () => {
      mockPrisma.product.findUnique.mockResolvedValue({
        id: "prod_1",
        slug: "classic-doctor-coat",
        name: "Classic Doctor Coat",
        basePrice: 1299,
        archivedAt: null,
      });

      mockPrisma.attributeValue.findMany.mockResolvedValue([
        { id: "val_s", slug: "s", value: "S", archivedAt: null, attribute: { slug: "size", sortOrder: 1 } },
        { id: "val_m", slug: "m", value: "M", archivedAt: null, attribute: { slug: "size", sortOrder: 1 } },
        { id: "val_white", slug: "white", value: "White", archivedAt: null, attribute: { slug: "colour", sortOrder: 2 } },
        { id: "val_navy", slug: "navy", value: "Navy", archivedAt: null, attribute: { slug: "colour", sortOrder: 2 } },
      ]);

      // Existing variant already covers S + White, and another variant already took the navy-m SKU
      mockPrisma.productVariant.findMany
        .mockResolvedValueOnce([
          {
            id: "var_existing",
            sku: "CLASSIC-DOCTOR-COAT-S-WHITE",
            attributeValues: [
              { attributeValueId: "val_s" },
              { attributeValueId: "val_white" },
            ],
          },
        ])
        .mockResolvedValueOnce([
          { sku: "CLASSIC-DOCTOR-COAT-M-NAVY" },
        ]);

      let createdCounter = 0;
      mockPrisma.productVariant.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
        createdCounter += 1;
        return {
          id: `var_new_${createdCounter}`,
          ...data,
        };
      });
      mockPrisma.variantAttributeValue.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.inventory.create.mockResolvedValue({ id: "inv_1" });

      const result = await generateVariantMatrix("prod_1", [
        ["val_s", "val_m"],
        ["val_white", "val_navy"],
      ]);

      // 2x2 = 4 total combinations; 1 already exists -> 3 created, 1 skipped
      expect(result.skippedCount).toBe(1);
      expect(result.created).toHaveLength(3);

      const createdSkus = result.created.map((v) => v.sku);
      // Must be unique and must not collide with existing CLASSIC-DOCTOR-COAT-M-NAVY
      expect(new Set(createdSkus).size).toBe(3);
      expect(createdSkus).not.toContain("CLASSIC-DOCTOR-COAT-S-WHITE");
      expect(createdSkus).not.toContain("CLASSIC-DOCTOR-COAT-M-NAVY");
      expect(createdSkus.some((sku) => sku.startsWith("CLASSIC-DOCTOR-COAT-M-NAVY-"))).toBe(true);
      expect(mockPrisma.inventory.create).toHaveBeenCalledTimes(3);
    });

    it("rejects empty attribute value groups", async () => {
      await expect(generateVariantMatrix("prod_1", [])).rejects.toThrow();
      await expect(generateVariantMatrix("prod_1", [["val_s"], []])).rejects.toThrow();
    });
  });

  describe("queryStorefrontProducts", () => {
    it("builds Prisma where excluding DRAFT/ARCHIVED and archivedAt, and applies all storefront filters", async () => {
      const where = buildStorefrontProductWhere({
        search: "scrubs",
        categorySlug: "medical-scrubs",
        professionSlug: "surgeons",
        size: "m",
        colour: "navy",
        material: "cotton-blend",
        minPrice: 800,
        maxPrice: 2500,
      });

      expect(where.status).toBe("PUBLISHED");
      expect(where.archivedAt).toBeNull();
      expect(where.basePrice).toEqual({ gte: 800, lte: 2500 });

      const serialized = JSON.stringify(where);
      expect(serialized).toContain("scrubs");
      expect(serialized).toContain("medical-scrubs");
      expect(serialized).toContain("surgeons");
      expect(serialized).toContain("cotton-blend");
      expect(serialized).toContain("navy");

      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      const res = await queryStorefrontProducts({
        search: "scrubs",
        sort: "price_asc",
        page: 2,
        pageSize: 12,
      });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: "PUBLISHED",
            archivedAt: null,
          }),
          orderBy: { basePrice: "asc" },
          skip: 12,
          take: 12,
        })
      );
      expect(res.page).toBe(2);
      expect(res.pageSize).toBe(12);
    });

    it("returns product detail with HEX swatches, inventory, size chart, related products, and approved reviews", async () => {
      mockPrisma.product.findFirst.mockResolvedValue({
        id: "prod_1",
        slug: "classic-doctor-coat",
        name: "Classic Doctor Coat",
        status: "PUBLISHED",
        archivedAt: null,
        basePrice: 1299,
        images: [],
        categories: [{ categoryId: "cat_1", category: { id: "cat_1", slug: "lab-coats", name: "Lab Coats" } }],
        professions: [],
        attributes: [{ attribute: { id: "attr_col", name: "Colour", slug: "colour", type: "COLOR_SWATCH" } }],
        attributeValues: [
          {
            attributeValue: {
              id: "val_navy",
              value: "Navy",
              slug: "navy",
              hexCode: "#1B365D",
              attributeId: "attr_col",
              attribute: { id: "attr_col", name: "Colour", slug: "colour", type: "COLOR_SWATCH" },
            },
          },
        ],
        variants: [
          {
            id: "var_1",
            sku: "COAT-NAVY-M",
            inventory: { quantityOnHand: 15, reservedQuantity: 2, allowBackorder: false },
            attributeValues: [],
          },
        ],
        reviews: [{ id: "rev_1", rating: 5, status: "PUBLISHED", comment: "Great fit" }],
      });
      mockPrisma.storeSetting.findFirst.mockResolvedValue({
        key: "size_chart",
        valueJson: JSON.stringify({ unit: "inches", rows: [{ size: "M", chest: 40 }] }),
      });
      mockPrisma.product.findMany.mockResolvedValue([
        { id: "prod_2", slug: "surgeon-scrub", name: "Surgeon Scrub", basePrice: 999 },
      ]);

      const detail = await getProductDetailBySlug("classic-doctor-coat");

      expect(detail).not.toBeNull();
      expect(detail?.groupedAttributes[0]?.values[0]?.hexCode).toBe("#1B365D");
      expect(detail?.sizeChart).toEqual({ unit: "inches", rows: [{ size: "M", chest: 40 }] });
      expect(detail?.relatedProducts).toHaveLength(1);
      expect(detail?.approvedReviews).toHaveLength(1);
    });
  });

  describe("adjustInventory", () => {
    it("updates quantityOnHand and records StockMovement inside a transaction", async () => {
      mockPrisma.inventory.findUnique.mockResolvedValue({
        id: "inv_1",
        variantId: "var_1",
        quantityOnHand: 10,
        reservedQuantity: 0,
      });
      mockPrisma.inventory.update.mockResolvedValue({
        id: "inv_1",
        variantId: "var_1",
        quantityOnHand: 25,
        reservedQuantity: 0,
      });
      mockPrisma.stockMovement.create.mockResolvedValue({
        id: "mov_1",
        variantId: "var_1",
        type: "RESTOCK",
        quantityDelta: 15,
        notes: "Supplier delivery",
        createdById: "user_1",
      });

      const result = await adjustInventory({
        variantId: "var_1",
        quantityDelta: 15,
        type: "RESTOCK",
        reason: "Supplier delivery",
        actorId: "user_1",
      });

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.inventory.update).toHaveBeenCalledWith({
        where: { variantId: "var_1" },
        data: { quantityOnHand: 25 },
      });
      expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          variantId: "var_1",
          type: "RESTOCK",
          quantityDelta: 15,
          notes: "Supplier delivery",
          createdById: "user_1",
        }),
      });
      expect(result.inventory.quantityOnHand).toBe(25);
    });

    it("rejects adjustments that would push quantityOnHand below 0", async () => {
      mockPrisma.inventory.findUnique.mockResolvedValue({
        id: "inv_1",
        variantId: "var_1",
        quantityOnHand: 3,
        reservedQuantity: 0,
      });

      await expect(
        adjustInventory({
          variantId: "var_1",
          quantityDelta: -5,
          type: "ADJUSTMENT",
          reason: "Damaged stock",
          actorId: "user_1",
        })
      ).rejects.toThrow(InsufficientStockError);

      expect(mockPrisma.inventory.update).not.toHaveBeenCalled();
      expect(mockPrisma.stockMovement.create).not.toHaveBeenCalled();
    });
  });
});
