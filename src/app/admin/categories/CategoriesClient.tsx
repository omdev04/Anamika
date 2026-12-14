"use client";

import { useState, type FormEvent } from "react";
import { Archive, Pencil, Plus } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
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
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [kind, setKind] = useState<"CATEGORY" | "PROFESSION">("CATEGORY");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function openCreateModal() {
    setEditing(null);
    setKind("CATEGORY");
    setName("");
    setStatus("PUBLISHED");
    setModalOpen(true);
  }

  function openEditModal(row: CategoryRow) {
    setEditing(row);
    setKind(row.kind);
    setName(row.name);
    setStatus(row.status === "DRAFT" ? "DRAFT" : "PUBLISHED");
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      if (editing) {
        const res = await fetch("/api/admin/categories", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: editing.id, kind: editing.kind, name, status }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage(json.error || "Failed to update entry");
          return;
        }
        const updated = json.category ?? json.profession;
        setRows((prev) =>
          prev.map((r) =>
            r.id === editing.id ? { ...r, name: updated.name, status: updated.status } : r
          )
        );
        setModalOpen(false);
        setMessage(`Updated "${updated.name}".`);
      } else {
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ kind, name, status }),
        });
        const json = await res.json().catch(() => ({}));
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
        setModalOpen(false);
        setMessage(`${kind === "CATEGORY" ? "Category" : "Profession"} "${created.name}" created.`);
      }
    } finally {
      setSaving(false);
    }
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
    { key: "kind", label: "Type", render: (r) => <span className="text-xs font-semibold">{r.kind}</span> },
    { key: "count", label: "Products", align: "right", render: (r) => <span>{r.productCount}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status}</span> },
    {
      key: "action",
      label: "Actions",
      align: "right",
      render: (r) =>
        canWrite && !r.archivedAt ? (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => openEditModal(r)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            {r.kind === "CATEGORY" && (
              <button
                type="button"
                disabled={dbOffline}
                onClick={() => handleArchive(r.id)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                Archive
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "Active"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm font-medium text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Organise storefront categories and healthcare profession collections.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Category / Profession
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.kind === "CATEGORY" ? "Category" : "Profession"}` : "Add Category or Profession"}
        subtitle="Enter a clear display name for storefront navigation."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && (
            <div>
              <label htmlFor="cat-kind" className="block text-sm font-semibold text-brand-primary">
                Collection Type *
              </label>
              <select
                id="cat-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as "CATEGORY" | "PROFESSION")}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              >
                <option value="CATEGORY">Product Category (e.g. Doctor Aprons)</option>
                <option value="PROFESSION">Profession Collection (e.g. Doctors)</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="cat-name" className="block text-sm font-semibold text-brand-primary">
              Display Name *
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. OT Scrubs"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cat-status" className="block text-sm font-semibold text-brand-primary">
              Visibility Status
            </label>
            <select
              id="cat-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "PUBLISHED" | "DRAFT")}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            >
              <option value="PUBLISHED">Published (Visible)</option>
              <option value="DRAFT">Draft (Hidden)</option>
            </select>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary hover:bg-brand-bg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Entry"}
            </button>
          </div>
        </form>
      </AdminModal>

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
