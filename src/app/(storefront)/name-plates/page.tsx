import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CreditCard, Sparkles } from "lucide-react";
import { NamePlateConfigurator } from "@/components/storefront/NamePlateConfigurator";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { getNamePlateConfig } from "@/modules/catalogue/nameplate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom Medical Name Plate Configurator",
  description:
    "Design your hospital or nursing name plate with live role-based colour preview, Brass Coated or Acrylic finishes, magnetic fitting, and protective glass shield.",
  alternates: { canonical: "/name-plates" },
};

export default async function NamePlatesPage() {
  const [config, { branding }] = await Promise.all([
    getNamePlateConfig(),
    getPublishedThemeAndBranding(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="border-b border-brand-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Personalised Clinical Name Plates
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-white px-3.5 py-1 font-heading text-xs font-semibold text-brand-primary">
            <CreditCard className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
            Prepaid Only (COD Disabled)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-white px-3.5 py-1 font-heading text-xs font-semibold text-brand-primary">
            <BadgeCheck className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
            Made to Order
          </span>
        </div>

        <h1 className="mt-3 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Custom Name Plate Configurator
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-muted">
          Choose your clinical designation category to automatically apply the standard hospital
          colour code, enter your name and department, and select your plate material, back
          fitting, and optional glass shield. Ordering for an entire nursing college or hospital
          batch?{" "}
          <Link
            href="/contact#bulk-enquiry"
            className="font-semibold text-brand-secondary underline underline-offset-4"
          >
            Request a bulk quote
          </Link>
          .
        </p>
      </div>

      <div className="mt-8">
        <NamePlateConfigurator config={config} whatsappNumber={branding.whatsappNumber} />
      </div>
    </div>
  );
}
