import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { StoreBrandingData } from "@/modules/branding/service";

interface FooterProps {
  branding: StoreBrandingData;
}

export function Footer({ branding }: FooterProps) {
  const whatsappDigits = branding.whatsappNumber.replace(/\D/g, "") || "919876543210";

  return (
    <footer className="border-t border-brand-border bg-brand-footer text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className="font-heading text-lg font-bold uppercase tracking-tight text-white">
              {branding.storeName}
            </h2>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-brand-mint">
              {branding.tagline}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              Clinical-grade medical aprons, nursing uniforms, OT scrubs, industrial wear, and
              custom name plates crafted for everyday comfort across India.
            </p>
            {branding.gstin && (
              <p className="mt-3 font-mono text-xs text-white/70">GSTIN: {branding.gstin}</p>
            )}
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Shop Categories
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li>
                <Link href="/shop" className="inline-flex min-h-[44px] items-center hover:text-white">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/category/doctor-aprons"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Doctor Aprons
                </Link>
              </li>
              <li>
                <Link
                  href="/category/scrubs-ot-dress"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Scrubs &amp; OT Dress
                </Link>
              </li>
              <li>
                <Link
                  href="/category/nursing-uniforms"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Nursing Uniforms
                </Link>
              </li>
              <li>
                <Link
                  href="/category/name-plates"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Custom Name Plates
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Customer Care &amp; Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li>
                <Link href="/size-chart" className="inline-flex min-h-[44px] items-center hover:text-white">
                  Size Chart
                </Link>
              </li>
              <li>
                <Link href="/faq" className="inline-flex min-h-[44px] items-center hover:text-white">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/no-return-policy"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  No Replacement / Return Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/shipping-policy"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/privacy-policy"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/terms-of-service"
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Contact &amp; Bulk Orders
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-white/80">
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-mint" aria-hidden="true" />
                <a href={`tel:${branding.supportPhone}`} className="hover:text-white">
                  {branding.supportPhone}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-mint" aria-hidden="true" />
                <a href={`mailto:${branding.supportEmail}`} className="break-all hover:text-white">
                  {branding.supportEmail}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-mint" aria-hidden="true" />
                <span>{branding.address}</span>
              </li>
            </ul>
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                `Hello ${branding.storeName}, I have an enquiry about your apparel.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-5 py-2 font-heading text-xs font-semibold text-brand-button-text transition hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {branding.storeName}. All rights reserved.
          </p>
          <p>No replacement or return. Please check the size chart before ordering.</p>
        </div>
      </div>
    </footer>
  );
}
