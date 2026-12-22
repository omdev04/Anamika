"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Archive, ImageIcon, Loader2, Pencil, Plus, Upload, X } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { prepareImageForUpload } from "@/lib/client-image-upload";

export interface CategoryRow {
  id: string;
  kind: "CATEGORY" | "PROFESSION";
  name: string;
  slug: string;
  imageUrl?: string | null;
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
  const [imageUrl, setImageUrl] = useState("");
  const [isLive, setIsLive] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function openCreateModal() {
    setEditing(null);
    setKind("CATEGORY");
    setName("");
    setImageUrl("");
    setIsLive(true);
    setMessage(null);
    setModalOpen(true);
  }

  function openEditModal(row: CategoryRow) {
    setEditing(row);
    setKind(row.kind);
    setName(row.name);
    setImageUrl(row.imageUrl ?? "");
    setIsLive(row.status !== "DRAFT");
    setMessage(null);
    setModalOpen(true);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !file.type.startsWith("image/") &&
      !/\.(png|jpe?g|webp|avif|bmp|gif|heic|heif)$/i.test(file.name)
    ) {
      setMessage({ type: "err", text: "Please select a valid image (PNG, JPG, WebP)." });
      return;
    }

    setUploadingImage(true);
    setMessage(null);
    try {
      const preparedFile = await prepareImageForUpload(file);
      const fd = new FormData();
      fd.append("kind", "product");
      fd.append("file", preparedFile);
      const res = await fetch("/api/admin/branding/upload", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        throw new Error(json.error || "Could not upload image.");
      }
      setImageUrl(json.url);
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Image upload failed.",
      });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setMessage(null);
    setSaving(true);
    const status = isLive ? "PUBLISHED" : "DRAFT";
    const normalizedImageUrl = imageUrl.trim() || null;

    try {
      if (editing) {
        const res = await fetch("/api/admin/categories", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            id: editing.id,
            kind: editing.kind,
            name: name.trim(),
            imageUrl: normalizedImageUrl,
            status,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage({ type: "err", text: json.error || "Could not update." });
          return;
        }
        const updated = json.category ?? json.profession;
        setRows((prev) =>
          prev.map((r) =>
            r.id === editing.id
              ? {
                  ...r,
                  name: updated.name,
                  imageUrl: updated.imageUrl ?? null,
                  status: updated.status,
                }
              : r
          )
        );
        setModalOpen(false);
        setMessage({ type: "ok", text: `Updated "${updated.name}".` });
      } else {
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            kind,
            name: name.trim(),
            imageUrl: normalizedImageUrl,
            status,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage({ type: "err", text: json.error || "Could not add." });
          return;
        }
        const created = json.category ?? json.profession;
        setRows((prev) => [
          {
            id: created.id,
            kind,
            name: created.name,
            slug: created.slug,
            imageUrl: created.imageUrl ?? null,
            status: created.status,
            productCount: 0,
            archivedAt: null,
          },
          ...prev,
        ]);
        setModalOpen(false);
        setMessage({ type: "ok", text: `"${created.name}" added automatically.` });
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
    setMessage({ type: "ok", text: "Category removed." });
  }

  const columns: DataTableColumn<CategoryRow>[] = [
    {
      key: "name",
      label: "Name",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={r.imageUrl}
              alt={r.name}
              className="h-10 w-10 shrink-0 rounded-lg border border-brand-border bg-brand-bg object-contain p-0.5"
            />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-brand-border bg-brand-bg text-brand-muted">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
          <p className="font-semibold text-brand-primary">{r.name}</p>
        </div>
      ),
    },
    {
      key: "kind",
      label: "Type",
      render: (r) => (
        <span className="rounded-full bg-brand-bg px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
          {r.kind === "CATEGORY" ? "Category" : "Profession"}
        </span>
      ),
    },
    {
      key: "count",
      label: "Products",
      align: "right",
      render: (r) => <span className="font-mono">{r.productCount}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            r.archivedAt
              ? "bg-slate-100 text-slate-600"
              : r.status === "PUBLISHED"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-amber-50 text-amber-800"
          }`}
        >
          {r.archivedAt ? "Archived" : r.status === "PUBLISHED" ? "Live" : "Hidden"}
        </span>
      ),
    },
    {
      key: "action",
      label: "Actions",
      align: "right",
      render: (r) =>
        canWrite && !r.archivedAt ? (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => openEditModal(r)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            {r.kind === "CATEGORY" && (
              <button
                type="button"
                disabled={dbOffline}
                onClick={() => handleArchive(r.id)}
                aria-label="Archive category"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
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
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            message.type === "err"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          {message.text}
        </div>
      )}

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Add a name and upload its front-page designer photo — link &amp; ID are auto-generated.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Category
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-md"
        title={editing ? "Edit Category" : "Add Category or Profession"}
        subtitle="Simple one-step form. Link ID is generated automatically."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setKind("CATEGORY")}
                className={`min-h-[42px] rounded-xl border text-xs font-bold transition ${
                  kind === "CATEGORY"
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-brand-border bg-white text-brand-primary"
                }`}
              >
                Category
              </button>
              <button
                type="button"
                onClick={() => setKind("PROFESSION")}
                className={`min-h-[42px] rounded-xl border text-xs font-bold transition ${
                  kind === "PROFESSION"
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-brand-border bg-white text-brand-primary"
                }`}
              >
                Profession
              </button>
            </div>
          )}

          <div>
            <label htmlFor="simple-cat-name" className="block text-sm font-semibold text-brand-primary">
              Name *
            </label>
            <input
              id="simple-cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === "CATEGORY" ? "e.g. Doctor Aprons" : "e.g. Dentists"}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            />
          </div>

          {/* Front-page Designer Image Upload */}
          <div>
            <label className="block text-sm font-semibold text-brand-primary">
              Category Photo (Front Page)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />

            {imageUrl ? (
              <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-brand-border bg-brand-bg/50 p-2.5">
                {/* eslint-disable-next-line @next/next/img-element */}
                <img
                  src={imageUrl}
                  alt={name || "Category preview"}
                  className="h-20 w-16 shrink-0 rounded-lg border border-brand-border bg-white object-contain p-1"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand-primary bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Change Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="ml-2 inline-flex h-9 items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-border bg-brand-bg/60 px-4 text-sm font-semibold text-brand-primary transition hover:border-brand-primary hover:bg-brand-mint/30 disabled:opacity-60"
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading photo...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload Photo
                  </>
                )}
              </button>
            )}
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-brand-border bg-brand-bg/50 px-4 py-3">
            <span className="text-sm font-semibold text-brand-primary">Show on Website</span>
            <input
              type="checkbox"
              checked={isLive}
              onChange={(e) => setIsLive(e.target.checked)}
              className="h-5 w-5 rounded border-brand-border accent-brand-primary"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] rounded-xl border border-brand-border bg-white px-4 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : editing ? "Save" : "Add"}
            </button>
          </div>
        </form>
      </AdminModal>

      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        emptyMessage="No categories yet. Click 'Add Category' to create one."
      />
    </div>
  );
}
