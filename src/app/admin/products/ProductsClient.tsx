"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Archive, Pencil, Plus, Upload } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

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

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [fabricDetails, setFabricDetails] = useState("");
  const [careInstructions, setCareInstructions] = useState("");
  const [basePrice, setBasePrice] = useState("750");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [gstRate, setGstRate] = useState("5");
  const [hsnCode, setHsnCode] = useState("6211");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedProfessions, setSelectedProfessions] = useState<string[]>([]);
  const [isCustomisable, setIsCustomisable] = useState(false);
  const [codAllowed, setCodAllowed] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function openCreateModal() {
    setEditing(null);
    setName("");
    setSlug("");
    setShortDescription("");
    setDescription("");
    setFabricDetails("");
    setCareInstructions("");
    setBasePrice("750");
    setCompareAtPrice("");
    setGstRate("5");
    setHsnCode("6211");
    setImageUrl("");
    setSelectedCategories([]);
    setSelectedProfessions([]);
    setIsCustomisable(false);
    setCodAllowed(true);
    setIsFeatured(false);
    setStatus("PUBLISHED");
    setModalOpen(true);
  }

  function openEditModal(row: ProductRow) {
    setEditing(row);
    setName(row.name);
    setSlug(row.slug);
    setShortDescription(row.shortDescription ?? "");
    setDescription(row.description ?? "");
    setFabricDetails(row.fabricDetails ?? "");
    setCareInstructions(row.careInstructions ?? "");
    setBasePrice(String(row.basePrice));
    setCompareAtPrice(row.compareAtPrice ? String(row.compareAtPrice) : "");
    setGstRate(String(row.gstRate ?? 5));
    setHsnCode(row.hsnCode ?? "6211");
    setImageUrl("");
    setSelectedCategories([]);
    setSelectedProfessions([]);
    setIsCustomisable(Boolean(row.isCustomisable));
    setCodAllowed(row.codAllowed ?? true);
    setIsFeatured(Boolean(row.isFeatured));
    setStatus(row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
    setModalOpen(true);
  }

  function toggleSelection(id: string, list: string[], setter: (next: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleProductImageUpload(file: File) {
    setUploadingImage(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("kind", "product");
      fd.append("file", file);
      const res = await fetch("/api/admin/branding/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Failed to upload product image");
        return;
      }
      setImageUrl(json.url);
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        shortDescription: shortDescription.trim() || null,
        description: description.trim() || null,
        fabricDetails: fabricDetails.trim() || null,
        careInstructions: careInstructions.trim() || null,
        hsnCode: hsnCode.trim() || null,
        basePrice: Number(basePrice),
        compareAtPrice: compareAtPrice.trim() ? Number(compareAtPrice) : null,
        gstRate: Number(gstRate),
        isCustomisable,
        codAllowed,
        isFeatured,
        status,
      };

      if (editing) {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage(json.error || "Failed to update product");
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
                  compareAtPrice: json.product.compareAtPrice ? Number(json.product.compareAtPrice) : null,
                  gstRate: Number(json.product.gstRate),
                  isCustomisable: json.product.isCustomisable,
                  codAllowed: json.product.codAllowed,
                  isFeatured: json.product.isFeatured,
                  status: json.product.status,
                }
              : p
          )
        );
        setModalOpen(false);
        setMessage(`Updated "${json.product.name}".`);
      } else {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...payload,
            ...(selectedCategories.length > 0 ? { categoryIds: selectedCategories } : {}),
            ...(selectedProfessions.length > 0 ? { professionIds: selectedProfessions } : {}),
            ...(imageUrl.trim()
              ? { images: [{ url: imageUrl.trim(), altText: name.trim(), isPrimary: true, sortOrder: 0 }] }
              : {}),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage(json.error || "Failed to create product");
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
            codAllowed: created.codAllowed,
            isFeatured: created.isFeatured,
            status: created.status,
            variantCount: created.variants?.length ?? 0,
            archivedAt: null,
          },
          ...prev,
        ]);
        setModalOpen(false);
        setMessage(`Created product "${created.name}".`);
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
      setMessage(json.error || "Failed to archive product");
      return;
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: "ARCHIVED", archivedAt: new Date().toISOString() } : p
      )
    );
    setMessage("Product archived.");
  }

  const columns: DataTableColumn<ProductRow>[] = [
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
      render: (r) => <span className="font-mono">₹{r.basePrice.toFixed(2)}</span>,
    },
    {
      key: "gstRate",
      label: "GST",
      align: "right",
      render: (r) => <span className="font-mono">{r.gstRate ?? 5}%</span>,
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
        <span
          className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${
            r.status === "PUBLISHED"
              ? "bg-emerald-100 text-emerald-800"
              : r.status === "ARCHIVED"
                ? "bg-slate-200 text-slate-700"
                : "bg-amber-100 text-amber-800"
          }`}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (r) =>
        canWrite && !r.archivedAt ? (
          <div className="inline-flex items-center gap-2">
            <Link
              href={`/admin/products/${encodeURIComponent(r.id)}`}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-brand-primary bg-white px-3 text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
            >
              Variants &amp; Photos
            </Link>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => openEditModal(r)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary transition hover:bg-brand-mint disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => handleArchive(r.id)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Archive
            </button>
          </div>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "Read-only"}</span>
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
            Manage product pricing, GST rate, publishing status, or add new garments.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add New Product
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-3xl"
        title={editing ? `Edit Product: ${editing.name}` : "Add New Product"}
        subtitle="Configure product details, pricing, GST/HSN tax, categories, fabric & image."
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Section 1: Basic Details */}
          <div className="space-y-3 rounded-xl border border-brand-border bg-brand-bg/50 p-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              1. Basic Information
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-name" className="block text-sm font-semibold text-brand-primary">
                  Product Name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Executive Pure Cotton Lab Coat"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prod-slug" className="block text-sm font-semibold text-brand-primary">
                  URL Slug (auto-generated if blank)
                </label>
                <input
                  id="prod-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. executive-pure-cotton-lab-coat"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 font-mono text-xs text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prod-short-desc" className="block text-sm font-semibold text-brand-primary">
                Short Summary
              </label>
              <input
                id="prod-short-desc"
                type="text"
                maxLength={500}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Breathable 100% cotton clinical coat with deep pockets"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prod-desc" className="block text-sm font-semibold text-brand-primary">
                Full Description
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed fit, stitching, pocket layout, and ideal clinical use..."
                className="mt-1 w-full rounded-xl border border-brand-border bg-white p-3 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: Pricing & GST Tax */}
          <div className="space-y-3 rounded-xl border border-brand-border bg-brand-bg/50 p-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              2. Pricing &amp; GST Tax
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="prod-price" className="block text-xs font-semibold text-brand-primary">
                  Selling Price (INR) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-mrp" className="block text-xs font-semibold text-brand-primary">
                  MRP / Compare-at (INR)
                </label>
                <input
                  id="prod-mrp"
                  type="number"
                  step="0.01"
                  min="0"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-gst" className="block text-xs font-semibold text-brand-primary">
                  GST Rate (%) *
                </label>
                <input
                  id="prod-gst"
                  type="number"
                  step="0.01"
                  min="0"
                  max="28"
                  required
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-hsn" className="block text-xs font-semibold text-brand-primary">
                  HSN Code
                </label>
                <input
                  id="prod-hsn"
                  type="text"
                  maxLength={32}
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  placeholder="e.g. 6211"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 font-mono text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-border bg-white px-3.5 py-2 text-xs text-brand-muted">
              <span>
                Tax Preview: Base{" "}
                <strong className="font-mono text-brand-text">
                  ₹{(Number(basePrice) || 0).toFixed(2)}
                </strong>{" "}
                + {Number(gstRate) || 0}% GST (
                <strong className="font-mono text-brand-text">
                  ₹{(((Number(basePrice) || 0) * (Number(gstRate) || 0)) / 100).toFixed(2)}
                </strong>
                )
              </span>
              <span className="font-mono font-bold text-brand-primary">
                Tax-Inclusive Est.: ₹
                {((Number(basePrice) || 0) * (1 + (Number(gstRate) || 0) / 100)).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Section 3: Categories & Professions (when creating) */}
          {!editing && (categories.length > 0 || professions.length > 0) && (
            <div className="space-y-3 rounded-xl border border-brand-border bg-brand-bg/50 p-4">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                3. Categories &amp; Target Professions
              </h3>
              {categories.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-brand-primary">Categories</p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const active = selectedCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            toggleSelection(cat.id, selectedCategories, setSelectedCategories)
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            active
                              ? "border-brand-primary bg-brand-primary text-white"
                              : "border-brand-border bg-white text-brand-text hover:bg-brand-mint"
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {professions.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-brand-primary">Professions</p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {professions.map((prof) => {
                      const active = selectedProfessions.includes(prof.id);
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() =>
                            toggleSelection(prof.id, selectedProfessions, setSelectedProfessions)
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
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
            </div>
          )}

          {/* Section 4: Fabric, Care & Image */}
          <div className="space-y-3 rounded-xl border border-brand-border bg-brand-bg/50 p-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              {editing ? "3. Fabric, Care & Visibility" : "4. Fabric, Care, Image & Visibility"}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-fabric" className="block text-xs font-semibold text-brand-primary">
                  Fabric Details
                </label>
                <input
                  id="prod-fabric"
                  type="text"
                  value={fabricDetails}
                  onChange={(e) => setFabricDetails(e.target.value)}
                  placeholder="e.g. 100% Combed Cotton, 210 GSM"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prod-care" className="block text-xs font-semibold text-brand-primary">
                  Care Instructions
                </label>
                <input
                  id="prod-care"
                  type="text"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  placeholder="e.g. Machine wash cold, warm iron"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            {!editing && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="prod-image" className="block text-xs font-semibold text-brand-primary">
                    Primary Product Image (Upload or URL)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-primary/30 bg-brand-mint px-3 py-1 text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploadingImage ? "Uploading..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleProductImageUpload(f);
                      }}
                    />
                  </label>
                </div>
                <input
                  id="prod-image"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/images/prod-apron.jpg"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-status" className="block text-xs font-semibold text-brand-primary">
                  Visibility Status
                </label>
                <select
                  id="prod-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
                >
                  <option value="PUBLISHED">Published (Live on Storefront)</option>
                  <option value="DRAFT">Draft (Hidden from Storefront)</option>
                </select>
              </div>

              <div className="flex flex-col justify-center gap-2 pt-1 text-xs font-medium text-brand-text">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-brand-border accent-brand-primary"
                  />
                  Featured on Homepage
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isCustomisable}
                    onChange={(e) => setIsCustomisable(e.target.checked)}
                    className="h-4 w-4 rounded border-brand-border accent-brand-primary"
                  />
                  Allow Custom Embroidery / Text
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={codAllowed}
                    onChange={(e) => setCodAllowed(e.target.checked)}
                    className="h-4 w-4 rounded border-brand-border accent-brand-primary"
                  />
                  Cash on Delivery Eligible
                </label>
              </div>
            </div>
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
              disabled={saving || uploadingImage || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      </AdminModal>

      <DataTable
        rows={products}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search product name or slug..."
        searchMatcher={(r, q) =>
          r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
