import { PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { hasPermission, requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import { slugify } from "@/modules/catalogue/service";

const bannerSchema = z.object({
  entity: z.literal("BANNER"),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().min(1).max(500),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaUrl: z.string().trim().max(500).nullable().optional(),
  placement: z.string().trim().max(60).optional().default("HERO"),
  sortOrder: z.coerce.number().int().optional().default(0),
  status: z.nativeEnum(PublishStatus).optional().default(PublishStatus.PUBLISHED),
});

const faqSchema = z.object({
  entity: z.literal("FAQ"),
  question: z.string().trim().min(3).max(500),
  answer: z.string().trim().min(3).max(5000),
  category: z.string().trim().max(80).optional().default("GENERAL"),
  sortOrder: z.coerce.number().int().optional().default(0),
  status: z.nativeEnum(PublishStatus).optional().default(PublishStatus.PUBLISHED),
});

const pageSchema = z.object({
  entity: z.literal("PAGE"),
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(200).optional(),
  contentMarkdown: z.string().min(1),
  status: z.nativeEnum(PublishStatus).optional().default(PublishStatus.PUBLISHED),
});

const testimonialSchema = z.object({
  entity: z.literal("TESTIMONIAL"),
  authorName: z.string().trim().min(1).max(120),
  authorRole: z.string().trim().max(120).nullable().optional(),
  institution: z.string().trim().max(200).nullable().optional(),
  quote: z.string().trim().min(3).max(2000),
  rating: z.coerce.number().int().min(1).max(5).optional().default(5),
  sortOrder: z.coerce.number().int().optional().default(0),
  status: z.nativeEnum(PublishStatus).optional().default(PublishStatus.PUBLISHED),
});

const cmsCreateSchema = z.discriminatedUnion("entity", [
  bannerSchema,
  faqSchema,
  pageSchema,
  testimonialSchema,
]);

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (!hasPermission(user, "cms:write")) {
      requirePermission(user, "branding:read");
    }

    const [banners, faqs, pages, testimonials, homepageSections] = await Promise.all([
      prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
      prisma.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
      prisma.page.findMany({ orderBy: { updatedAt: "desc" } }),
      prisma.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
      prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);

    return NextResponse.json({ banners, faqs, pages, testimonials, homepageSections });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "cms:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = cmsCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid CMS payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.entity === "BANNER") {
      const banner = await prisma.banner.create({
        data: {
          title: data.title,
          subtitle: data.subtitle ?? null,
          imageUrl: data.imageUrl,
          ctaLabel: data.ctaLabel ?? null,
          ctaUrl: data.ctaUrl ?? null,
          placement: data.placement,
          sortOrder: data.sortOrder,
          status: data.status,
        },
      });
      invalidateCacheTags(["cms"]);
      return NextResponse.json({ item: banner }, { status: 201 });
    }

    if (data.entity === "FAQ") {
      const faq = await prisma.faq.create({
        data: {
          question: data.question,
          answer: data.answer,
          category: data.category,
          sortOrder: data.sortOrder,
          status: data.status,
        },
      });
      invalidateCacheTags(["cms"]);
      return NextResponse.json({ item: faq }, { status: 201 });
    }

    if (data.entity === "PAGE") {
      const slug = slugify(data.slug ?? data.title);
      if (!slug) {
        return NextResponse.json({ error: "Page slug cannot be empty" }, { status: 400 });
      }
      const page = await prisma.page.upsert({
        where: { slug },
        create: {
          title: data.title,
          slug,
          contentMarkdown: data.contentMarkdown,
          status: data.status,
        },
        update: {
          title: data.title,
          contentMarkdown: data.contentMarkdown,
          status: data.status,
        },
      });
      invalidateCacheTags(["cms"]);
      return NextResponse.json({ item: page }, { status: 201 });
    }

    const testimonial = await prisma.testimonial.create({
      data: {
        authorName: data.authorName,
        authorRole: data.authorRole ?? null,
        institution: data.institution ?? null,
        quote: data.quote,
        rating: data.rating,
        sortOrder: data.sortOrder,
        status: data.status,
      },
    });
    invalidateCacheTags(["cms"]);
    return NextResponse.json({ item: testimonial }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

const bannerUpdateSchema = bannerSchema.extend({
  id: z.string().trim().min(1),
});

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "cms:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = bannerUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid banner update payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const banner = await prisma.banner.update({
      where: { id: data.id },
      data: {
        title: data.title,
        subtitle: data.subtitle ?? null,
        imageUrl: data.imageUrl,
        ctaLabel: data.ctaLabel ?? null,
        ctaUrl: data.ctaUrl ?? null,
        placement: data.placement,
        sortOrder: data.sortOrder,
        status: data.status,
      },
    });

    invalidateCacheTags(["cms"]);
    return NextResponse.json({ item: banner });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "cms:write");

    const url = new URL(req.url);
    const entity = url.searchParams.get("entity")?.toUpperCase();
    const id = url.searchParams.get("id")?.trim();

    if (!id || !entity) {
      return NextResponse.json({ error: "entity and id query params are required" }, { status: 400 });
    }

    if (entity === "BANNER") {
      await prisma.banner.delete({ where: { id } });
    } else if (entity === "FAQ") {
      await prisma.faq.delete({ where: { id } });
    } else if (entity === "TESTIMONIAL") {
      await prisma.testimonial.delete({ where: { id } });
    } else {
      return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
    }

    invalidateCacheTags(["cms"]);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
