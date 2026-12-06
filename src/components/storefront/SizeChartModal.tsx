"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Ruler, X } from "lucide-react";
import { STANDARD_SIZE_ROWS, type SizeChartRow } from "./size-chart-data";

interface SizeChartModalProps {
  open: boolean;
  onClose: () => void;
  sizeChart?: unknown;
}

function normalizeSizeChartRows(sizeChart: unknown): SizeChartRow[] {
  const rawList = Array.isArray(sizeChart)
    ? sizeChart
    : sizeChart &&
        typeof sizeChart === "object" &&
        "rows" in sizeChart &&
        Array.isArray((sizeChart as { rows: unknown }).rows)
      ? (sizeChart as { rows: unknown[] }).rows
      : null;

  if (!rawList || rawList.length === 0) {
    return STANDARD_SIZE_ROWS;
  }

  const normalized = rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      size: String(item.size ?? item.Size ?? "-"),
      chestIn: String(item.chestIn ?? item.chest ?? item.Chest ?? "-"),
      waistIn: String(item.waistIn ?? item.waist ?? item.Waist ?? "-"),
      hipIn: String(item.hipIn ?? item.hip ?? item.Hip ?? "-"),
      lengthIn: String(item.lengthIn ?? item.length ?? item.Length ?? "-"),
    }));

  return normalized.length > 0 ? normalized : STANDARD_SIZE_ROWS;
}

export function SizeChartModal({ open, onClose, sizeChart }: SizeChartModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const rows = normalizeSizeChartRows(sizeChart);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-chart-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-brand-border bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-brand-border pb-3">
          <div className="flex items-center gap-2">
            <Ruler className="h-5 w-5 text-brand-secondary" aria-hidden="true" />
            <h2
              id="size-chart-modal-title"
              className="font-heading text-lg font-bold text-brand-primary"
            >
              Indian Standard Size Chart
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close size chart"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border text-brand-primary hover:bg-brand-mint"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-brand-primary">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>No replacement or return. Please check the size chart before ordering.</p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-brand-border bg-brand-mint/50 font-heading text-xs uppercase text-brand-primary">
                <th className="px-3 py-2.5">Size</th>
                <th className="px-3 py-2.5">Chest (in)</th>
                <th className="px-3 py-2.5">Waist (in)</th>
                <th className="px-3 py-2.5">Hip (in)</th>
                <th className="px-3 py-2.5">Garment Length (in)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border font-mono text-xs">
              {rows.map((row) => (
                <tr key={row.size} className="hover:bg-brand-bg">
                  <td className="px-3 py-2.5 font-heading font-semibold text-brand-primary">
                    {row.size}
                  </td>
                  <td className="px-3 py-2.5">{row.chestIn}</td>
                  <td className="px-3 py-2.5">{row.waistIn}</td>
                  <td className="px-3 py-2.5">{row.hipIn}</td>
                  <td className="px-3 py-2.5">{row.lengthIn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/size-chart"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-secondary underline underline-offset-4"
          >
            View full measurement guide &amp; centimetre chart
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-full bg-brand-primary px-5 py-2 font-heading text-xs font-semibold text-white"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
