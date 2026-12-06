"use client";

import { useState } from "react";
import { OrderStatus } from "@prisma/client";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { ALLOWED_ORDER_TRANSITIONS } from "@/modules/orders/transitions";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  orderStatus: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  grandTotal: number;
  itemCount: number;
  hasCustomisation: boolean;
  createdAt: string;
}

export function OrdersClient({
  initialOrders,
  canWrite,
  dbOffline,
}: {
  initialOrders: AdminOrderRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [message, setMessage] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleTransition(orderId: string, nextStatus: OrderStatus) {
    setUpdatingId(orderId);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Status transition failed");
        return;
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus: nextStatus } : o))
      );
      setMessage(`Order updated to ${nextStatus}.`);
    } finally {
      setUpdatingId(null);
    }
  }

  const columns: DataTableColumn<AdminOrderRow>[] = [
    {
      key: "orderNumber",
      label: "Order #",
      render: (r) => (
        <div>
          <p className="font-mono font-bold text-brand-primary">{r.orderNumber}</p>
          <p className="text-xs text-brand-muted">
            {new Date(r.createdAt).toLocaleDateString("en-IN")}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.customerName}</p>
          <p className="text-xs text-brand-muted">{r.customerEmail}</p>
        </div>
      ),
    },
    {
      key: "payment",
      label: "Payment",
      render: (r) => (
        <span className="text-xs">
          {r.paymentMethod} • {r.paymentStatus}
        </span>
      ),
    },
    {
      key: "total",
      label: "Grand Total",
      align: "right",
      render: (r) => <span className="font-mono font-semibold">INR {r.grandTotal.toFixed(2)}</span>,
    },
    {
      key: "status",
      label: "Status & Transition",
      render: (r) => {
        const nextOptions = ALLOWED_ORDER_TRANSITIONS[r.orderStatus] ?? [];
        return (
          <div className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
            <span className="rounded-full bg-brand-mint px-2.5 py-1 text-xs font-semibold text-brand-primary">
              {r.orderStatus}
            </span>
            {canWrite && nextOptions.length > 0 && (
              <select
                aria-label={`Transition order ${r.orderNumber}`}
                disabled={dbOffline || updatingId === r.id}
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value as OrderStatus;
                  if (val) handleTransition(r.id, val);
                  e.target.value = "";
                }}
                className="min-h-[44px] rounded-xl border border-brand-border bg-white px-2.5 text-xs font-semibold"
              >
                <option value="" disabled>
                  Move to...
                </option>
                {nextOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      },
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
        rows={orders}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search order #, customer name or email..."
        searchMatcher={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.customerEmail.toLowerCase().includes(q)
        }
        emptyMessage="No orders found."
      />
    </div>
  );
}
