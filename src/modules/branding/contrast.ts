import { HEX_COLOR_REGEX, type ThemeTokens } from "./tokens";

export interface ContrastWarning {
  pair: string;
  foreground: string;
  background: string;
  ratio: number;
  minimumRecommended: number;
  message: string;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  if (!HEX_COLOR_REGEX.test(hex)) {
    return null;
  }
  const clean = hex.slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function linearizeChannel(channel: number): number {
  return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(linearizeChannel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes WCAG 2.1 contrast ratio between two 6-digit hex colours.
 */
export function computeContrastRatio(hexA: string, hexB: string): number | null {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  if (lumA === null || lumB === null) {
    return null;
  }
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Evaluates Section 20.2 token pairs against WCAG 2.1 AA (4.5:1 for normal text).
 */
export function checkThemeContrastWarnings(tokens: ThemeTokens): ContrastWarning[] {
  const checks: Array<{
    pair: string;
    foreground: string;
    background: string;
    minimumRecommended: number;
  }> = [
    {
      pair: "Body Text on Page Background",
      foreground: tokens.bodyText,
      background: tokens.pageBg,
      minimumRecommended: 4.5,
    },
    {
      pair: "Muted Text on Page Background",
      foreground: tokens.mutedText,
      background: tokens.pageBg,
      minimumRecommended: 4.5,
    },
    {
      pair: "Body Text on Surface Mint",
      foreground: tokens.bodyText,
      background: tokens.surfaceBg,
      minimumRecommended: 4.5,
    },
    {
      pair: "Button Text on Primary Button",
      foreground: tokens.buttonText,
      background: tokens.primaryButton,
      minimumRecommended: 4.5,
    },
    {
      pair: "White Text on Header Background",
      foreground: "#FFFFFF",
      background: tokens.headerBg,
      minimumRecommended: 4.5,
    },
    {
      pair: "White Text on Footer Background",
      foreground: "#FFFFFF",
      background: tokens.footerBg,
      minimumRecommended: 4.5,
    },
  ];

  const warnings: ContrastWarning[] = [];
  for (const check of checks) {
    const ratio = computeContrastRatio(check.foreground, check.background);
    if (ratio !== null && ratio < check.minimumRecommended) {
      warnings.push({
        ...check,
        ratio,
        message: `${check.pair} contrast is ${ratio}:1 (recommended >= ${check.minimumRecommended}:1 for WCAG AA readability).`,
      });
    }
  }

  return warnings;
}
