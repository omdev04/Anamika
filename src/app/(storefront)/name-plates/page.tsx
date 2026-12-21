import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublishStatus } from "@prisma/client";
import { NamePlateConfigurator } from "@/components/storefront/NamePlateConfigurator";
import type { GalleryImageItem } from "@/components/storefront/ProductImageGallery";
import { cachedQuery } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { getNamePlateConfig } from "@/modules/catalogue/nameplate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom Medical Name Plates",
  description:
    "Order custom medical name plates in Brass Coated or Acrylic finishes with Safety Pin, Magnetic fitting, and optional Glass Shield.",
  alternates: { canonical: "/name-plates" },
};

async function safeGetNamePlateImages(): Promise<GalleryImageItem[]> {
  const fallback: GalleryImageItem[] = [
    {
      id: "nameplate-default",
      url: "/images/prod-nameplate.jpg",
      alt: "Custom Engraved Medical Name Plate",
    },
  ];

  if (!process.env.DATABASE_URL) {
    return fallback;
  }

  return cachedQuery(
    ["nameplate-gallery-images"],
    async () => {
      try {
        const product = await prisma.product.findFirst({
          where: {
            status: PublishStatus.PUBLISHED,
            archivedAt: null,
            OR: [
              { slug: "custom-engraved-name-plate" },
              {
                categories: {
                  some: {
                    category: { slug: "name-plates" },
                  },
                },
              },
            ],
          },
          orderBy: { createdAt: "asc" },
          select: {
            name: true,
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              select: { id: true, url: true, altText: true },
            },
          },
        });

        if (product && product.images.length > 0) {
          return product.images.map((img) => ({
            id: img.id,
            url: img.url,
            alt: img.altText || product.name,
          }));
        }
      } catch {
        // Fall back to default studio photo
      }
      return fallback;
    },
    { revalidate: 120, tags: ["catalogue"] }
  );
}

export default async function NamePlatesPage() {
  const [config, { branding }, galleryImages] = await Promise.all([
    getNamePlateConfig(),
    getPublishedThemeAndBranding(),
    safeGetNamePlateImages(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-baseline justify-between gap-4 border-b border-brand-border pb-4">
        <h1 className="font-heading text-xl font-bold text-brand-primary sm:text-2xl">
          Custom Name Plates
        </h1>
        <Link
          href="/bulk-orders"
          className="inline-flex shrink-0 items-center gap-1 font-heading text-xs font-semibold text-brand-secondary hover:text-brand-primary sm:text-sm"
        >
          <span>Bulk Quote</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-5 sm:mt-6">
        <NamePlateConfigurator
          config={config}
          whatsappNumber={branding.whatsappNumber}
          galleryImages={galleryImages}
        />
      </div>
    </div>
  );
}
