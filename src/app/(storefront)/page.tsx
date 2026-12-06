import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, Building2, CheckCircle2, Ruler, ShieldCheck, Truck } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import {
  safeGetStorefrontTaxonomies,
  safeQueryStorefrontProducts,
} from "@/modules/catalogue/storefront-helpers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Medical Aprons, Nursing Uniforms, OT Scrubs & Custom Name Plates",
  description:
    "Style | Comfort | Confidence. Shop medical aprons, OT scrubs, nursing uniforms, industrial coats, and custom name plates across India.",
  alternates: { canonical: "/" },
};

const FALLBACK_PROFESSIONS = [
  { name: "Doctors & Interns", slug: "doctors-interns", description: "Tailored white coats and clinical aprons." },
  { name: "Nursing Staff", slug: "nursing-staff", description: "Breathable tunics and shift-ready uniforms." },
  { name: "Dental & Lab", slug: "dental-lab", description: "Stain-resistant scrubs and lab coats." },
  { name: "Medical Students", slug: "medical-students", description: "Durable college-approved aprons and kits." },
];

export default async function HomePage() {
  const [{ branding }, { items: featuredProducts }, { categories, professions }] =
    await Promise.all([
      getPublishedThemeAndBranding(),
      safeQueryStorefrontProducts({ pageSize: 8, sort: "popular" }),
      safeGetStorefrontTaxonomies(),
    ]);

  const professionCards = professions.length > 0 ? professions : FALLBACK_PROFESSIONS;

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-brand-border bg-brand-mint/45">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full bg-white px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary shadow-sm">
              {branding.tagline}
            </span>
            <h1 className="mt-4 font-heading text-3xl font-bold leading-tight tracking-tight text-brand-primary sm:text-4xl lg:text-5xl">
              Clinical Apparel Engineered for Everyday Confidence
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
              Breathable medical aprons, OT scrubs, nursing uniforms, industrial workwear, and
              custom engraved name plates crafted for Indian healthcare and institutional teams.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90"
              >
                <span>Shop All Apparel</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/size-chart"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-brand-primary bg-white px-6 font-heading text-sm font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
              >
                <Ruler className="h-4 w-4" aria-hidden="true" />
                <span>View Size Chart</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
                Why Healthcare Professionals Choose Us
              </p>
              <ul className="mt-4 space-y-3.5 text-sm text-brand-text">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" aria-hidden="true" />
                  <span>Pre-shrunk cotton &amp; poly-viscose weaves built for long hospital shifts.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" aria-hidden="true" />
                  <span>Custom name embroidery and magnetic or pin-back name plates.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" aria-hidden="true" />
                  <span>Pan-India dispatch with GST invoicing for hospitals and colleges.</span>
                </li>
              </ul>
              <div className="mt-6 rounded-2xl border border-brand-accent/35 bg-brand-accent/10 p-3.5 text-xs font-semibold text-brand-primary">
                No replacement or return. Please check the size chart before ordering.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b border-brand-border bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 shrink-0 text-brand-secondary" aria-hidden="true" />
            <div>
              <p className="font-heading text-sm font-semibold text-brand-primary">
                Clinical-Grade Fabrics
              </p>
              <p className="text-xs text-brand-muted">Easy-wash, breathable, colourfast stitching</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Truck className="h-6 w-6 shrink-0 text-brand-secondary" aria-hidden="true" />
            <div>
              <p className="font-heading text-sm font-semibold text-brand-primary">
                Pan-India Shipping
              </p>
              <p className="text-xs text-brand-muted">Tracked delivery across 28+ states &amp; UTs</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 shrink-0 text-brand-secondary" aria-hidden="true" />
            <div>
              <p className="font-heading text-sm font-semibold text-brand-primary">
                Institutional &amp; Bulk Orders
              </p>
              <p className="text-xs text-brand-muted">Custom logo embroidery &amp; GST billing</p>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Profession */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Tailored For Every Role
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
              Shop by Profession
            </h2>
          </div>
          <Link
            href="/shop"
            className="font-heading text-sm font-semibold text-brand-secondary underline underline-offset-4"
          >
            Browse full catalogue
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {professionCards.slice(0, 4).map((prof) => (
            <Link
              key={prof.slug}
              href={`/profession/${prof.slug}`}
              className="group rounded-2xl border border-brand-border bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-secondary hover:shadow-sm"
            >
              <h3 className="font-heading text-base font-bold text-brand-primary group-hover:text-brand-secondary">
                {prof.name}
              </h3>
              <p className="mt-1.5 text-sm text-brand-muted">
                {prof.description || "Explore dedicated medical and professional uniforms."}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 font-heading text-xs font-semibold text-brand-secondary">
                Explore <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories Chips if available */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-brand-muted">
              Categories:
            </span>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="inline-flex min-h-[44px] items-center rounded-full border border-brand-border bg-white px-4 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Storefront Highlights
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
              Featured Apparel &amp; Accessories
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-primary px-4 font-heading text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
          >
            View All Products
          </Link>
        </div>

        {featuredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-brand-border bg-white p-8 text-center">
            <h3 className="font-heading text-lg font-semibold text-brand-primary">
              Catalogue Ready for Live Inventory
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-brand-muted">
              Published products from the catalogue database appear here automatically. Visit our
              shop directory or reach out for custom and institutional orders.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
              >
                Open Shop Catalogue
              </Link>
              <Link
                href="/contact#bulk-enquiry"
                className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary"
              >
                Request Bulk Quote
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Bulk & Institutional CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-brand-primary p-7 text-white sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-mint">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hospitals, Clinics &amp; Medical Colleges
            </span>
            <h2 className="mt-3 font-heading text-2xl font-bold text-white sm:text-3xl">
              Ordering Uniforms for a Team or Batch?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80 sm:text-base">
              Get institutional pricing, custom chest-pocket embroidery, and consolidated GST
              invoicing for orders of 15+ garments.
            </p>
          </div>
          <Link
            href="/contact#bulk-enquiry"
            className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90"
          >
            <span>Request Bulk Enquiry</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
