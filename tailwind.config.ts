import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "var(--color-primary)",
          secondary: "var(--color-secondary)",
          accent: "var(--color-accent)",
          "primary-button": "var(--color-primary-button)",
          "button-text": "var(--color-button-text)",
          bg: "var(--color-bg)",
          mint: "var(--color-surface-mint)",
          text: "var(--color-text)",
          muted: "var(--color-muted-text)",
          border: "var(--color-border)",
          header: "var(--color-header-bg)",
          footer: "var(--color-footer-bg)",
        },
        primary: "var(--color-primary)",
        secondary: "var(--color-secondary)",
        accent: "var(--color-accent)",
        "surface-mint": "var(--color-surface-mint)",
        "warm-white": "var(--color-bg)",
        charcoal: "var(--color-text)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-noto-sans)", "var(--font-inter)", "sans-serif"],
        heading: ["var(--font-heading)", "var(--font-noto-sans)", "var(--font-plus-jakarta)", "sans-serif"],
        mono: ["var(--font-mono)", "var(--font-noto-sans)", "var(--font-plus-jakarta)", "monospace"],
      },
      borderRadius: {
        sm: "8px",
        DEFAULT: "12px",
        md: "16px",
        lg: "24px",
        xl: "32px",
        full: "9999px",
      },
    },
  },
  plugins: [],
};

export default config;
