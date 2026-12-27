import type { StoreBrandingData } from "./service";
import type { ThemeTokens } from "./tokens";

export const ALLOWED_HEADING_FONTS = [
  "Plus Jakarta Sans",
  "Outfit",
  "Poppins",
  "Montserrat",
  "DM Sans",
  "Inter",
] as const;

export const ALLOWED_BODY_FONTS = [
  "Inter",
  "Plus Jakarta Sans",
  "DM Sans",
  "Lato",
  "Open Sans",
  "Roboto",
] as const;

export const ALLOWED_MONO_FONTS = [
  "Plus Jakarta Sans",
  "DM Sans",
  "Inter",
  "JetBrains Mono",
  "Spline Sans Mono",
] as const;

export const DEFAULT_TYPOGRAPHY = {
  headingFont: "Plus Jakarta Sans",
  bodyFont: "Inter",
  monoFont: "Plus Jakarta Sans",
} as const;

export interface ThemeVersionItem {
  id: string;
  tokens: ThemeTokens;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  publishedAt: string | null;
  createdAt: string;
}

export interface BrandingChangeLogItem {
  id: string;
  section: string;
  action: string;
  diffJson: string;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
}

export interface AdminBrandingWorkspace {
  draftBranding: StoreBrandingData;
  publishedBranding: StoreBrandingData;
  draftTheme: {
    tokens: ThemeTokens;
    headingFont: string;
    bodyFont: string;
    monoFont: string;
  };
  publishedTheme: {
    id: string | null;
    tokens: ThemeTokens;
    headingFont: string;
    bodyFont: string;
    monoFont: string;
    publishedAt: string | null;
  };
  versions: ThemeVersionItem[];
  changeLogs: BrandingChangeLogItem[];
}
