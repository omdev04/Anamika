import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { StoreBrandingData } from "@/modules/branding/service";

interface FooterProps {
  branding: StoreBrandingData;
}

export function Footer({ branding }: FooterProps) {
  const whatsappDigits = branding.whatsappNumber.replace(/\D/g, "") || "919876543210";

  return (
    <footer className="border-t-2 border-amber-400/40 bg-brand-footer text-white">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Column 1: Brand Identity */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={branding.logoUrl || "/images/logo-light.png"}
                alt={branding.storeName}
                className="h-20 w-auto object-contain sm:h-24"
              />
            </Link>
            <p className="mt-3 font-heading text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
              {branding.tagline}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
              Clinical-grade medical aprons, nursing uniforms, OT scrubs, industrial wear, and
              custom name plates crafted for everyday comfort across India.
            </p>
            {branding.gstin && (
              <p className="mt-3 inline-block rounded-md border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-xs text-white/80">
                GSTIN: {branding.gstin}
              </p>
            )}
          </div>

          {/* Column 2: Shop Categories */}
          <div className="lg:col-span-2">
            <h3 className="border-b border-white/15 pb-2.5 font-heading text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              Shop Categories
            </h3>
            <ul className="mt-3 space-y-1 text-sm text-white/85">
              <li>
                <Link href="/shop" className="inline-flex py-1.5 transition hover:text-amber-200">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/category/doctor-aprons"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  Doctor Aprons
                </Link>
              </li>
              <li>
                <Link
                  href="/category/scrubs-ot-dress"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  Scrubs &amp; OT Dress
                </Link>
              </li>
              <li>
                <Link
                  href="/category/nursing-uniforms"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  Nursing Uniforms
                </Link>
              </li>
              <li>
                <Link
                  href="/name-plates"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  Custom Name Plates
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Care & Policies */}
          <div className="lg:col-span-3">
            <h3 className="border-b border-white/15 pb-2.5 font-heading text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              Customer Care &amp; Policies
            </h3>
            <ul className="mt-3 space-y-1 text-sm text-white/85">
              <li>
                <Link href="/size-chart" className="inline-flex py-1.5 transition hover:text-amber-200">
                  Size Chart &amp; Fit Guide
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="inline-flex py-1.5 transition hover:text-amber-200">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/faq" className="inline-flex py-1.5 transition hover:text-amber-200">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/no-return-policy"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  No Replacement / Return Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/shipping-policy"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/privacy-policy"
                  className="inline-flex py-1.5 transition hover:text-amber-200"
                >
                  Privacy Policy &amp; Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Bulk Orders */}
          <div className="lg:col-span-3">
            <h3 className="border-b border-white/15 pb-2.5 font-heading text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              Contact &amp; Bulk Orders
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-white/85">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <a href={`tel:${branding.supportPhone}`} className="transition hover:text-white">
                  {branding.supportPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <a href={`mailto:${branding.supportEmail}`} className="break-all transition hover:text-white">
                  {branding.supportEmail}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <span>{branding.address}</span>
              </li>
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                  `Hello ${branding.storeName}, I have an enquiry about your apparel.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 font-heading text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp Us</span>
              </a>
              <Link
                href="/bulk-orders"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 font-heading text-xs font-semibold text-white transition hover:border-amber-300/60 hover:bg-white/20"
              >
                <span>Bulk Quote</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Policy Bar (with right/bottom clearance for floating WhatsApp widget) */}
        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 pb-12 text-xs text-white/70 sm:pb-4 md:flex-row md:items-center md:justify-between lg:pr-40">
          <p>
            © {new Date().getFullYear()} {branding.storeName}. All rights reserved.
          </p>
          <p>Replacement only if wrong product delivered. Please check the size chart before ordering.</p>
        </div>
      </div>
    </footer>
  );
}
