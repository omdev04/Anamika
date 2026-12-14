import { BrandingStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  DEFAULT_THEME_TOKENS,
  themeTokensSchema,
  themeTokensToCssVars,
  type ThemeTokens,
} from "./tokens";

export interface StoreBrandingData {
  storeName: string;
  tagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  address: string;
  gstin: string | null;
}

export const DEFAULT_BRANDING: StoreBrandingData = {
  storeName: "Anamika Garments",
  tagline: "Style | Comfort | Confidence",
  logoUrl: "/images/logo-light.png",
  faviconUrl: "/favicon.png",
  supportEmail: "support@anamikagarments.in",
  supportPhone: "+91 98765 43210",
  whatsappNumber: "919876543210",
  address: "Medical Apparel District, India",
  gstin: null,
};

export interface PublishedThemeAndBranding {
  branding: StoreBrandingData;
  tokens: ThemeTokens;
  cssVars: Record<string, string>;
}

/**
 * Safely loads published StoreBranding and StoreThemeSettings from MySQL,
 * falling back to DEFAULT_BRANDING and DEFAULT_THEME_TOKENS when no DB
 * connection or published record exists.
 */
export async function getPublishedThemeAndBranding(): Promise<PublishedThemeAndBranding> {
  let branding = DEFAULT_BRANDING;
  let tokens = DEFAULT_THEME_TOKENS;

  if (!process.env.DATABASE_URL) {
    return {
      branding,
      tokens,
      cssVars: themeTokensToCssVars(tokens),
    };
  }

  try {
    const [brandingRow, themeRow] = await Promise.all([
      prisma.storeBranding.findFirst({
        where: { status: BrandingStatus.PUBLISHED },
        orderBy: { publishedAt: "desc" },
      }),
      prisma.storeThemeSettings.findFirst({
        where: { status: BrandingStatus.PUBLISHED },
        orderBy: { publishedAt: "desc" },
      }),
    ]);

    if (brandingRow) {
      branding = {
        storeName: brandingRow.storeName || DEFAULT_BRANDING.storeName,
        tagline: brandingRow.tagline || DEFAULT_BRANDING.tagline,
        logoUrl: brandingRow.logoUrl ?? null,
        faviconUrl: brandingRow.faviconUrl ?? null,
        supportEmail: brandingRow.supportEmail || DEFAULT_BRANDING.supportEmail,
        supportPhone: brandingRow.supportPhone || DEFAULT_BRANDING.supportPhone,
        whatsappNumber: brandingRow.whatsappNumber || DEFAULT_BRANDING.whatsappNumber,
        address: brandingRow.address || DEFAULT_BRANDING.address,
        gstin: brandingRow.gstin ?? null,
      };
    }

    if (themeRow?.tokensJson) {
      const parsedJson = JSON.parse(themeRow.tokensJson) as unknown;
      const parsedTokens = themeTokensSchema.safeParse(parsedJson);
      if (parsedTokens.success) {
        tokens = parsedTokens.data;
      }
    }
  } catch {
    // Graceful fallback when MySQL is unavailable during build or preview
  }

  return {
    branding,
    tokens,
    cssVars: themeTokensToCssVars(tokens),
  };
}
