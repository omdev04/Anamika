import { BrandingStatus } from "@prisma/client";
import { cachedQuery } from "@/lib/cache";
import { prisma } from "@/lib/db";
import { resolveFontCssValue } from "@/lib/fonts";
import { DEFAULT_TYPOGRAPHY } from "./constants";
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
  supportEmail: "anamika.cloth@gmail.com",
  supportPhone: "+91 98765 43210",
  whatsappNumber: "919876543210",
  address: "Medical Apparel District, India",
  gstin: null,
};

export interface PublishedThemeAndBranding {
  branding: StoreBrandingData;
  tokens: ThemeTokens;
  typography: {
    headingFont: string;
    bodyFont: string;
    monoFont: string;
  };
  cssVars: Record<string, string>;
}

function buildTypographyCssVars(typography: {
  headingFont: string;
  bodyFont: string;
  monoFont: string;
}): Record<string, string> {
  return {
    "--font-heading": resolveFontCssValue(typography.headingFont, DEFAULT_TYPOGRAPHY.headingFont),
    "--font-sans": resolveFontCssValue(typography.bodyFont, DEFAULT_TYPOGRAPHY.bodyFont),
    "--font-mono": resolveFontCssValue(typography.monoFont, DEFAULT_TYPOGRAPHY.monoFont),
  };
}

/**
 * Safely loads published StoreBranding and StoreThemeSettings from MySQL,
 * falling back to DEFAULT_BRANDING and DEFAULT_THEME_TOKENS when no DB
 * connection or published record exists.
 */
export async function getPublishedThemeAndBranding(): Promise<PublishedThemeAndBranding> {
  if (!process.env.DATABASE_URL) {
    return {
      branding: DEFAULT_BRANDING,
      tokens: DEFAULT_THEME_TOKENS,
      typography: { ...DEFAULT_TYPOGRAPHY },
      cssVars: {
        ...themeTokensToCssVars(DEFAULT_THEME_TOKENS),
        ...buildTypographyCssVars(DEFAULT_TYPOGRAPHY),
      },
    };
  }

  return cachedQuery(
    ["published-theme-and-branding"],
    async () => {
      let branding = DEFAULT_BRANDING;
      let tokens = DEFAULT_THEME_TOKENS;
      let typography: { headingFont: string; bodyFont: string; monoFont: string } = {
        ...DEFAULT_TYPOGRAPHY,
      };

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
        if (themeRow) {
          typography = {
            headingFont: themeRow.headingFont || DEFAULT_TYPOGRAPHY.headingFont,
            bodyFont: themeRow.bodyFont || DEFAULT_TYPOGRAPHY.bodyFont,
            monoFont: themeRow.monoFont || DEFAULT_TYPOGRAPHY.monoFont,
          };
        }
      } catch {
        // Graceful fallback when MySQL is unavailable during build or preview
      }

      return {
        branding,
        tokens,
        typography,
        cssVars: {
          ...themeTokensToCssVars(tokens),
          ...buildTypographyCssVars(typography),
        },
      };
    },
    { revalidate: 120, tags: ["branding"] }
  );
}
