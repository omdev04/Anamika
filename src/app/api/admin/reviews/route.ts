import { PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { hasPermission, requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const updateReviewSchema = z.object({
  id: z.string().trim().min(1),
  status: z.nativeEnum(PublishStatus),
  isVerified: z.boolean().optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (!hasPermission(user, "cms:write")) {
      requirePermission(user, "catalogue:read");
    }

    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        product: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json({
      reviews: reviews.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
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

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (!hasPermission(user, "catalogue:write")) {
      requirePermission(user, "cms:write");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = updateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review moderation payload" },
        { status: 400 }
      );
    }

    const review = await prisma.review.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        ...(parsed.data.isVerified !== undefined ? { isVerified: parsed.data.isVerified } : {}),
      },
    });

    return NextResponse.json({ review });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
