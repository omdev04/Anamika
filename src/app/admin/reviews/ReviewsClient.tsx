"use client";

import { useState } from "react";
import { PublishStatus } from "@prisma/client";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface ReviewRow {
  id: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  status: PublishStatus;
  createdAt: string;
}

export function ReviewsClient({
  initialRows,
  canWrite,
  dbOffline,
}: {
  initialRows: ReviewRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [rows, setRows] = useState(initialRows);

  async function updateStatus(id: string, status: PublishStatus) {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) return;
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  const columns: DataTableColumn<ReviewRow>[] = [
    {
      key: "product",
      label: "Product",
      render: (r) => <span className="font-semibold text-brand-primary">{r.productName}</span>,
    },
    { key: "author", label: "Reviewer", render: (r) => <span>{r.authorName}</span> },
    { key: "rating", label: "Rating", align: "right", render: (r) => <span>{r.rating}/5</span> },
    { key: "comment", label: "Comment", render: (r) => <span className="text-xs">{r.comment}</span> },
    {
      key: "status",
      label: "Moderation",
      render: (r) =>
        canWrite ? (
          <select
            aria-label={`Moderation status for ${r.authorName}`}
            disabled={dbOffline}
            value={r.status}
            onChange={(e) => updateStatus(r.id, e.target.value as PublishStatus)}
            className="min-h-[44px] rounded-xl border border-brand-border bg-white px-2.5 text-xs font-semibold"
          >
            <option value="DRAFT">DRAFT</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
        ) : (
          <span>{r.status}</span>
        ),
    },
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      searchPlaceholder="Search reviews..."
      searchMatcher={(r, q) =>
        r.productName.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      }
      emptyMessage="No customer reviews submitted yet."
    />
  );
}
