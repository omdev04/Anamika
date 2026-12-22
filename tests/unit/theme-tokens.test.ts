import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_TOKENS,
  THEME_TOKEN_KEYS,
  themeTokensToCssVars,
  type ThemeTokenKey,
} from "@/modules/branding/tokens";

describe("Theme Token Layer", () => {
  it("defines all 12 Section 20.2 named tokens in DEFAULT_THEME_TOKENS", () => {
    const expectedKeys: ThemeTokenKey[] = [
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
    ];

    expect(THEME_TOKEN_KEYS).toHaveLength(12);
    for (const key of expectedKeys) {
      expect(THEME_TOKEN_KEYS).toContain(key);
      expect(DEFAULT_THEME_TOKENS[key]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("maps DEFAULT_THEME_TOKENS to expected CSS custom properties", () => {
    const cssVars = themeTokensToCssVars(DEFAULT_THEME_TOKENS);

    expect(cssVars["--color-primary"]).toBe("#7A1741");
    expect(cssVars["--color-secondary"]).toBe("#9B2B57");
    expect(cssVars["--color-surface-mint"]).toBe("#F1F5F9");
    expect(cssVars["--color-bg"]).toBe("#F8FAFC");
    expect(cssVars["--color-text"]).toBe("#1E1B24");
    expect(cssVars["--color-accent"]).toBe("#B87324");

    expect(cssVars["--color-primary-button"]).toBe(DEFAULT_THEME_TOKENS.primaryButton);
    expect(cssVars["--color-button-text"]).toBe(DEFAULT_THEME_TOKENS.buttonText);
    expect(cssVars["--color-muted-text"]).toBe(DEFAULT_THEME_TOKENS.mutedText);
    expect(cssVars["--color-border"]).toBe(DEFAULT_THEME_TOKENS.border);
    expect(cssVars["--color-header-bg"]).toBe(DEFAULT_THEME_TOKENS.headerBg);
    expect(cssVars["--color-footer-bg"]).toBe(DEFAULT_THEME_TOKENS.footerBg);
  });

  it("rejects non-hex values and CSS injection attempts across all 12 tokens", () => {
    const invalidInputs = [
      "red",
      "rgb(11, 31, 58)",
      "#0B1F3A; background: url(javascript:alert(1))",
      "#FFF",
      "#GGGGGG",
      "0B1F3A",
      "",
    ];

    for (const key of THEME_TOKEN_KEYS) {
      for (const badValue of invalidInputs) {
        const tampered = {
          ...DEFAULT_THEME_TOKENS,
          [key]: badValue,
        };
        expect(() => themeTokensToCssVars(tampered)).toThrow();
      }
    }
  });
});
