"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { Archive, ChevronDown, Loader2, Pencil, Plus, Upload, X } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { prepareImageForUpload } from "@/lib/client-image-upload";

export interface TaxonomyOption {
  id: string;
  name: string;
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string | null;
  fabricDetails?: string | null;
  careInstructions?: string | null;
  hsnCode?: string | null;
  basePrice: number;
  compareAtPrice?: number | null;
  gstRate?: number;
  status: string;
  variantCount: number;
  isCustomisable?: boolean;
  codAllowed?: boolean;
  isFeatured?: boolean;
  archivedAt: string | null;
}

export type AdminProductRow = ProductRow;

export function ProductsClient({
  initialProducts,
  categories = [],
  professions = [],
  canWrite,
  dbOffline,
}: {
  initialProducts: ProductRow[];
  categories?: TaxonomyOption[];
  professions?: TaxonomyOption[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [products, setProducts] = useState(initialProducts);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);

  // Essential fields
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [initialStock, setInitialStock] = useState("50");
  const [description, setDescription] = useState("");
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [isLive, setIsLive] = useState(true);

  // Optional extras (hidden inside collapsible "More Options")
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [gstRate, setGstRate] = useState("5");
  const [hsnCode, setHsnCode] = useState("6211");
  const [fabricDetails, setFabricDetails] = useState("");
  const [careInstructions, setCareInstructions] = useState("");
  const [selectedProfessions, setSelectedProfessions] = useState<string[]>([]);
  const [isCustomisable, setIsCustomisable] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function openCreateModal() {
    setEditing(null);
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setBasePrice("");
    setInitialStock("50");
    setDescription("");
    setUploadedUrls([]);
    setIsLive(true);
    setCompareAtPrice("");
    setGstRate("5");
    setHsnCode("6211");
    setFabricDetails("");
    setCareInstructions("");
    setSelectedProfessions([]);
    setIsCustomisable(false);
    setIsFeatured(false);
    setMessage(null);
    setModalOpen(true);
  }

  function openEditModal(row: ProductRow) {
    setEditing(row);
    setName(row.name);
    setCategoryId("");
    setBasePrice(String(row.basePrice));
    setInitialStock("");
    setDescription(row.description ?? row.shortDescription ?? "");
    setUploadedUrls([]);
    setIsLive(row.status === "PUBLISHED");
    setCompareAtPrice(row.compareAtPrice ? String(row.compareAtPrice) : "");
    setGstRate(String(row.gstRate ?? 5));
    setHsnCode(row.hsnCode ?? "6211");
    setFabricDetails(row.fabricDetails ?? "");
    setCareInstructions(row.careInstructions ?? "");
    setSelectedProfessions([]);
    setIsCustomisable(Boolean(row.isCustomisable));
    setIsFeatured(Boolean(row.isFeatured));
    setMessage(null);
    setModalOpen(true);
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter(
      (f) =>
        f.type.startsWith("image/") ||
        /\.(png|jpe?g|webp|avif|bmp|gif|heic|heif)$/i.test(f.name)
    );
    if (files.length === 0) return;

    setUploadingPhotos(true);
    setMessage(null);
    try {
      const nextUrls: string[] = [];
      for (const file of files) {
        const preparedFile = await prepareImageForUpload(file);
        const fd = new FormData();
        fd.append("kind", "product");
        fd.append("file", preparedFile);
        const res = await fetch("/api/admin/branding/upload", { method: "POST", body: fd });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.url) {
          throw new Error(json.error || `Could not upload ${file.name}`);
        }
        nextUrls.push(json.url);
      }
      setUploadedUrls((prev) => [...prev, ...nextUrls]);
    } catch (err) {
      setMessage({ type: "err", text: err instanceof Error ? err.message : "Upload failed" });
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!name.trim()) {
      setMessage({ type: "err", text: "Please enter a product name." });
      return;
    }
    const priceNum = Number(basePrice);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setMessage({ type: "err", text: "Please enter a valid price." });
      return;
    }

    setSaving(true);
    try {
      const cleanDesc = description.trim() || null;
      const basePayload = {
        name: name.trim(),
        shortDescription: cleanDesc ? cleanDesc.slice(0, 180) : null,
        description: cleanDesc,
        fabricDetails: fabricDetails.trim() || null,
        careInstructions: careInstructions.trim() || null,
        hsnCode: hsnCode.trim() || "6211",
        basePrice: priceNum,
        compareAtPrice: compareAtPrice.trim() ? Number(compareAtPrice) : null,
        gstRate: Number(gstRate) || 5,
        isCustomisable,
        isFeatured,
        status: isLive ? ("PUBLISHED" as const) : ("DRAFT" as const),
      };

      if (editing) {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(basePayload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage({ type: "err", text: json.error || "Could not save changes." });
          return;
        }
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editing.id
              ? {
                  ...p,
                  name: json.product.name,
                  slug: json.product.slug,
                  shortDescription: json.product.shortDescription ?? null,
                  description: json.product.description ?? null,
                  fabricDetails: json.product.fabricDetails ?? null,
                  careInstructions: json.product.careInstructions ?? null,
                  hsnCode: json.product.hsnCode ?? null,
                  basePrice: Number(json.product.basePrice),
                  compareAtPrice: json.product.compareAtPrice
                    ? Number(json.product.compareAtPrice)
                    : null,
                  gstRate: Number(json.product.gstRate),
                  isCustomisable: json.product.isCustomisable,
                  isFeatured: json.product.isFeatured,
                  status: json.product.status,
                }
              : p
          )
        );
        setModalOpen(false);
        setMessage({ type: "ok", text: `Updated "${json.product.name}".` });
      } else {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...basePayload,
            initialStock: Math.max(0, Math.floor(Number(initialStock) || 0)),
            ...(categoryId ? { categoryIds: [categoryId] } : {}),
            ...(selectedProfessions.length > 0 ? { professionIds: selectedProfessions } : {}),
            ...(uploadedUrls.length > 0
              ? {
                  images: uploadedUrls.map((url, idx) => ({
                    url,
                    altText: name.trim(),
                    isPrimary: idx === 0,
                    sortOrder: idx + 1,
                  })),
                }
              : {}),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage({ type: "err", text: json.error || "Could not add product." });
          return;
        }
        const created = json.product;
        setProducts((prev) => [
          {
            id: created.id,
            name: created.name,
            slug: created.slug,
            shortDescription: created.shortDescription ?? null,
            description: created.description ?? null,
            fabricDetails: created.fabricDetails ?? null,
            careInstructions: created.careInstructions ?? null,
            hsnCode: created.hsnCode ?? null,
            basePrice: Number(created.basePrice),
            compareAtPrice: created.compareAtPrice ? Number(created.compareAtPrice) : null,
            gstRate: Number(created.gstRate),
            isCustomisable: created.isCustomisable,
            isFeatured: created.isFeatured,
            status: created.status,
            variantCount: created.variants?.length ?? 1,
            archivedAt: null,
          },
          ...prev,
        ]);
        setModalOpen(false);
        setMessage({
          type: "ok",
          text: `"${created.name}" added! ID & SKU were generated automatically.`,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: string) {
    setMessage(null);
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setMessage({ type: "err", text: json.error || "Could not remove product." });
      return;
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: "ARCHIVED", archivedAt: new Date().toISOString() } : p
      )
    );
    setMessage({ type: "ok", text: "Product archived." });
  }

  const columns: DataTableColumn<ProductRow>[] = [
    {
      key: "name",
      label: "Product",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.name}</p>
          <p className="text-xs text-brand-muted">
            {r.variantCount} {r.variantCount === 1 ? "option" : "options"}
          </p>
        </div>
      ),
    },
    {
      key: "price",
      label: "Price",
      align: "right",
      render: (r) => (
        <span className="font-mono font-semibold text-brand-primary">
          ₹{Number(r.basePrice).toLocaleString("en-IN")}
        </span>
      ),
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
      key: "actions",
      label: "Actions",
      align: "right",
      render: (r) =>
        canWrite && !r.archivedAt ? (
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <Link
              href={`/admin/products/${encodeURIComponent(r.id)}`}
              className="inline-flex h-9 items-center rounded-lg border border-brand-primary bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
            >
              Photos &amp; Sizes
            </Link>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => openEditModal(r)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => handleArchive(r.id)}
              aria-label="Archive product"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "View only"}</span>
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
            Add a product in one simple form — ID, link &amp; SKU are created automatically.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Product
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-xl"
        title={editing ? "Edit Product" : "Add New Product"}
        subtitle="Fill in the details below. Product ID and SKU are generated automatically."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product Name */}
          <div>
            <label htmlFor="simple-prod-name" className="block text-sm font-semibold text-brand-primary">
              Product Name *
            </label>
            <input
              id="simple-prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Doctor Half Sleeve Apron"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            />
          </div>

          {/* Category (on create) */}
          {!editing && categories.length > 0 && (
            <div>
              <label htmlFor="simple-prod-cat" className="block text-sm font-semibold text-brand-primary">
                Category *
              </label>
              <select
                id="simple-prod-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Price + Stock side by side */}
          <div className={`grid gap-3 ${editing ? "grid-cols-1" : "grid-cols-2"}`}>
            <div>
              <label htmlFor="simple-prod-price" className="block text-sm font-semibold text-brand-primary">
                Price (₹) *
              </label>
              <input
                id="simple-prod-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="e.g. 550"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 font-mono text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              />
            </div>

            {!editing && (
              <div>
                <label htmlFor="simple-prod-stock" className="block text-sm font-semibold text-brand-primary">
                  Stock Quantity
                </label>
                <input
                  id="simple-prod-stock"
                  type="number"
                  min="0"
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  placeholder="50"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 font-mono text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Simple Multi-Photo Upload (on create) */}
          {!editing && (
            <div>
              <label className="block text-sm font-semibold text-brand-primary">
                Product Photos
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhotos}
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-border bg-brand-bg/60 px-4 text-sm font-semibold text-brand-primary transition hover:border-brand-primary hover:bg-brand-mint/30 disabled:opacity-60"
              >
                {uploadingPhotos ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading photos...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload Photos (1 or multiple)
                  </>
                )}
              </button>

              {uploadedUrls.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {uploadedUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative h-16 w-16 overflow-hidden rounded-lg border border-brand-border bg-white"
                    >
                      {/* eslint-disable-next-line @next/next/img-element */}
                      <img src={url} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setUploadedUrls((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove photo"
                        className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <label htmlFor="simple-prod-desc" className="block text-sm font-semibold text-brand-primary">
              Description (Optional)
            </label>
            <textarea
              id="simple-prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a short note about fabric, fit, or pockets..."
              className="mt-1 w-full rounded-xl border border-brand-border bg-white p-3 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            />
          </div>

          {/* Live / Hidden Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-brand-border bg-brand-bg/50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-brand-primary">Show on Website</p>
              <p className="text-xs text-brand-muted">
                {isLive ? "Visible to customers right away" : "Saved as hidden draft"}
              </p>
            </div>
            <input
              type="checkbox"
              checked={isLive}
              onChange={(e) => setIsLive(e.target.checked)}
              className="h-5 w-5 rounded border-brand-border accent-brand-primary"
            />
          </label>

          {/* Optional Advanced Fields (collapsed by default) */}
          <details className="rounded-xl border border-brand-border bg-white px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold uppercase tracking-wider text-brand-secondary">
              <span>More Options (MRP, GST, HSN, Fabric)</span>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </summary>

            <div className="mt-3 space-y-3 border-t border-brand-border/60 pt-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-brand-primary">MRP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-border px-3 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-primary">GST (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="28"
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-border px-3 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-primary">HSN Code</label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-border px-3 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-brand-primary">Fabric</label>
                  <input
                    type="text"
                    value={fabricDetails}
                    onChange={(e) => setFabricDetails(e.target.value)}
                    placeholder="e.g. 100% Pure Cotton"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-border px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-primary">Wash Care</label>
                  <input
                    type="text"
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    placeholder="e.g. Gentle machine wash"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-brand-border px-3 text-xs"
                  />
                </div>
              </div>

              {!editing && professions.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-brand-primary">For Profession</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {professions.map((prof) => {
                      const active = selectedProfessions.includes(prof.id);
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() =>
                            setSelectedProfessions((prev) =>
                              prev.includes(prof.id)
                                ? prev.filter((x) => x !== prof.id)
                                : [...prev, prof.id]
                            )
                          }
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? "border-brand-primary bg-brand-primary text-white"
                              : "border-brand-border bg-white text-brand-text hover:bg-brand-mint"
                          }`}
                        >
                          {prof.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-brand-primary">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isCustomisable}
                    onChange={(e) => setIsCustomisable(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand-primary"
                  />
                  Allow Custom Embroidery / Name
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand-primary"
                  />
                  Show on Homepage
                </label>
              </div>
            </div>
          </details>

          <div className="flex items-center justify-end gap-2.5 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary hover:bg-brand-bg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingPhotos}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : editing ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </AdminModal>

      <DataTable
        columns={columns}
        rows={products}
        getRowKey={(r) => r.id}
        emptyMessage="No products yet. Click 'Add Product' to add your first item."
      />
    </div>
  );
}
