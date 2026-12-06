"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface PaymentRow {
  id: string;
  orderNumber: string;
  provider: string;
  providerPaymentId: string | null;
  amount: number;
  status: string;
  createdAt: string;
}

export function PaymentsClient({
  initialPayments,
  canRefund,
  dbOffline,
}: {
  initialPayments: PaymentRow[];
  canRefund: boolean;
  dbOffline: boolean;
}) {
  const [payments, setPayments] = useState(initialPayments);
  const [message, setMessage] = useState<string | null>(null);

  async function handleRefund(row: PaymentRow) {
    setMessage(null);
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        paymentId: row.id,
        amount: row.amount,
        reason: "Admin initiated refund",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Refund failed");
      return;
    }
    setPayments((prev) =>
      prev.map((p) => (p.id === row.id ? { ...p, status: "REFUNDED" } : p))
    );
    setMessage(`Refund processed for ${row.orderNumber}.`);
  }

  const columns: DataTableColumn<PaymentRow>[] = [
    { key: "order", label: "Order #", render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span> },
    { key: "provider", label: "Provider", render: (r) => <span>{r.provider}</span> },
    {
      key: "pid",
      label: "Payment ID",
      render: (r) => <span className="font-mono text-xs">{r.providerPaymentId ?? "—"}</span>,
    },
    { key: "amount", label: "Amount", align: "right", render: (r) => <span>INR {r.amount.toFixed(2)}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status}</span> },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (r) =>
        canRefund && r.status === "PAID" ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => handleRefund(r)}
            className="min-h-[44px] rounded-full border border-brand-border px-3 text-xs font-semibold text-brand-primary"
          >
            Refund
          </button>
        ) : (
          <span className="text-xs text-brand-muted">—</span>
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
        rows={payments}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search order # or payment ID..."
        searchMatcher={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) ||
          (r.providerPaymentId ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No payments recorded."
      />
    </div>
  );
}
