import { PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import { slugify } from "@/modules/catalogue/service";

const createCategorySchema = z.object({
  kind: z.enum(["CATEGORY", "PROFESSION"]).optional().default("CATEGORY"),
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  parentId: z.string().trim().nullable().optional(),
  sortOrder: z.coerce.number().int().optional().default(0),
  status: z.nativeEnum(PublishStatus).optional().default(PublishStatus.PUBLISHED),
});

const patchCategorySchema = z.object({
  id: z.string().trim().min(1),
  kind: z.enum(["CATEGORY", "PROFESSION"]).optional().default("CATEGORY"),
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().optional(),
  status: z.nativeEnum(PublishStatus).optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "catalogue:read");

    const url = new URL(req.url);
    const includeArchived = url.searchParams.get("includeArchived") === "true";

    const [categories, professions] = await Promise.all([
      prisma.category.findMany({
        where: includeArchived ? undefined : { archivedAt: null },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          parent: { select: { id: true, name: true } },
          _count: { select: { products: true } },
        },
      }),
      prisma.profession.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        include: {
          _count: { select: { products: true } },
        },
      }),
    ]);

    return NextResponse.json({ categories, professions });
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

    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const slug = slugify(data.slug ?? data.name);
    if (!slug) {
      return NextResponse.json({ error: "Slug cannot be empty" }, { status: 400 });
    }

    if (data.kind === "PROFESSION") {
      const existing = await prisma.profession.findUnique({ where: { slug }, select: { id: true } });
      if (existing) {
        return NextResponse.json({ error: `Profession slug already exists: ${slug}` }, { status: 409 });
      }
      const profession = await prisma.profession.create({
        data: {
          name: data.name,
          slug,
          description: data.description ?? null,
          imageUrl: data.imageUrl ?? null,
          sortOrder: data.sortOrder,
          status: data.status,
        },
      });
      invalidateCacheTags(["catalogue"]);
      return NextResponse.json({ profession }, { status: 201 });
    }

    const existing = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (existing) {
      return NextResponse.json({ error: `Category slug already exists: ${slug}` }, { status: 409 });
    }

    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug,
        description: data.description ?? null,
        imageUrl: data.imageUrl ?? null,
        parentId: data.parentId || null,
        sortOrder: data.sortOrder,
        status: data.status,
      },
    });
    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ category }, { status: 201 });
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

    const parsed = patchCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category update payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.kind === "PROFESSION") {
      const profession = await prisma.profession.update({
        where: { id: data.id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
        },
      });
      invalidateCacheTags(["catalogue"]);
      return NextResponse.json({ profession });
    }

    const category = await prisma.category.update({
      where: { id: data.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });
    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ category });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "catalogue:write");

    const url = new URL(req.url);
    const id = url.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Category id query parameter is required" }, { status: 400 });
    }

    // Soft-delete/archive to preserve product & price rule history
    const category = await prisma.category.update({
      where: { id },
      data: {
        status: PublishStatus.ARCHIVED,
        archivedAt: new Date(),
      },
    });

    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ category });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
