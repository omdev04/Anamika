import { DiscountType, PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const createCouponSchema = z.object({
  kind: z.literal("COUPON"),
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .transform((v) => v.toUpperCase()),
  description: z.string().trim().max(255).nullable().optional(),
  discountType: z.nativeEnum(DiscountType),
  discountValue: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).nullable().optional(),
  maxDiscount: z.coerce.number().min(0).nullable().optional(),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  perUserLimit: z.coerce.number().int().positive().optional().default(1),
  status: z.nativeEnum(PublishStatus).optional().default(PublishStatus.PUBLISHED),
});

const createPriceRuleSchema = z.object({
  kind: z.literal("PRICE_RULE"),
  name: z.string().trim().min(1).max(160),
  productId: z.string().trim().nullable().optional(),
  categoryId: z.string().trim().nullable().optional(),
  minQuantity: z.coerce.number().int().min(1).default(1),
  discountType: z.nativeEnum(DiscountType),
  discountValue: z.coerce.number().positive(),
  isActive: z.boolean().optional().default(true),
});

const pricingCreateSchema = z.discriminatedUnion("kind", [
  createCouponSchema,
  createPriceRuleSchema,
]);

const pricingToggleSchema = z.object({
  kind: z.enum(["COUPON", "PRICE_RULE"]),
  id: z.string().trim().min(1),
  status: z.nativeEnum(PublishStatus).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "catalogue:read");

    const [coupons, priceRules] = await Promise.all([
      prisma.coupon.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.priceRule.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          product: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      coupons: coupons.map((c) => ({
        ...c,
        discountValue: Number(c.discountValue),
        minOrderAmount: c.minOrderAmount ? Number(c.minOrderAmount) : null,
        maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
      })),
      priceRules: priceRules.map((r) => ({
        ...r,
        discountValue: Number(r.discountValue),
      })),
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "catalogue:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = pricingCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid pricing payload" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.kind === "COUPON") {
      const existing = await prisma.coupon.findUnique({
        where: { code: input.code },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json({ error: `Coupon code already exists: ${input.code}` }, { status: 409 });
      }
      const coupon = await prisma.coupon.create({
        data: {
          code: input.code,
          description: input.description ?? null,
          discountType: input.discountType,
          discountValue: input.discountValue,
          minOrderAmount: input.minOrderAmount ?? null,
          maxDiscount: input.maxDiscount ?? null,
          usageLimit: input.usageLimit ?? null,
          perUserLimit: input.perUserLimit,
          status: input.status,
        },
      });
      return NextResponse.json({ coupon }, { status: 201 });
    }

    const priceRule = await prisma.priceRule.create({
      data: {
        name: input.name,
        productId: input.productId || null,
        categoryId: input.categoryId || null,
        minQuantity: input.minQuantity,
        discountType: input.discountType,
        discountValue: input.discountValue,
        isActive: input.isActive,
      },
    });
    return NextResponse.json({ priceRule }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "catalogue:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = pricingToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid pricing update payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.kind === "COUPON") {
      const coupon = await prisma.coupon.update({
        where: { id: data.id },
        data: { ...(data.status ? { status: data.status } : {}) },
      });
      return NextResponse.json({ coupon });
    }

    const priceRule = await prisma.priceRule.update({
      where: { id: data.id },
      data: { ...(data.isActive !== undefined ? { isActive: data.isActive } : {}) },
    });
    return NextResponse.json({ priceRule });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
