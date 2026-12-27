import type { Metadata } from "next";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { Inter, Noto_Sans, Plus_Jakarta_Sans, Spline_Sans_Mono } from "next/font/google";
import { buildOptionalFontsStylesheetUrl } from "@/lib/fonts";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { TrackingScripts } from "@/components/analytics/TrackingScripts";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-sans-mono",
  display: "swap",
});

const notoSans = Noto_Sans({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getPublishedThemeAndBranding();
  return {
    title: {
      default: `${branding.storeName} — Medical & Professional Apparel`,
      template: `%s | ${branding.storeName}`,
    },
    description: `${branding.tagline}. Quality medical aprons, nursing uniforms, OT scrubs, and custom name plates across India.`,
    icons: branding.faviconUrl ? { icon: branding.faviconUrl } : undefined,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { cssVars, typography } = await getPublishedThemeAndBranding();
  const themeStyle = cssVars as CSSProperties;
  const optionalFontsHref = buildOptionalFontsStylesheetUrl([
    typography.headingFont,
    typography.bodyFont,
    typography.monoFont,
  ]);

  return (
    <html
      lang="en"
      style={themeStyle}
      className={`${plusJakarta.variable} ${inter.variable} ${splineSansMono.variable} ${notoSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        {optionalFontsHref && (
          <link rel="stylesheet" href={optionalFontsHref} />
        )}
      </head>
      <body
        className="min-h-screen bg-brand-bg font-sans text-brand-text antialiased"
        suppressHydrationWarning
      >
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <TrackingScripts />
        {children}
      </body>
    </html>
  );
}
