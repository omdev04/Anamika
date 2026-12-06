"use client";

import { useState, type FormEvent } from "react";
import { Archive, Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface CategoryRow {
  id: string;
  kind: "CATEGORY" | "PROFESSION";
  name: string;
  slug: string;
  status: string;
  productCount: number;
  archivedAt: string | null;
}

export function CategoriesClient({
  initialRows,
  canWrite,
  dbOffline,
}: {
  initialRows: CategoryRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [rows, setRows] = useState(initialRows);
  const [kind, setKind] = useState<"CATEGORY" | "PROFESSION">("CATEGORY");
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, name }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to create entry");
      return;
    }
    const created = json.category ?? json.profession;
    setRows((prev) => [
      {
        id: created.id,
        kind,
        name: created.name,
        slug: created.slug,
        status: created.status,
        productCount: 0,
        archivedAt: null,
      },
      ...prev,
    ]);
    setName("");
    setMessage(`${kind === "CATEGORY" ? "Category" : "Profession"} "${created.name}" created.`);
  }

  async function handleArchive(id: string) {
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: "ARCHIVED", archivedAt: new Date().toISOString() } : r
      )
    );
    setMessage("Category archived.");
  }

  const columns: DataTableColumn<CategoryRow>[] = [
    {
      key: "name",
      label: "Name",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.name}</p>
          <p className="font-mono text-xs text-brand-muted">{r.slug}</p>
        </div>
      ),
    },
    { key: "kind", label: "Type", render: (r) => <span>{r.kind}</span> },
    { key: "count", label: "Products", align: "right", render: (r) => <span>{r.productCount}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status}</span> },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (r) =>
        canWrite && r.kind === "CATEGORY" && !r.archivedAt ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => handleArchive(r.id)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-brand-border px-3 text-xs font-semibold text-brand-primary"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "Active"}</span>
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
          className="flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-5 sm:flex-row sm:items-end"
        >
          <label className="block flex-1 text-xs font-semibold text-brand-primary">
            Type
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as "CATEGORY" | "PROFESSION")}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm"
            >
              <option value="CATEGORY">Category</option>
              <option value="PROFESSION">Profession</option>
            </select>
          </label>
          <label className="block flex-[2] text-xs font-semibold text-brand-primary">
            Name
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. OT Scrubs"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={dbOffline}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        getRowKey={(r) => `${r.kind}-${r.id}`}
        searchPlaceholder="Filter categories & professions..."
        searchMatcher={(r, q) => r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)}
      />
    </div>
  );
}
