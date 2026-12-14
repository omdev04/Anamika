import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { ContactFormClient } from "@/components/storefront/ContactFormClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Bulk Enquiries",
  description:
    "Reach Anamika Garments for individual orders, sizing assistance, hospital uniform bulk quotes, and custom name plates.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { branding } = await getPublishedThemeAndBranding();
  const whatsappDigits = branding.whatsappNumber.replace(/\D/g, "") || "919876543210";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <span className="rounded-full bg-brand-mint px-4 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
        Customer &amp; Institutional Support
      </span>
      <h1 className="mt-3 font-heading text-3xl font-bold text-brand-primary sm:text-4xl">
        Contact {branding.storeName}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
        Have a question about sizing, custom embroidery, or bulk hospital uniforms? Reach our team
        directly via WhatsApp, phone, or email.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-brand-border bg-white p-6">
          <h2 className="font-heading text-lg font-bold text-brand-primary">Direct Channels</h2>
          <ul className="mt-4 space-y-4 text-sm text-brand-text">
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" aria-hidden="true" />
              <div>
                <p className="font-heading text-xs font-bold uppercase text-brand-muted">Phone</p>
                <a href={`tel:${branding.supportPhone}`} className="font-semibold hover:underline">
                  {branding.supportPhone}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" aria-hidden="true" />
              <div>
                <p className="font-heading text-xs font-bold uppercase text-brand-muted">Email</p>
                <a
                  href={`mailto:${branding.supportEmail}`}
                  className="break-all font-semibold hover:underline"
                >
                  {branding.supportEmail}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" aria-hidden="true" />
              <div>
                <p className="font-heading text-xs font-bold uppercase text-brand-muted">
                  Address
                </p>
                <p className="font-semibold">{branding.address}</p>
              </div>
            </li>
          </ul>

          <a
            href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
              `Hello ${branding.storeName}, I would like assistance with an order.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-primary-button px-5 font-heading text-sm font-semibold text-brand-button-text"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>

        <div
          id="bulk-enquiry"
          className="rounded-2xl border border-brand-border bg-white p-6"
        >
          <h2 className="font-heading text-lg font-bold text-brand-primary">
            Bulk &amp; Institutional Enquiries
          </h2>
          <p className="mt-2 text-sm text-brand-muted">
            For colleges, hospitals, and corporate teams ordering 15+ units, share your product
            requirements, size breakdown, and embroidery logo on WhatsApp or email for a formal GST
            quotation.
          </p>
          <div className="mt-5 space-y-3 rounded-xl bg-brand-mint/45 p-4 text-xs text-brand-primary">
            <p className="font-heading font-bold uppercase">What to include in your enquiry:</p>
            <ul className="list-disc space-y-1 pl-4">
              <li>Product category (Aprons, OT Scrubs, Nursing Uniforms, Name Plates)</li>
              <li>Estimated quantity &amp; size distribution</li>
              <li>Custom logo / name embroidery requirements</li>
              <li>Delivery city and target timeline</li>
            </ul>
          </div>
          <a
            href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
              `Hello ${branding.storeName}, I would like to request a bulk order quote.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
          >
            Send Bulk Quote Request via WhatsApp
          </a>
        </div>
      </div>

      {/* Contact Form & Google Map */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-brand-border bg-white p-6">
          <h2 className="font-heading text-lg font-bold text-brand-primary">
            Send Us a Message
          </h2>
          <p className="mt-1 mb-5 text-xs text-brand-muted">
            Have a question about sizing, custom embroidery, or order status? Write to us directly.
          </p>
          <ContactFormClient />
        </div>

        <div className="flex flex-col overflow-hidden rounded-2xl border border-brand-border bg-white">
          <div className="border-b border-brand-border px-6 py-4">
            <h2 className="font-heading text-lg font-bold text-brand-primary">
              Store Location (Pune)
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              {branding.address || "Pune, Maharashtra, India"}
            </p>
          </div>
          <iframe
            title="Anamika Garments Pune Location Map"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(
              branding.address || "Pune, Maharashtra, India"
            )}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="min-h-[300px] w-full flex-1 border-0"
          />
        </div>
      </div>
    </div>
  );
}
