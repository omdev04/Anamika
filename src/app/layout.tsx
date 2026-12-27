import type { Metadata } from "next";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import {
  DM_Sans,
  Inter,
  JetBrains_Mono,
  Lato,
  Montserrat,
  Open_Sans,
  Outfit,
  Plus_Jakarta_Sans,
  Poppins,
  Roboto,
  Spline_Sans_Mono,
} from "next/font/google";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { TrackingScripts } from "@/components/analytics/TrackingScripts";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-outfit",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-open-sans",
  display: "swap",
});

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-sans-mono",
  display: "swap",
});

const FONT_VARIABLE_CLASSES = [
  plusJakarta.variable,
  outfit.variable,
  poppins.variable,
  montserrat.variable,
  dmSans.variable,
  inter.variable,
  lato.variable,
  openSans.variable,
  roboto.variable,
  jetbrainsMono.variable,
  splineSansMono.variable,
].join(" ");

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
  const { cssVars } = await getPublishedThemeAndBranding();
  const themeStyle = cssVars as CSSProperties;

  return (
    <html
      lang="en"
      style={themeStyle}
      className={FONT_VARIABLE_CLASSES}
      suppressHydrationWarning
    >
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
