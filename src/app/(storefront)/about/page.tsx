import type { Metadata } from "next";
import Link from "next/link";
import { Award, CheckCircle2, HeartHandshake } from "lucide-react";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Anamika Garments — crafting medical aprons, OT scrubs, nursing uniforms, and custom name plates across India.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const { branding } = await getPublishedThemeAndBranding();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <span className="rounded-full bg-brand-mint px-4 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
        {branding.tagline}
      </span>
      <h1 className="mt-3 font-heading text-3xl font-bold text-brand-primary sm:text-4xl">
        About {branding.storeName}
      </h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-brand-muted">
        {branding.storeName} specializes in dependable, breathable, and crisp professional apparel
        for doctors, nurses, medical students, dental clinics, laboratories, and industrial teams
        across India.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-white p-6">
          <Award className="h-6 w-6 text-brand-secondary" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-brand-primary">
            Quality Tailoring
          </h2>
          <p className="mt-1.5 text-sm text-brand-muted">
            Reinforced seams, deep utility pockets, and colourfast fabrics designed for frequent
            clinical laundering.
          </p>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-6">
          <CheckCircle2 className="h-6 w-6 text-brand-secondary" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-brand-primary">
            Custom Personalisation
          </h2>
          <p className="mt-1.5 text-sm text-brand-muted">
            In-house name embroidery, institution logos, and precision-engraved magnetic or pin
            name plates.
          </p>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-6">
          <HeartHandshake className="h-6 w-6 text-brand-secondary" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold text-brand-primary">
            Institutional Supply
          </h2>
          <p className="mt-1.5 text-sm text-brand-muted">
            Dedicated batch sizing and GST invoicing for hospitals, nursing colleges, and diagnostic
            chains.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-3xl bg-brand-mint/50 p-6 sm:p-8">
        <h2 className="font-heading text-xl font-bold text-brand-primary">
          Ready to equip your clinic or batch?
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          Explore our ready-to-ship collection or connect with us for custom bulk requirements.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
          >
            Browse Storefront
          </Link>
          <Link
            href="/contact#bulk-enquiry"
            className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary bg-white px-6 font-heading text-xs font-semibold text-brand-primary"
          >
            Contact Sales
          </Link>
        </div>
      </div>
    </div>
  );
}
