import type { ReactNode } from "react";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";

export default async function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { branding } = await getPublishedThemeAndBranding();

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg text-brand-text">
      <Header branding={branding} />
      <main className="flex-1">{children}</main>
      <Footer branding={branding} />
    </div>
  );
}
