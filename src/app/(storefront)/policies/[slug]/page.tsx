import type { Metadata } from "next";
import Link from "next/link";
import { safeGetPolicyPage } from "@/modules/catalogue/storefront-helpers";

export const dynamic = "force-dynamic";

const DEFAULT_POLICIES: Record<
  string,
  { title: string; summary: string; paragraphs: string[] }
> = {
  "no-return-policy": {
    title: "Exchange & Replacement Policy",
    summary: "Replacement is provided only if the wrong product is delivered. Please check the size chart before ordering.",
    paragraphs: [
      "Anamika Garments is a direct manufacturer, and every garment is quality-checked and packed under owner supervision prior to dispatch.",
      "Replacement or exchange is provided strictly if the wrong product or wrong order is delivered to you. Returns or exchanges are not accepted for size selection issues or change of mind.",
      "If you receive a wrong product, please contact our support team within 48 hours of delivery with your order number and unboxing photos so we can arrange a replacement.",
      "Please verify your chest, waist, hip, and garment length measurements against our Indian Standard Size Chart before placing an order. Custom orders made with customer-provided measurements, logos, or designs are priced based on fabric, embroidery, and production cost.",
    ],
  },
  "shipping-policy": {
    title: "Shipping & Dispatch Policy",
    summary: "Next-day packing & dispatch after online payment confirmation across India.",
    paragraphs: [
      "Order processing begins immediately after your online payment is confirmed via Razorpay. Standard in-stock orders are packed and shipped on the next business day.",
      "Custom embroidered garments, custom-measurement orders, and engraved name plates require 3 to 5 business days for production before dispatch.",
      "Tracked courier delivery timelines across India range between 3 to 7 business days depending on your destination pin code.",
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    summary: "How we collect, use, and protect customer and order data.",
    paragraphs: [
      "We collect only the contact, shipping, and billing information necessary to process your orders, generate GST invoices, and provide shipment updates.",
      "Payment transactions are processed securely through PCI-compliant payment gateways. We never sell customer data to third parties.",
    ],
  },
  "terms-of-service": {
    title: "Terms of Service",
    summary: "Terms governing purchases on Anamika Garments.",
    paragraphs: [
      "All prices listed on the storefront are in Indian Rupees (INR). Applicable GST is detailed on your invoice.",
      "Custom embroidery and name plate text provided by the customer is printed as submitted; please double-check spelling before confirming.",
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await safeGetPolicyPage(slug);
  const fallback = DEFAULT_POLICIES[slug];
  return {
    title: page?.metaTitle || page?.title || fallback?.title || "Store Policy",
    description: page?.metaDescription || fallback?.summary || "Anamika Garments store policy.",
    alternates: { canonical: `/policies/${slug}` },
  };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dbPage = await safeGetPolicyPage(slug);
  const fallback = DEFAULT_POLICIES[slug];

  const title = dbPage?.title || fallback?.title || "Store Policy";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-xs text-brand-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        / <span className="font-semibold text-brand-primary">{title}</span>
      </nav>

      <h1 className="mt-3 font-heading text-3xl font-bold text-brand-primary">{title}</h1>

      <div className="mt-6 space-y-4 rounded-2xl border border-brand-border bg-white p-6 text-sm leading-relaxed text-brand-text sm:p-8">
        {dbPage?.contentMarkdown ? (
          <div className="whitespace-pre-line">{dbPage.contentMarkdown}</div>
        ) : fallback ? (
          fallback.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
        ) : (
          <p>
            Please contact our support team for details regarding this policy, or review our{" "}
            <Link href="/size-chart" className="font-semibold text-brand-secondary underline">
              Size Chart
            </Link>{" "}
            and{" "}
            <Link href="/faq" className="font-semibold text-brand-secondary underline">
              FAQ
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
