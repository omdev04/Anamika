"use client";

import { useState, type FormEvent } from "react";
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
  const [selectedVariantId, setSelectedVariantId] = useState(initialRows[0]?.variantId ?? "");
  const [delta, setDelta] = useState("10");
  const [reason, setReason] = useState("Manual stock replenishment");
  const [message, setMessage] = useState<string | null>(null);

  async function handleAdjust(e: FormEvent) {
    e.preventDefault();
    if (!selectedVariantId) return;
    setMessage(null);
    const numDelta = Number.parseInt(delta, 10);
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        variantId: selectedVariantId,
        quantityDelta: numDelta,
        type: numDelta >= 0 ? "RESTOCK" : "ADJUSTMENT",
        reason,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Stock adjustment failed");
      return;
    }
    setRows((prev) =>
      prev.map((r) =>
        r.variantId === selectedVariantId
          ? { ...r, quantityOnHand: json.inventory.quantityOnHand }
          : r
      )
    );
    setMessage("Stock updated and movement logged.");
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
  ];

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && rows.length > 0 && (
        <form
          onSubmit={handleAdjust}
          className="rounded-2xl border border-brand-border bg-white p-5"
        >
          <h2 className="font-heading text-base font-bold text-brand-primary">
            Adjust Variant Stock
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-3 text-sm"
            >
              {rows.map((r) => (
                <option key={r.variantId} value={r.variantId}>
                  {r.sku} — {r.variantTitle}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              placeholder="+10 or -2"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Adjustment reason"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <button
              type="submit"
              disabled={dbOffline}
              className="min-h-[44px] rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              Apply Stock Delta
            </button>
          </div>
        </form>
      )}

      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search SKU or product..."
        searchMatcher={(r, q) =>
          r.sku.toLowerCase().includes(q) ||
          r.productName.toLowerCase().includes(q) ||
          r.variantTitle.toLowerCase().includes(q)
        }
        emptyMessage="No inventory records found."
      />
    </div>
  );
}
