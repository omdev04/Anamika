import { NextResponse } from "next/server";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const singleImageSchema = z.object({
  url: z.string().trim().min(1).max(500),
  altText: z.string().trim().max(255).nullable().optional(),
  isPrimary: z.boolean().optional().default(false),
});

const batchImagesSchema = z.object({
  images: z.array(singleImageSchema).min(1).max(20),
});

const patchImageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_primary"),
    imageId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("reorder"),
    orderedIds: z.array(z.string().trim().min(1)).min(1),
  }),
]);

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");
    const { id: productId } = await context.params;

    const rawBody = (await req.json()) as unknown;

    // Support both batch { images: [...] } and single { url, altText, isPrimary }
    if (rawBody && typeof rawBody === "object" && "images" in rawBody) {
      const parsed = batchImagesSchema.parse(rawBody);
      const createdImages = await prisma.$transaction(async (tx) => {
        const existingCount = await tx.productImage.count({ where: { productId } });
        const hasPrimaryInBatch = parsed.images.some((i) => i.isPrimary);
        if (hasPrimaryInBatch) {
          await tx.productImage.updateMany({
            where: { productId },
            data: { isPrimary: false },
          });
        }
        const results = [];
        for (let idx = 0; idx < parsed.images.length; idx++) {
          const item = parsed.images[idx];
          const isPrimary = hasPrimaryInBatch
            ? Boolean(item.isPrimary)
            : existingCount === 0 && idx === 0;
          const img = await tx.productImage.create({
            data: {
              productId,
              url: item.url,
              altText: item.altText ?? null,
              isPrimary,
              sortOrder: existingCount + idx + 1,
            },
          });
          results.push(img);
        }
        return results;
      });

      invalidateCacheTags(["catalogue"]);
      return NextResponse.json(
        { images: createdImages, image: createdImages[0] ?? null },
        { status: 201 }
      );
    }

    const body = singleImageSchema.parse(rawBody);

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

    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ image, images: [image] }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");
    const { id: productId } = await context.params;

    const payload = patchImageSchema.parse(await req.json());

    if (payload.action === "set_primary") {
      await prisma.$transaction([
        prisma.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        }),
        prisma.productImage.updateMany({
          where: { id: payload.imageId, productId },
          data: { isPrimary: true },
        }),
      ]);
    } else {
      await prisma.$transaction(
        payload.orderedIds.map((imgId, idx) =>
          prisma.productImage.updateMany({
            where: { id: imgId, productId },
            data: { sortOrder: idx + 1 },
          })
        )
      );
    }

    const images = await prisma.productImage.findMany({
      where: { productId },
      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    });

    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ images });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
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

    await prisma.$transaction(async (tx) => {
      const target = await tx.productImage.findFirst({
        where: { id: imageId, productId },
        select: { id: true, isPrimary: true },
      });
      await tx.productImage.deleteMany({
        where: { id: imageId, productId },
      });
      if (target?.isPrimary) {
        const nextFirst = await tx.productImage.findFirst({
          where: { productId },
          orderBy: { sortOrder: "asc" },
          select: { id: true },
        });
        if (nextFirst) {
          await tx.productImage.update({
            where: { id: nextFirst.id },
            data: { isPrimary: true },
          });
        }
      }
    });

    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
