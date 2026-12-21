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
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-5 sm:px-6 sm:pt-11 sm:pb-7 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-12 lg:gap-10">
          {/* Column 1: Brand Identity (full width on mobile/tablet, 4 cols on desktop) */}
          <div className="col-span-2 lg:col-span-4">
            <div className="flex items-center gap-3 lg:block">
              <Link
                href="/"
                className="inline-block shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={branding.logoUrl || "/images/logo-light.png"}
                  alt={branding.storeName}
                  className="h-14 w-auto object-contain sm:h-16 lg:h-20"
                />
              </Link>
              <div className="min-w-0 lg:mt-2.5">
                <p className="font-heading text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300 sm:text-xs">
                  {branding.tagline}
                </p>
                {branding.gstin && (
                  <p className="mt-1 inline-block rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-white/80 lg:mt-2.5 lg:text-xs">
                    GSTIN: {branding.gstin}
                  </p>
                )}
              </div>
            </div>
            <p className="mt-2.5 hidden max-w-sm text-sm leading-relaxed text-white/80 sm:block">
              Clinical-grade medical aprons, nursing uniforms, OT scrubs, industrial wear, and
              custom name plates crafted for everyday comfort across India.
            </p>
          </div>

          {/* Column 2: Shop Categories (left col on mobile) */}
          <div className="col-span-1 lg:col-span-2">
            <h3 className="border-b border-white/15 pb-1.5 font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300 sm:pb-2 sm:text-xs">
              Shop
            </h3>
            <ul className="mt-2 space-y-0.5 text-[13px] text-white/85 sm:mt-2.5 sm:text-sm">
              <li>
                <Link href="/shop" className="inline-flex py-1 transition hover:text-amber-200">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/category/doctor-aprons"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Doctor Aprons
                </Link>
              </li>
              <li>
                <Link
                  href="/category/scrubs-ot-dress"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Scrubs &amp; OT
                </Link>
              </li>
              <li>
                <Link
                  href="/category/nursing-uniforms"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Nursing Uniforms
                </Link>
              </li>
              <li>
                <Link
                  href="/name-plates"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Name Plates
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Care & Policies (right col on mobile) */}
          <div className="col-span-1 lg:col-span-3">
            <h3 className="border-b border-white/15 pb-1.5 font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300 sm:pb-2 sm:text-xs">
              Care &amp; Policies
            </h3>
            <ul className="mt-2 space-y-0.5 text-[13px] text-white/85 sm:mt-2.5 sm:text-sm">
              <li>
                <Link href="/size-chart" className="inline-flex py-1 transition hover:text-amber-200">
                  Size Chart
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="inline-flex py-1 transition hover:text-amber-200">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/faq" className="inline-flex py-1 transition hover:text-amber-200">
                  FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/no-return-policy"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Replacement Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/shipping-policy"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/privacy-policy"
                  className="inline-flex py-1 transition hover:text-amber-200"
                >
                  Privacy &amp; Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Bulk Orders */}
          <div className="col-span-2 lg:col-span-3">
            <h3 className="border-b border-white/15 pb-1.5 font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300 sm:pb-2 sm:text-xs">
              Contact &amp; Bulk Orders
            </h3>
            <ul className="mt-2.5 grid grid-cols-1 gap-1.5 text-[13px] text-white/85 sm:grid-cols-2 sm:text-sm lg:grid-cols-1 lg:gap-2">
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-amber-300 sm:h-4 sm:w-4" aria-hidden="true" />
                <a href={`tel:${branding.supportPhone}`} className="transition hover:text-white">
                  {branding.supportPhone}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-amber-300 sm:h-4 sm:w-4" aria-hidden="true" />
                <a href={`mailto:${branding.supportEmail}`} className="truncate transition hover:text-white">
                  {branding.supportEmail}
                </a>
              </li>
              <li className="flex items-start gap-2 sm:col-span-2 lg:col-span-1">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="line-clamp-2">{branding.address}</span>
              </li>
            </ul>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <a
                href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                  `Hello ${branding.storeName}, I have an enquiry about your apparel.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 font-heading text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 sm:min-h-[40px] sm:px-4"
              >
                <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <Link
                href="/bulk-orders"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 font-heading text-xs font-semibold text-white transition hover:border-amber-300/60 hover:bg-white/20 sm:min-h-[40px] sm:px-4"
              >
                <span>Bulk Quote</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Compact Bottom Copyright & Policy Bar */}
        <div className="mt-6 flex flex-col gap-1 border-t border-white/15 pt-4 text-[11px] text-white/70 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:text-xs lg:pr-40">
          <p>
            © {new Date().getFullYear()} {branding.storeName}. All rights reserved.
          </p>
          <p className="text-white/60">
            Replacement only for wrong product delivered. Check size chart before ordering.
          </p>
        </div>
      </div>
    </footer>
  );
}
