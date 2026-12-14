import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { PublishStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://anamikagarments.com"
  ).replace(/\/+$/, "");

  const staticRoutes = [
    "",
    "/shop",
    "/name-plates",
    "/bulk-orders",
    "/size-chart",
    "/about",
    "/contact",
    "/faq",
    "/track-order",
    "/policies/privacy-policy",
    "/policies/terms-and-conditions",
    "/policies/shipping-policy",
    "/policies/refund-and-cancellation",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  if (!process.env.DATABASE_URL) {
    return staticRoutes;
  }

  try {
    const [products, categories, professions] = await Promise.all([
      prisma.product.findMany({
        where: { status: PublishStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
      }),
      prisma.category.findMany({
        where: { status: PublishStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
      }),
      prisma.profession.findMany({
        where: { status: PublishStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    return [
      ...staticRoutes,
      ...categories.map((c) => ({
        url: `${baseUrl}/category/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...professions.map((p) => ({
        url: `${baseUrl}/profession/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...products.map((p) => ({
        url: `${baseUrl}/product/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
