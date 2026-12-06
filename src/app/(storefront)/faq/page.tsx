import type { Metadata } from "next";
import Link from "next/link";
import { safeGetPublishedFaqs } from "@/modules/catalogue/storefront-helpers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about sizing, custom embroidery, shipping across India, GST invoices, and our no-return policy.",
  alternates: { canonical: "/faq" },
};

const DEFAULT_FAQS = [
  {
    id: "faq-size",
    question: "How do I choose the right size before ordering?",
    answer:
      "Measure your chest, waist, and hip over light clothing and compare with our Indian standard measurement table on the Size Chart page. If you are between sizes, select the larger size.",
    category: "Sizing",
  },
  {
    id: "faq-return",
    question: "What is your replacement and return policy?",
    answer:
      "No replacement or return. Please check the size chart before ordering. Every garment is quality-checked prior to dispatch.",
    category: "Policies",
  },
  {
    id: "faq-custom",
    question: "Can I add custom name embroidery or order name plates?",
    answer:
      "Yes. Products marked Customisable support name/designation embroidery on the product page, and we also offer magnetic and pin-back custom name plates.",
    category: "Customisation",
  },
  {
    id: "faq-bulk",
    question: "Do you accept bulk orders for medical colleges and hospitals?",
    answer:
      "Yes, we supply institutions across India with tiered pricing and GST invoices. Visit our Contact page to request a bulk quote.",
    category: "Bulk Orders",
  },
];

export default async function FaqPage() {
  const dbFaqs = await safeGetPublishedFaqs();
  const faqs = dbFaqs.length > 0 ? dbFaqs : DEFAULT_FAQS;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <span className="rounded-full bg-brand-mint px-4 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
        Help Centre
      </span>
      <h1 className="mt-3 font-heading text-3xl font-bold text-brand-primary sm:text-4xl">
        Frequently Asked Questions
      </h1>
      <p className="mt-2 text-sm text-brand-muted">
        Everything you need to know about sizing, customisation, delivery, and store policies.
      </p>

      <div className="mt-8 space-y-4">
        {faqs.map((faq) => (
          <details
            key={faq.id}
            className="group rounded-2xl border border-brand-border bg-white p-5 open:border-brand-secondary"
          >
            <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-4 font-heading text-base font-semibold text-brand-primary">
              <span>{faq.question}</span>
              <span className="font-mono text-lg text-brand-secondary group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 border-t border-brand-border pt-3 text-sm leading-relaxed text-brand-muted">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/size-chart"
          className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
        >
          View Size Chart
        </Link>
        <Link
          href="/contact"
          className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary"
        >
          Contact Support
        </Link>
      </div>
    </div>
  );
}
