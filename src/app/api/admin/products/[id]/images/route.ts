import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const addImageSchema = z.object({
  url: z.string().trim().min(1).max(500),
  altText: z.string().trim().max(255).nullable().optional(),
  isPrimary: z.boolean().optional().default(false),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");
    const { id: productId } = await context.params;

    const body = addImageSchema.parse(await req.json());

    const image = await prisma.$transaction(async (tx) => {
      if (body.isPrimary) {
        await tx.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        });
      }
      const count = await tx.productImage.count({ where: { productId } });
      return tx.productImage.create({
        data: {
          productId,
          url: body.url,
          altText: body.altText ?? null,
          isPrimary: body.isPrimary || count === 0,
          sortOrder: count + 1,
        },
      });
    });

    return NextResponse.json({ image }, { status: 201 });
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

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");
    const { id: productId } = await context.params;

    const url = new URL(req.url);
    const imageId = url.searchParams.get("imageId")?.trim();
    if (!imageId) {
      return NextResponse.json({ error: "imageId query param is required" }, { status: 400 });
    }

    await prisma.productImage.deleteMany({
      where: { id: imageId, productId },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
