import { z } from "zod";

export const THEME_TOKEN_KEYS = [
  "primary",
  "secondary",
  "accent",
  "primaryButton",
  "buttonText",
  "pageBg",
  "surfaceBg",
  "bodyText",
  "mutedText",
  "border",
  "headerBg",
  "footerBg",
] as const;

export type ThemeTokenKey = (typeof THEME_TOKEN_KEYS)[number];
export type ThemeTokens = Record<ThemeTokenKey, string>;

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const hexColorSchema = z
  .string()
  .regex(HEX_COLOR_REGEX, "Theme colour token must be a valid 6-digit hex colour (#RRGGBB)");

export const themeTokensSchema = z
  .object({
    primary: hexColorSchema,
    secondary: hexColorSchema,
    accent: hexColorSchema,
    primaryButton: hexColorSchema,
    buttonText: hexColorSchema,
    pageBg: hexColorSchema,
    surfaceBg: hexColorSchema,
    bodyText: hexColorSchema,
    mutedText: hexColorSchema,
    border: hexColorSchema,
    headerBg: hexColorSchema,
    footerBg: hexColorSchema,
  })
  .strict();

export const DEFAULT_THEME_TOKENS: ThemeTokens = {
  primary: "#0B1F3A",
  secondary: "#0F766E",
  accent: "#E07A5F",
  primaryButton: "#0F766E",
  buttonText: "#FFFFFF",
  pageBg: "#FAFAF7",
  surfaceBg: "#E6F4F1",
  bodyText: "#1F2937",
  mutedText: "#4B5568",
  border: "#D9E5E2",
  headerBg: "#0B1F3A",
  footerBg: "#0B1F3A",
};

export const TOKEN_TO_CSS_VAR: Record<ThemeTokenKey, `--color-${string}`> = {
  primary: "--color-primary",
  secondary: "--color-secondary",
  accent: "--color-accent",
  primaryButton: "--color-primary-button",
  buttonText: "--color-button-text",
  pageBg: "--color-bg",
  surfaceBg: "--color-surface-mint",
  bodyText: "--color-text",
  mutedText: "--color-muted-text",
  border: "--color-border",
  headerBg: "--color-header-bg",
  footerBg: "--color-footer-bg",
};

/**
 * Validates all 12 Section 20.2 theme tokens as 6-digit hex strings and maps
 * them to CSS custom properties for safe root-layout injection.
 */
export function themeTokensToCssVars(tokens: ThemeTokens): Record<string, string> {
  const validated = themeTokensSchema.parse(tokens);
  const cssVars: Record<string, string> = {};

  for (const key of THEME_TOKEN_KEYS) {
    cssVars[TOKEN_TO_CSS_VAR[key]] = validated[key];
  }

  return cssVars;
}
