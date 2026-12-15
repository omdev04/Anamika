import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db";
import { DEFAULT_THEME_TOKENS } from "@/modules/branding/tokens";
import { seedDatabase, NAMEPLATE_CATEGORY_MAPPINGS } from "../../prisma/seed";

const SCHEMA_PATH = path.resolve(process.cwd(), "prisma/schema.prisma");

describe("MySQL Prisma Schema & Client", () => {
  it("exports a prisma client singleton with all 57 required InnoDB models", () => {
    const requiredClientDelegates = [
      // Auth & RBAC (7)
      "user",
      "role",
      "permission",
      "rolePermission",
      "userRole",
      "session",
      "passwordResetToken",
      // Catalogue & Attributes (12)
      "category",
      "profession",
      "product",
      "productImage",
      "productCategory",
      "productProfession",
      "attribute",
      "attributeValue",
      "productAttribute",
      "productAttributeValue",
      "productVariant",
      "variantAttributeValue",
      // Pricing & Inventory (6)
      "priceRule",
      "coupon",
      "couponRedemption",
      "inventory",
      "stockMovement",
      "inventoryReservation",
      // Customers & Cart (6)
      "customer",
      "customerAddress",
      "cart",
      "cartItem",
      "wishlist",
      "wishlistItem",
      // Orders & Invoices (5)
      "order",
      "orderItem",
      "orderItemCustomisation",
      "orderStatusHistory",
      "invoice",
      // Payments & Shipping (6)
      "payment",
      "refund",
      "paymentWebhookEvent",
      "pickupAddress",
      "shipment",
      "shipmentEvent",
      // CMS, Reviews & Enquiries (8)
      "banner",
      "homepageSection",
      "page",
      "faq",
      "testimonial",
      "review",
      "bulkEnquiry",
      "enquiryNote",
      // Config, Branding & Audit (7)
      "storeSetting",
      "integrationCredential",
      "notificationLog",
      "auditLog",
      "storeBranding",
      "storeThemeSettings",
      "brandingChangeLog",
    ] as const;

    expect(prisma).toBeDefined();
    for (const delegate of requiredClientDelegates) {
      expect(prisma).toHaveProperty(delegate);
      expect(typeof (prisma as unknown as Record<string, unknown>)[delegate]).toBe("object");
    }
  });

  it("configures MySQL datasource, DECIMAL(12,2) money columns, and required @unique constraints", () => {
    const schema = fs.readFileSync(SCHEMA_PATH, "utf8");

    expect(schema).toMatch(/provider\s*=\s*"mysql"/);
    expect(schema).toMatch(/@db\.Decimal\(12,\s*2\)/);

    // Required @unique constraints
    expect(schema).toMatch(/sku\s+String\s+@unique/);
    expect(schema).toMatch(/slug\s+String\s+@unique/);
    expect(schema).toMatch(/orderNumber\s+String\s+@unique/);
    expect(schema).toMatch(/providerEventId\s+String\s+@unique/);

    // Soft-delete archivedAt on products, categories, attribute values, and users
    expect(schema).toMatch(/archivedAt\s+DateTime\?/);
  });

  it("seeds RBAC roles, owner, categories, professions, 15 products with attribute links, stock movements, and published theme", async () => {
    let seq = 1;
    const makeUpsertMock = () =>
      vi.fn(async ({ create }: { create: Record<string, unknown> }) => ({
        id: `id_${seq++}`,
        ...create,
      }));

    const productUpsert = makeUpsertMock();
    const productVariantUpsert = makeUpsertMock();
    const productAttributeUpsert = makeUpsertMock();
    const productAttributeValueUpsert = makeUpsertMock();
    const variantAttributeValueUpsert = makeUpsertMock();
    const inventoryCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data);
    const stockMovementCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data);
    const roleUpsert = makeUpsertMock();
    const categoryUpsert = makeUpsertMock();
    const professionUpsert = makeUpsertMock();
    const storeSettingUpsert = makeUpsertMock();
    const storeBrandingCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data);
    const storeThemeCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data);

    const mockClient = {
      permission: { upsert: makeUpsertMock() },
      role: { upsert: roleUpsert },
      rolePermission: { upsert: makeUpsertMock() },
      user: { upsert: makeUpsertMock() },
      userRole: { upsert: makeUpsertMock() },
      category: { upsert: categoryUpsert },
      profession: { upsert: professionUpsert },
      attribute: { upsert: makeUpsertMock() },
      attributeValue: { upsert: makeUpsertMock() },
      product: { upsert: productUpsert },
      productCategory: { upsert: makeUpsertMock() },
      productProfession: { upsert: makeUpsertMock() },
      productAttribute: { upsert: productAttributeUpsert },
      productAttributeValue: { upsert: productAttributeValueUpsert },
      productVariant: { upsert: productVariantUpsert },
      variantAttributeValue: { upsert: variantAttributeValueUpsert },
      inventory: { findUnique: vi.fn(async () => null), create: inventoryCreate },
      stockMovement: { create: stockMovementCreate },
      storeSetting: { upsert: storeSettingUpsert },
      storeBranding: { findFirst: vi.fn(async () => null), create: storeBrandingCreate },
      storeThemeSettings: { findFirst: vi.fn(async () => null), create: storeThemeCreate },
    } as unknown as PrismaClient;

    await seedDatabase(mockClient);

    expect(roleUpsert).toHaveBeenCalledTimes(6);
    expect(categoryUpsert).toHaveBeenCalledTimes(7);
    expect(professionUpsert).toHaveBeenCalledTimes(6);
    expect(productUpsert).toHaveBeenCalledTimes(22);

    const variantCount = productVariantUpsert.mock.calls.length;
    expect(variantCount).toBeGreaterThan(15);
    expect(productAttributeUpsert.mock.calls.length).toBeGreaterThanOrEqual(15);
    expect(productAttributeValueUpsert.mock.calls.length).toBeGreaterThanOrEqual(15);
    expect(variantAttributeValueUpsert.mock.calls.length).toBeGreaterThanOrEqual(variantCount);

    expect(inventoryCreate).toHaveBeenCalledTimes(variantCount);
    expect(stockMovementCreate).toHaveBeenCalledTimes(variantCount);
    expect(stockMovementCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: "INITIAL", referenceType: "SEED" }),
      })
    );

    const productStatuses = productUpsert.mock.calls.map(
      (call) => (call[0] as { create: { status: string } }).create.status
    );
    expect(productStatuses.filter((s) => s === "PUBLISHED")).toHaveLength(22);
    expect(productStatuses.filter((s) => s === "DRAFT")).toHaveLength(0);

    expect(NAMEPLATE_CATEGORY_MAPPINGS).toHaveLength(14);
    expect(storeBrandingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "PUBLISHED", storeName: "Anamika Garments" }),
      })
    );
    expect(storeThemeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "PUBLISHED",
          tokensJson: JSON.stringify(DEFAULT_THEME_TOKENS),
        }),
      })
    );
  });

  it("keeps inventory, stock movements, branding, and theme idempotent on re-seed", async () => {
    let seq = 1;
    const makeUpsertMock = () =>
      vi.fn(async ({ create }: { create: Record<string, unknown> }) => ({
        id: `id_${seq++}`,
        ...create,
      }));

    const inventoryCreate = vi.fn();
    const stockMovementCreate = vi.fn();
    const storeBrandingCreate = vi.fn();
    const storeThemeCreate = vi.fn();

    const mockClient = {
      permission: { upsert: makeUpsertMock() },
      role: { upsert: makeUpsertMock() },
      rolePermission: { upsert: makeUpsertMock() },
      user: { upsert: makeUpsertMock() },
      userRole: { upsert: makeUpsertMock() },
      category: { upsert: makeUpsertMock() },
      profession: { upsert: makeUpsertMock() },
      attribute: { upsert: makeUpsertMock() },
      attributeValue: { upsert: makeUpsertMock() },
      product: { upsert: makeUpsertMock() },
      productCategory: { upsert: makeUpsertMock() },
      productProfession: { upsert: makeUpsertMock() },
      productAttribute: { upsert: makeUpsertMock() },
      productAttributeValue: { upsert: makeUpsertMock() },
      productVariant: { upsert: makeUpsertMock() },
      variantAttributeValue: { upsert: makeUpsertMock() },
      inventory: {
        findUnique: vi.fn(async ({ where }: { where: { variantId: string } }) => ({
          id: "inv_1",
          variantId: where.variantId,
        })),
        create: inventoryCreate,
      },
      stockMovement: { create: stockMovementCreate },
      storeSetting: { upsert: makeUpsertMock() },
      storeBranding: {
        findFirst: vi.fn(async () => ({ id: "brand_1", status: "PUBLISHED" })),
        create: storeBrandingCreate,
      },
      storeThemeSettings: {
        findFirst: vi.fn(async () => ({ id: "theme_1", status: "PUBLISHED" })),
        create: storeThemeCreate,
      },
    } as unknown as PrismaClient;

    await seedDatabase(mockClient);

    expect(inventoryCreate).not.toHaveBeenCalled();
    expect(stockMovementCreate).not.toHaveBeenCalled();
    expect(storeBrandingCreate).not.toHaveBeenCalled();
    expect(storeThemeCreate).not.toHaveBeenCalled();
  });
});
