import { PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, getSessionUser } from "@/modules/auth/session";

const createReviewSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
  authorName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(5, "Review comment must be at least 5 characters").max(1500),
});

export async function GET(req: Request): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId")?.trim();
  if (!productId) {
    return NextResponse.json({ error: "productId query parameter is required" }, { status: 400 });
  }

  const reviews = await prisma.review.findMany({
    where: { productId, status: PublishStatus.PUBLISHED },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      authorName: true,
      rating: true,
      title: true,
      comment: true,
      isVerified: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    reviews: reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  });
}

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`review-submit:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many review submissions. Please try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review input" },
      { status: 400 }
    );
  }

  const product = await prisma.product.findFirst({
    where: { id: parsed.data.productId, archivedAt: null },
    select: { id: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const sessionUser = await getSessionUser(req).catch(() => null);
  const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : null;

  const review = await prisma.review.create({
    data: {
      productId: product.id,
      customerId,
      authorName: parsed.data.authorName,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      comment: parsed.data.comment,
      isVerified: Boolean(customerId),
      status: PublishStatus.DRAFT,
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    {
      review: { ...review, createdAt: review.createdAt.toISOString() },
      message: "Thank you! Your review has been submitted for moderation.",
    },
    { status: 201 }
  );
}
