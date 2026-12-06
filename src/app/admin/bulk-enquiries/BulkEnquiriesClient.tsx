"use client";

import { useState } from "react";
import { EnquiryStatus } from "@prisma/client";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface BulkEnquiryRow {
  id: string;
  organisationName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string | null;
  estimatedQty: number;
  productInterest: string;
  status: EnquiryStatus;
  createdAt: string;
}

const ENQUIRY_STATUSES: EnquiryStatus[] = ["NEW", "IN_REVIEW", "QUOTED", "WON", "CLOSED"];

export function BulkEnquiriesClient({
  initialRows,
  canWrite,
  dbOffline,
}: {
  initialRows: BulkEnquiryRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [rows, setRows] = useState(initialRows);
  const [message, setMessage] = useState<string | null>(null);

  async function handleStatusChange(id: string, status: EnquiryStatus) {
    setMessage(null);
    const res = await fetch("/api/admin/bulk-enquiries", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      setMessage("Failed to update enquiry status");
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    setMessage(`Enquiry updated to ${status}.`);
  }

  const columns: DataTableColumn<BulkEnquiryRow>[] = [
    {
      key: "org",
      label: "Organisation",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.organisationName}</p>
          <p className="text-xs text-brand-muted">
            {r.contactName} • {r.city ?? "India"}
          </p>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      render: (r) => (
        <div className="text-xs">
          <p>{r.email}</p>
          <p className="text-brand-muted">{r.phone}</p>
        </div>
      ),
    },
    { key: "qty", label: "Est. Qty", align: "right", render: (r) => <span>{r.estimatedQty}</span> },
    {
      key: "interest",
      label: "Products",
      render: (r) => <span className="text-xs">{r.productInterest}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) =>
        canWrite ? (
          <select
            aria-label={`Status for ${r.organisationName}`}
            disabled={dbOffline}
            value={r.status}
            onChange={(e) => handleStatusChange(r.id, e.target.value as EnquiryStatus)}
            className="min-h-[44px] rounded-xl border border-brand-border bg-white px-2.5 text-xs font-semibold"
          >
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        ) : (
          <span>{r.status}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search organisation, contact, or city..."
        searchMatcher={(r, q) =>
          r.organisationName.toLowerCase().includes(q) ||
          r.contactName.toLowerCase().includes(q) ||
          (r.city ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No bulk enquiries submitted yet."
      />
    </div>
  );
}
