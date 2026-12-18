import { PublishStatus } from "@prisma/client";
import { cachedQuery } from "@/lib/cache";
import { prisma } from "@/lib/db";

export interface CmsBannerItem {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  placement: string;
  sortOrder: number;
}

export interface CmsHomepageSectionItem {
  id: string;
  key: string;
  title: string;
  subtitle: string | null;
  payloadJson: string;
  payload: Record<string, unknown> | null;
  sortOrder: number;
}

export interface CmsFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
}

export interface CmsTestimonialItem {
  id: string;
  authorName: string;
  authorRole: string | null;
  institution: string | null;
  quote: string;
  rating: number;
  sortOrder: number;
}

export interface HomeCmsData {
  banners: CmsBannerItem[];
  homepageSections: CmsHomepageSectionItem[];
  faqs: CmsFaqItem[];
  testimonials: CmsTestimonialItem[];
}

const EMPTY_HOME_CMS_DATA: HomeCmsData = {
  banners: [],
  homepageSections: [],
  faqs: [],
  testimonials: [],
};

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Fetches published banners, homepage sections, FAQs, and testimonials for the storefront.
 * Falls back gracefully to empty arrays when DATABASE_URL is absent or MySQL is unreachable.
 */
export async function getPublishedHomeCmsData(): Promise<HomeCmsData> {
  if (!process.env.DATABASE_URL) {
    return { ...EMPTY_HOME_CMS_DATA };
  }

  return cachedQuery(
    ["published-home-cms-data"],
    async () => {
      try {
        const [banners, sections, faqs, testimonials] = await Promise.all([
          prisma.banner.findMany({
            where: { status: PublishStatus.PUBLISHED },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
            select: {
              id: true,
              title: true,
              subtitle: true,
              imageUrl: true,
              ctaLabel: true,
              ctaUrl: true,
              placement: true,
              sortOrder: true,
            },
          }),
          prisma.homepageSection.findMany({
            where: { status: PublishStatus.PUBLISHED },
            orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
            select: {
              id: true,
              key: true,
              title: true,
              subtitle: true,
              payloadJson: true,
              sortOrder: true,
            },
          }),
          prisma.faq.findMany({
            where: { status: PublishStatus.PUBLISHED },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              question: true,
              answer: true,
              category: true,
              sortOrder: true,
            },
          }),
          prisma.testimonial.findMany({
            where: { status: PublishStatus.PUBLISHED },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
            select: {
              id: true,
              authorName: true,
              authorRole: true,
              institution: true,
              quote: true,
              rating: true,
              sortOrder: true,
            },
          }),
        ]);

        return {
          banners,
          homepageSections: sections.map((sec) => ({
            ...sec,
            payload: safeParseJsonObject(sec.payloadJson),
          })),
          faqs,
          testimonials,
        };
      } catch {
        return { ...EMPTY_HOME_CMS_DATA };
      }
    },
    { revalidate: 120, tags: ["cms"] }
  );
}
