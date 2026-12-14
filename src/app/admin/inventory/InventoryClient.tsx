"use client";

import { useState, type FormEvent } from "react";
import { SlidersHorizontal } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface InventoryRow {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  variantTitle: string;
  quantityOnHand: number;
  reservedQuantity: number;
  lowStockThreshold: number;
}

export function InventoryClient({
  initialRows,
  canWrite,
  dbOffline,
}: {
  initialRows: InventoryRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [rows, setRows] = useState(initialRows);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(initialRows[0]?.variantId ?? "");
  const [delta, setDelta] = useState("10");
  const [reason, setReason] = useState("Manual stock replenishment");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function openAdjustModal(variantId?: string) {
    setSelectedVariantId(variantId ?? rows[0]?.variantId ?? "");
    setDelta("10");
    setReason("Manual stock replenishment");
    setModalOpen(true);
  }

  async function handleAdjust(e: FormEvent) {
    e.preventDefault();
    if (!selectedVariantId) return;
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariantId,
          quantityDelta: Number(delta),
          type: Number(delta) >= 0 ? "RESTOCK" : "ADJUSTMENT",
          reason,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Inventory update failed");
        return;
      }
      setRows((prev) =>
        prev.map((r) =>
          r.variantId === selectedVariantId
            ? { ...r, quantityOnHand: json.inventory.quantityOnHand }
            : r
        )
      );
      setModalOpen(false);
      setMessage("Stock updated and movement logged.");
    } finally {
      setSaving(false);
    }
  }

  const columns: DataTableColumn<InventoryRow>[] = [
    { key: "sku", label: "SKU", render: (r) => <span className="font-mono font-semibold">{r.sku}</span> },
    {
      key: "product",
      label: "Product / Variant",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.productName}</p>
          <p className="text-xs text-brand-muted">{r.variantTitle}</p>
        </div>
      ),
    },
    { key: "onHand", label: "On Hand", align: "right", render: (r) => <span>{r.quantityOnHand}</span> },
    { key: "reserved", label: "Reserved", align: "right", render: (r) => <span>{r.reservedQuantity}</span> },
    {
      key: "available",
      label: "Available",
      align: "right",
      render: (r) => {
        const avail = Math.max(0, r.quantityOnHand - r.reservedQuantity);
        const low = avail <= r.lowStockThreshold;
        return (
          <span className={low ? "font-bold text-red-700" : "font-semibold text-emerald-700"}>
            {avail} {low ? "(Low)" : ""}
          </span>
        );
      },
    },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (r) =>
        canWrite ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => openAdjustModal(r.variantId)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Adjust
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm font-medium text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Click <strong>Adjust</strong> on any variant row or use the button to add/remove stock.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => openAdjustModal()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Adjust Stock
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Adjust Variant Stock"
        subtitle="Use a positive number (e.g. 20) to add stock, or negative (e.g. -5) to deduct."
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label htmlFor="inv-variant" className="block text-sm font-semibold text-brand-primary">
              Select Product Variant (SKU) *
            </label>
            <select
              id="inv-variant"
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            >
              {rows.map((r) => (
                <option key={r.variantId} value={r.variantId}>
                  {r.sku} — {r.productName} ({r.variantTitle})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="inv-delta" className="block text-sm font-semibold text-brand-primary">
              Quantity Change (+ / -) *
            </label>
            <input
              id="inv-delta"
              type="number"
              required
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              placeholder="e.g. 10 or -2"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="inv-reason" className="block text-sm font-semibold text-brand-primary">
              Reason / Note
            </label>
            <input
              id="inv-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. New factory batch received"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Updating..." : "Update Stock"}
            </button>
          </div>
        </form>
      </AdminModal>

      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search SKU or product..."
        searchMatcher={(r, q) =>
          r.sku.toLowerCase().includes(q) || r.productName.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
