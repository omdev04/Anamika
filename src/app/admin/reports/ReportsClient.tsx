"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { REPORT_TYPES, type ReportPayload, type ReportType } from "@/modules/reports/constants";

const REPORT_LABELS: Record<ReportType, string> = {
  sales: "Sales & GST",
  orders: "Orders",
  products: "Products & SKUs",
  inventory: "Inventory",
  payments: "Payments",
  shipping: "Shipping & AWB",
  bulk: "Bulk Enquiries",
};

export function ReportsClient({
  initialReport,
  dbOffline,
}: {
  initialReport: ReportPayload;
  dbOffline: boolean;
}) {
  const [report, setReport] = useState<ReportPayload>(initialReport);
  const [selectedType, setSelectedType] = useState<ReportType>(initialReport.type);
  const [loading, setLoading] = useState(false);

  async function loadReport(type: ReportType) {
    setSelectedType(type);
    if (dbOffline) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/reports?type=${type}`, { cache: "no-store" });
      if (res.ok) {
        setReport((await res.json()) as ReportPayload);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {REPORT_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => loadReport(type)}
              className={`min-h-[44px] rounded-full px-4 text-xs font-semibold transition ${
                selectedType === type
                  ? "bg-brand-primary text-white"
                  : "border border-brand-border bg-white text-brand-primary hover:bg-brand-mint"
              }`}
            >
              {REPORT_LABELS[type]}
            </button>
          ))}
        </div>

        <a
          href={`/api/admin/reports/export?type=${selectedType}`}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      {report.summary.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {report.summary.map((s) => (
            <div key={s.label} className="rounded-2xl border border-brand-border bg-white p-4">
              <p className="text-xs text-brand-muted">{s.label}</p>
              <p className="mt-1 font-heading text-xl font-bold text-brand-primary">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-brand-border bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-brand-primary">{report.title}</h2>
          {loading && <span className="text-xs text-brand-muted">Refreshing...</span>}
        </div>

        {report.rows.length === 0 ? (
          <p className="text-sm text-brand-muted">No data available for this report period.</p>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-brand-border bg-brand-mint/50 text-xs uppercase text-brand-primary">
                <tr>
                  {report.columns.map((col) => (
                    <th key={col.key} className="whitespace-nowrap px-3 py-2.5 font-heading">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {report.rows.map((row, idx) => (
                  <tr key={idx}>
                    {report.columns.map((col) => (
                      <td key={col.key} className="whitespace-nowrap px-3 py-2.5 text-xs">
                        {String(row[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
