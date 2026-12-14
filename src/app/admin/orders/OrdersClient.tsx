"use client";

import { useState, type FormEvent } from "react";
import { OrderStatus } from "@prisma/client";
import { FileText, Truck } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { AdminModal } from "@/components/admin/AdminModal";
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
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [message, setMessage] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [shipOrder, setShipOrder] = useState<AdminOrderRow | null>(null);
  const [courierName, setCourierName] = useState("Delhivery");
  const [awb, setAwb] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [shippingBusy, setShippingBusy] = useState(false);

  async function handleBookShipment(e: FormEvent) {
    e.preventDefault();
    if (!shipOrder) return;
    setShippingBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_SHIPMENT",
          orderId: shipOrder.id,
          courierName: courierName.trim(),
          awb: awb.trim(),
          trackingUrl: trackingUrl.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Failed to book shipment.");
        return;
      }
      setMessage(`Shipment booked for ${shipOrder.orderNumber} (AWB: ${awb.trim()}).`);
      setShipOrder(null);
      setAwb("");
      setTrackingUrl("");
    } catch {
      setMessage("Network error while booking shipment.");
    } finally {
      setShippingBusy(false);
    }
  }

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

  function formatStatus(st: string) {
    return st
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const filteredOrders =
    statusFilter === "ALL"
      ? orders
      : orders.filter((o) => o.orderStatus === statusFilter);

  const columns: DataTableColumn<AdminOrderRow>[] = [
    {
      key: "orderNumber",
      label: "Order #",
      render: (r) => (
        <div className="whitespace-nowrap">
          <p className="font-mono text-xs font-bold text-brand-primary">{r.orderNumber}</p>
          <p className="mt-0.5 text-[11px] text-brand-muted">
            {new Date(r.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (r) => (
        <div className="min-w-[140px]">
          <p className="truncate font-semibold text-brand-primary">{r.customerName}</p>
          {r.customerEmail && r.customerEmail !== r.customerName && (
            <p className="truncate text-xs text-brand-muted">{r.customerEmail}</p>
          )}
        </div>
      ),
    },
    {
      key: "payment",
      label: "Payment",
      render: (r) => (
        <span className="inline-flex whitespace-nowrap rounded-full border border-brand-border bg-brand-bg px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
          {formatStatus(r.paymentMethod)} • {formatStatus(r.paymentStatus)}
        </span>
      ),
    },
    {
      key: "total",
      label: "Total",
      align: "right",
      render: (r) => (
        <span className="whitespace-nowrap font-mono text-sm font-bold text-brand-primary">
          ₹{r.grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => {
        const nextOptions = ALLOWED_ORDER_TRANSITIONS[r.orderStatus] ?? [];
        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="rounded-full bg-brand-mint px-2.5 py-1 text-[11px] font-semibold text-brand-primary">
              {formatStatus(r.orderStatus)}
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
                className="min-h-[34px] rounded-lg border border-brand-border bg-white px-2 text-xs font-semibold text-brand-primary"
              >
                <option value="" disabled>
                  Update...
                </option>
                {nextOptions.map((st) => (
                  <option key={st} value={st}>
                    {formatStatus(st)}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
          <a
            href={`/api/admin/orders/${encodeURIComponent(r.id)}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 text-xs font-semibold text-brand-primary transition hover:bg-brand-bg"
            title="Print / Download Invoice PDF"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Invoice</span>
          </a>
          {canWrite && (
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => {
                setShipOrder(r);
                setAwb(`NP-${r.orderNumber.replace(/[^A-Z0-9]/gi, "").slice(-8)}`);
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-brand-primary bg-white px-2.5 text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white disabled:opacity-50"
              title="Book Shipment in NimbusPost"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ship</span>
            </button>
          )}
        </div>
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
        rows={filteredOrders}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search order #, customer name or email..."
        searchMatcher={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.customerEmail.toLowerCase().includes(q)
        }
        toolbarExtra={
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "CONFIRMED", "PROCESSING", "READY_TO_SHIP", "SHIPPED", "DELIVERED"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold transition ${
                    statusFilter === st
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:bg-brand-bg"
                  }`}
                >
                  {st === "ALL" ? "All Orders" : formatStatus(st)}
                </button>
              )
            )}
          </div>
        }
        emptyMessage="No orders found."
      />

      <AdminModal
        open={Boolean(shipOrder)}
        onClose={() => setShipOrder(null)}
        title={`Book NimbusPost Shipment${shipOrder ? ` — ${shipOrder.orderNumber}` : ""}`}
        subtitle="Create a shipment and share tracking details with the customer."
      >
        <form onSubmit={handleBookShipment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-brand-primary">Courier Partner *</label>
            <input
              type="text"
              required
              value={courierName}
              onChange={(e) => setCourierName(e.target.value)}
              placeholder="Delhivery / BlueDart / Xpressbees"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-primary">AWB / Tracking Number *</label>
            <input
              type="text"
              required
              value={awb}
              onChange={(e) => setAwb(e.target.value)}
              placeholder="NimbusPost AWB number"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-brand-primary">Tracking URL (Optional)</label>
            <input
              type="url"
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
              placeholder="https://ship.nimbuspost.com/track/..."
              className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShipOrder(null)}
              className="min-h-[40px] rounded-full border border-brand-border px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={shippingBusy}
              className="min-h-[40px] rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-60"
            >
              {shippingBusy ? "Booking..." : "Create Shipment"}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
