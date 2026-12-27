const CORE_FONT_CSS_MAP: Record<string, string> = {
  "Plus Jakarta Sans": 'var(--font-plus-jakarta), var(--font-noto-sans), "Plus Jakarta Sans", sans-serif',
  Inter: 'var(--font-inter), var(--font-noto-sans), "Inter", sans-serif',
  "Spline Sans Mono": 'var(--font-spline-sans-mono), var(--font-noto-sans), "Spline Sans Mono", monospace',
};

const OPTIONAL_GOOGLE_FONT_SPECS: Record<string, string> = {
  Outfit: "Outfit:wght@400;500;600;700",
  Poppins: "Poppins:wght@400;500;600;700",
  Montserrat: "Montserrat:wght@400;500;600;700",
  "DM Sans": "DM+Sans:wght@400;500;600;700",
  Lato: "Lato:wght@400;700",
  "Open Sans": "Open+Sans:wght@400;500;600;700",
  Roboto: "Roboto:wght@400;500;700",
  "JetBrains Mono": "JetBrains+Mono:wght@400;500;600;700",
};

export function resolveFontCssValue(fontName: string | null | undefined, fallback: string): string {
  const target = fontName || fallback;
  if (CORE_FONT_CSS_MAP[target]) {
    return CORE_FONT_CSS_MAP[target];
  }
  if (OPTIONAL_GOOGLE_FONT_SPECS[target]) {
    const isMono = target.toLowerCase().includes("mono");
    return isMono
      ? `"${target}", var(--font-noto-sans), var(--font-spline-sans-mono), monospace`
      : `"${target}", var(--font-noto-sans), var(--font-plus-jakarta), var(--font-inter), sans-serif`;
  }
  return CORE_FONT_CSS_MAP[fallback] ?? fallback;
}

export function buildOptionalFontsStylesheetUrl(fontNames: Array<string | null | undefined>): string | null {
  const specs = Array.from(
    new Set(
      fontNames
        .map((name) => (name ? OPTIONAL_GOOGLE_FONT_SPECS[name] : undefined))
        .filter((spec): spec is string => Boolean(spec))
    )
  );
  if (specs.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${specs.map((s) => `family=${s}`).join("&")}&display=swap`;
}
