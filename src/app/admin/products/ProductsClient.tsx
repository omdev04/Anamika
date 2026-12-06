"use client";

import { useState, type FormEvent } from "react";
import { Archive, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  status: string;
  variantCount: number;
  isCustomisable: boolean;
  codAllowed: boolean;
  archivedAt: string | null;
}

export function ProductsClient({
  initialProducts,
  canWrite,
  dbOffline,
}: {
  initialProducts: AdminProductRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [name, setName] = useState("");
  const [basePrice, setBasePrice] = useState("899");
  const [gstRate, setGstRate] = useState("5");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          basePrice: Number(basePrice),
          gstRate: Number(gstRate),
          status,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Could not create product");
        return;
      }
      setProducts((prev) => [
        {
          id: json.product.id,
          name: json.product.name,
          slug: json.product.slug,
          basePrice: Number(json.product.basePrice),
          status: json.product.status,
          variantCount: 0,
          isCustomisable: Boolean(json.product.isCustomisable),
          codAllowed: Boolean(json.product.codAllowed),
          archivedAt: null,
        },
        ...prev,
      ]);
      setName("");
      setMessage(`Product "${json.product.name}" created.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: string) {
    setMessage(null);
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage(json.error || "Failed to archive product");
      return;
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: "ARCHIVED", archivedAt: new Date().toISOString() } : p
      )
    );
    setMessage("Product archived (soft-deleted) while preserving historical order items.");
  }

  const columns: DataTableColumn<AdminProductRow>[] = [
    {
      key: "name",
      label: "Product",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.name}</p>
          <p className="font-mono text-xs text-brand-muted">{r.slug}</p>
        </div>
      ),
    },
    {
      key: "basePrice",
      label: "Base Price",
      align: "right",
      render: (r) => <span className="font-mono">INR {r.basePrice.toFixed(2)}</span>,
    },
    {
      key: "variants",
      label: "Variants",
      align: "right",
      render: (r) => <span>{r.variantCount}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className="inline-flex rounded-full bg-brand-mint px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
          {r.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Action",
      align: "right",
      render: (r) =>
        canWrite && !r.archivedAt ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => handleArchive(r.id)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-brand-border px-3 text-xs font-semibold text-brand-primary hover:bg-red-50 disabled:opacity-50"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "View"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-brand-border bg-white p-5"
        >
          <h2 className="font-heading text-base font-bold text-brand-primary">Add New Product</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-semibold text-brand-primary">
              Product Name
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Executive Lab Coat"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Base Price (INR)
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              GST Rate (%)
              <input
                type="number"
                step="0.01"
                min="0"
                max="28"
                value={gstRate}
                onChange={(e) => setGstRate(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Initial Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
              </select>
            </label>
          </div>
          <div className="mt-4">
            <button
              type="submit"
              disabled={dbOffline || saving}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? "Creating..." : "Create Product"}
            </button>
          </div>
        </form>
      )}

      <DataTable
        rows={products}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search products or slugs..."
        searchMatcher={(r, q) =>
          r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
        }
        emptyMessage="No products found."
      />
    </div>
  );
}
