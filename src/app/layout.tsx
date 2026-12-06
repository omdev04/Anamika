import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Lato, Poppins, Spline_Sans_Mono } from "next/font/google";
import { DEFAULT_THEME_TOKENS, themeTokensToCssVars } from "@/modules/branding/tokens";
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

export const metadata: Metadata = {
  title: "Anamika Garments — Medical & Professional Apparel",
  description:
    "Style | Comfort | Confidence. Quality aprons, nursing uniforms, OT scrubs, and custom name plates across India.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const themeStyle = themeTokensToCssVars(DEFAULT_THEME_TOKENS) as CSSProperties;

  return (
    <html
      lang="en"
      style={themeStyle}
      className={`${poppins.variable} ${lato.variable} ${splineSansMono.variable}`}
    >
      <body className="min-h-screen bg-warm-white font-sans text-charcoal antialiased">
        {children}
      </body>
    </html>
  );
}
