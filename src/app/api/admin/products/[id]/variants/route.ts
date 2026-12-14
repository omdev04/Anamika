import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const patchVariantSchema = z.object({
  variantId: z.string().trim().min(1),
  price: z.coerce.number().min(0),
  quantityOnHand: z.coerce.number().int().min(0).optional(),
  title: z.string().trim().min(1).max(255).optional(),
});

const createVariantSchema = z.object({
  sku: z.string().trim().min(2).max(100),
  title: z.string().trim().min(1).max(255),
  price: z.coerce.number().min(0),
  quantityOnHand: z.coerce.number().int().min(0).optional().default(0),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");
    const { id: productId } = await context.params;

    const body = patchVariantSchema.parse(await req.json());

    const existing = await prisma.productVariant.findFirst({
      where: { id: body.variantId, productId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Variant not found for this product" }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.update({
        where: { id: body.variantId },
        data: {
          price: body.price,
          ...(body.title ? { title: body.title } : {}),
        },
      });

      if (body.quantityOnHand !== undefined) {
        await tx.inventory.upsert({
          where: { variantId: body.variantId },
          update: { quantityOnHand: body.quantityOnHand },
          create: {
            variantId: body.variantId,
            quantityOnHand: body.quantityOnHand,
            reservedQuantity: 0,
          },
        });
      }

      return variant;
    });

    return NextResponse.json({ variant: updated });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");
    const { id: productId } = await context.params;

    const body = createVariantSchema.parse(await req.json());

    const created = await prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.create({
        data: {
          productId,
          sku: body.sku,
          title: body.title,
          price: body.price,
        },
      });
      await tx.inventory.create({
        data: {
          variantId: variant.id,
          quantityOnHand: body.quantityOnHand,
          reservedQuantity: 0,
        },
      });
      return variant;
    });

    return NextResponse.json({ variant: created }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
