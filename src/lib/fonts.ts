export const FONT_CSS_MAP: Record<string, string> = {
  "Plus Jakarta Sans": 'var(--font-plus-jakarta), "Plus Jakarta Sans", sans-serif',
  Outfit: 'var(--font-outfit), "Outfit", sans-serif',
  Poppins: 'var(--font-poppins), "Poppins", sans-serif',
  Montserrat: 'var(--font-montserrat), "Montserrat", sans-serif',
  "DM Sans": 'var(--font-dm-sans), "DM Sans", sans-serif',
  Inter: 'var(--font-inter), "Inter", sans-serif',
  Lato: 'var(--font-lato), "Lato", sans-serif',
  "Open Sans": 'var(--font-open-sans), "Open Sans", sans-serif',
  Roboto: 'var(--font-roboto), "Roboto", sans-serif',
  "JetBrains Mono": 'var(--font-jetbrains-mono), "JetBrains Mono", monospace',
  "Spline Sans Mono": 'var(--font-spline-sans-mono), "Spline Sans Mono", monospace',
};

export function resolveFontCssValue(fontName: string | null | undefined, fallback: string): string {
  if (!fontName) return FONT_CSS_MAP[fallback] ?? fallback;
  return FONT_CSS_MAP[fontName] ?? FONT_CSS_MAP[fallback] ?? fallback;
}
