import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Ruler } from "lucide-react";
import { STANDARD_SIZE_ROWS } from "@/components/storefront/size-chart-data";

export const metadata: Metadata = {
  title: "Size Chart & Measurement Guide",
  description:
    "Check Indian standard garment measurements in inches and centimetres for medical aprons, OT scrubs, and nursing uniforms before ordering.",
  alternates: { canonical: "/size-chart" },
};

const INCH_TO_CM = 2.54;

export default function SizeChartPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2.5 text-brand-secondary">
        <Ruler className="h-5 w-5" aria-hidden="true" />
        <span className="font-heading text-xs font-bold uppercase tracking-wider">
          Measurement Guide
        </span>
      </div>
      <h1 className="mt-2 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
        Anamika Garments Size Chart
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-muted">
        Measure over light clothing with a flexible tape held comfortably level. If you are between
        two sizes, we recommend choosing the larger size for ease of movement during shifts.
      </p>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-brand-accent/40 bg-brand-accent/10 p-4 text-sm font-semibold text-brand-primary">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-brand-accent" aria-hidden="true" />
        <p>No replacement or return. Please check the size chart before ordering.</p>
      </div>

      <section className="mt-8 rounded-2xl border border-brand-border bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-brand-primary">
          Aprons, Lab Coats &amp; Scrubs (Inches)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-brand-border bg-brand-mint/50 font-heading text-xs uppercase text-brand-primary">
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Chest (in)</th>
                <th className="px-4 py-3">Waist (in)</th>
                <th className="px-4 py-3">Hip (in)</th>
                <th className="px-4 py-3">Length (in)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border font-mono text-xs sm:text-sm">
              {STANDARD_SIZE_ROWS.map((row) => (
                <tr key={row.size} className="hover:bg-brand-bg">
                  <td className="px-4 py-3 font-heading font-bold text-brand-primary">
                    {row.size}
                  </td>
                  <td className="px-4 py-3">{row.chestIn}&quot;</td>
                  <td className="px-4 py-3">{row.waistIn}&quot;</td>
                  <td className="px-4 py-3">{row.hipIn}&quot;</td>
                  <td className="px-4 py-3">{row.lengthIn}&quot;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-brand-border bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-brand-primary">
          Centimetre Equivalent Reference
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-brand-border bg-brand-mint/50 font-heading text-xs uppercase text-brand-primary">
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Chest (cm)</th>
                <th className="px-4 py-3">Waist (cm)</th>
                <th className="px-4 py-3">Hip (cm)</th>
                <th className="px-4 py-3">Length (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border font-mono text-xs sm:text-sm">
              {STANDARD_SIZE_ROWS.map((row) => (
                <tr key={row.size} className="hover:bg-brand-bg">
                  <td className="px-4 py-3 font-heading font-bold text-brand-primary">
                    {row.size}
                  </td>
                  <td className="px-4 py-3">{Math.round(Number(row.chestIn) * INCH_TO_CM)} cm</td>
                  <td className="px-4 py-3">{Math.round(Number(row.waistIn) * INCH_TO_CM)} cm</td>
                  <td className="px-4 py-3">{Math.round(Number(row.hipIn) * INCH_TO_CM)} cm</td>
                  <td className="px-4 py-3">{Math.round(Number(row.lengthIn) * INCH_TO_CM)} cm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/shop"
          className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
        >
          Shop Apparel Now
        </Link>
        <Link
          href="/contact"
          className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary px-6 font-heading text-xs font-semibold text-brand-primary"
        >
          Need Sizing Help? Contact Us
        </Link>
      </div>
    </div>
  );
}
