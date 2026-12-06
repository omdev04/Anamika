import type { StoreBrandingData } from "./service";
import type { ThemeTokens } from "./tokens";

export const ALLOWED_HEADING_FONTS = [
  "Poppins",
  "Plus Jakarta Sans",
  "Inter",
  "DM Sans",
] as const;

export const ALLOWED_BODY_FONTS = [
  "Lato",
  "Inter",
  "Open Sans",
  "Roboto",
] as const;

export const ALLOWED_MONO_FONTS = [
  "Spline Sans Mono",
  "JetBrains Mono",
] as const;

export const DEFAULT_TYPOGRAPHY = {
  headingFont: "Poppins",
  bodyFont: "Lato",
  monoFont: "Spline Sans Mono",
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
