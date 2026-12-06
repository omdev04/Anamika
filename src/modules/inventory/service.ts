import { Prisma, StockMovementType } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface AdjustInventoryInput {
  variantId: string;
  quantityDelta: number;
  type: StockMovementType;
  reason?: string;
  actorId?: string;
  referenceType?: string;
  referenceId?: string;
}

export class InventoryValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "InventoryValidationError";
  }
}

export class InventoryNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Variant inventory record not found") {
    super(message);
    this.name = "InventoryNotFoundError";
  }
}

export class InsufficientStockError extends Error {
  readonly statusCode = 409;

  constructor(message = "Insufficient stock for adjustment") {
    super(message);
    this.name = "InsufficientStockError";
  }
}

/**
 * Transactionally updates Inventory.quantityOnHand and logs a StockMovement row.
 * Rejects any adjustment that would push quantityOnHand below 0.
 */
export async function adjustInventory(input: AdjustInventoryInput) {
  if (!input.variantId?.trim()) {
    throw new InventoryValidationError("variantId is required");
  }

  if (!Number.isInteger(input.quantityDelta)) {
    throw new InventoryValidationError("quantityDelta must be an integer");
  }

  if (input.quantityDelta === 0 && input.type !== StockMovementType.INITIAL) {
    throw new InventoryValidationError("quantityDelta cannot be 0");
  }

  return prisma.$transaction(async (tx) => {
    const updateResult = await tx.inventory.updateMany({
      where: {
        variantId: input.variantId,
        ...(input.quantityDelta < 0
          ? { quantityOnHand: { gte: -input.quantityDelta } }
          : {}),
      },
      data: {
        quantityOnHand: { increment: input.quantityDelta },
      },
    });

    let updatedInventory;

    if (updateResult.count === 1) {
      updatedInventory = await tx.inventory.findUniqueOrThrow({
        where: { variantId: input.variantId },
      });
    } else {
      const existing = await tx.inventory.findUnique({
        where: { variantId: input.variantId },
      });

      if (existing) {
        throw new InsufficientStockError(
          `Insufficient stock: current quantityOnHand is ${existing.quantityOnHand}, cannot apply delta ${input.quantityDelta}`
        );
      }

      const variant = await tx.productVariant.findUnique({
        where: { id: input.variantId },
        select: { id: true, archivedAt: true },
      });

      if (!variant || variant.archivedAt !== null) {
        throw new InventoryNotFoundError("Product variant not found or archived");
      }

      if (input.quantityDelta < 0) {
        throw new InsufficientStockError("Insufficient stock: quantityOnHand cannot go below 0");
      }

      updatedInventory = await tx.inventory.create({
        data: {
          variantId: input.variantId,
          quantityOnHand: input.quantityDelta,
          reservedQuantity: 0,
        },
      });
    }

    const movement = await tx.stockMovement.create({
      data: {
        variantId: input.variantId,
        type: input.type,
        quantityDelta: input.quantityDelta,
        notes: input.reason?.trim() || null,
        referenceType: input.referenceType ?? null,
        referenceId: input.referenceId ?? null,
        createdById: input.actorId ?? null,
      },
    });

    return {
      inventory: updatedInventory,
      movement,
    };
  });
}

export async function listInventory(filters?: {
  search?: string;
  lowStockOnly?: boolean;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, Math.floor(filters?.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters?.pageSize ?? 25)));
  const skip = (page - 1) * pageSize;

  const search = filters?.search?.trim();
  const where: Prisma.InventoryWhereInput = {
    ...(filters?.lowStockOnly
      ? { quantityOnHand: { lte: prisma.inventory.fields.lowStockThreshold } }
      : {}),
    variant: {
      archivedAt: null,
      ...(search
        ? {
            OR: [
              { sku: { contains: search } },
              { title: { contains: search } },
              { product: { name: { contains: search } } },
            ],
          }
        : {}),
    },
  };

  const [items, total] = await Promise.all([
    prisma.inventory.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { updatedAt: "desc" },
      include: {
        variant: {
          select: {
            id: true,
            sku: true,
            title: true,
            price: true,
            isActive: true,
            product: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
      },
    }),
    prisma.inventory.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
