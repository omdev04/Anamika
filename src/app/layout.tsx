import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Lato, Poppins, Spline_Sans_Mono } from "next/font/google";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-sans-mono",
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
  const { cssVars } = await getPublishedThemeAndBranding();
  const themeStyle = cssVars as CSSProperties;

  return (
    <html
      lang="en"
      style={themeStyle}
      className={`${poppins.variable} ${lato.variable} ${splineSansMono.variable}`}
    >
      <body className="min-h-screen bg-brand-bg font-sans text-brand-text antialiased">
        {children}
      </body>
    </html>
  );
}
