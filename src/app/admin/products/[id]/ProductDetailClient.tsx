"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { prepareImageForUpload } from "@/lib/client-image-upload";

export interface AdminVariantRow {
  id: string;
  sku: string;
  title: string;
  price: number;
  quantityOnHand: number;
}

export interface AdminImageRow {
  id: string;
  url: string;
  altText: string | null;
  isPrimary: boolean;
}

export function ProductDetailClient({
  product,
  initialVariants,
  initialImages,
  canWrite,
}: {
  product: { id: string; name: string; slug: string; status: string };
  initialVariants: AdminVariantRow[];
  initialImages: AdminImageRow[];
  canWrite: boolean;
}) {
  const [variants, setVariants] = useState(initialVariants);
  const [images, setImages] = useState(initialImages);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [newSku, setNewSku] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("500");
  const [newStock, setNewStock] = useState("25");

  const [imageUrl, setImageUrl] = useState("");
  const [altText, setAltText] = useState("");
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function saveVariant(v: AdminVariantRow) {
    setSavingId(v.id);
    setMessage(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/variants`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: v.id,
          title: v.title,
          price: v.price,
          quantityOnHand: v.quantityOnHand,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Failed to update variant");
        return;
      }
      setMessage(`Saved ${v.sku}.`);
    } finally {
      setSavingId(null);
    }
  }

  async function addVariant(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/variants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: newSku.trim(),
        title: newTitle.trim(),
        price: Number(newPrice) || 0,
        quantityOnHand: Number(newStock) || 0,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || "Failed to add variant");
      return;
    }
    setVariants((prev) => [
      ...prev,
      {
        id: json.variant.id,
        sku: json.variant.sku,
        title: json.variant.title,
        price: Number(json.variant.price),
        quantityOnHand: Number(newStock) || 0,
      },
    ]);
    setNewSku("");
    setNewTitle("");
    setMessage("Variant added.");
  }

  async function uploadMultipleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) {
      setErrorMsg("Please select valid image files (PNG, JPG, WebP).");
      return;
    }

    setUploadingFiles(true);
    setMessage(null);
    setErrorMsg(null);
    const uploadedRecords: Array<{ url: string; altText: string; isPrimary: boolean }> = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Uploading ${i + 1} of ${files.length}...`);
        const preparedFile = await prepareImageForUpload(file);
        const formData = new FormData();
        formData.append("kind", "product");
        formData.append("file", preparedFile);

        const uploadRes = await fetch("/api/admin/branding/upload", {
          method: "POST",
          body: formData,
        });
        const uploadJson = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok || !uploadJson.url) {
          throw new Error(uploadJson.error || `Failed to upload ${file.name}`);
        }
        uploadedRecords.push({
          url: uploadJson.url,
          altText: altText.trim() || product.name,
          isPrimary: images.length === 0 && i === 0,
        });
      }

      setUploadProgress("Saving gallery...");
      const saveRes = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: uploadedRecords }),
      });
      const saveJson = await saveRes.json().catch(() => ({}));
      if (!saveRes.ok) {
        throw new Error(saveJson.error || "Failed to save uploaded images");
      }

      const added = Array.isArray(saveJson.images)
        ? saveJson.images
        : saveJson.image
          ? [saveJson.image]
          : [];
      setImages((prev) => [...prev, ...added]);
      setAltText("");
      setMessage(`${added.length} product photo(s) uploaded successfully.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingFiles(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      void uploadMultipleFiles(e.target.files);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (!canWrite || uploadingFiles) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void uploadMultipleFiles(e.dataTransfer.files);
    }
  }

  async function addImage(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/images`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: imageUrl.trim(),
        altText: altText.trim() || product.name,
        isPrimary: images.length === 0,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || "Failed to add image");
      return;
    }
    setImages((prev) => [...prev, json.image]);
    setImageUrl("");
    setAltText("");
    setMessage("Product photo added.");
  }

  async function setPrimaryImage(imageId: string) {
    setMessage(null);
    setErrorMsg(null);
    const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_primary", imageId }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(json.error || "Failed to set primary photo");
      return;
    }
    if (Array.isArray(json.images)) {
      setImages(json.images);
    }
    setMessage("Primary photo updated.");
  }

  async function moveImage(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setImages(reordered);

    const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}/images`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reorder", orderedIds: reordered.map((i) => i.id) }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(json.images)) {
      setImages(json.images);
      setMessage("Photo order updated.");
    } else if (!res.ok) {
      setErrorMsg(json.error || "Failed to reorder photos");
    }
  }

  async function deleteImage(imageId: string) {
    setMessage(null);
    setErrorMsg(null);
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(product.id)}/images?imageId=${encodeURIComponent(
        imageId
      )}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setImages((prev) => {
        const remaining = prev.filter((img) => img.id !== imageId);
        if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
          remaining[0] = { ...remaining[0], isPrimary: true };
        }
        return remaining;
      });
      setMessage("Photo removed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-secondary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h2 className="mt-1 font-heading text-xl font-bold text-brand-primary">{product.name}</h2>
          <p className="text-xs text-brand-muted">
            Slug: <span className="font-mono">{product.slug}</span> • Status: {product.status}
          </p>
        </div>
        <Link
          href={`/product/${product.slug}`}
          target="_blank"
          className="inline-flex min-h-[38px] items-center rounded-full border border-brand-primary px-4 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
        >
          View on Storefront
        </Link>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {message}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Product Multi-Image Gallery */}
      <section className="rounded-2xl border border-brand-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-bold text-brand-primary">
              Product Photos ({images.length})
            </h3>
            <p className="text-xs text-brand-muted">
              Upload multiple photos. Storefront cards auto-scroll through them on hover.
            </p>
          </div>
        </div>

        {/* Multi-File Upload Dropzone */}
        {canWrite && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !uploadingFiles && fileInputRef.current?.click()}
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
              isDragging
                ? "border-brand-primary bg-brand-mint/50"
                : "border-brand-border bg-brand-bg/60 hover:border-brand-primary/50 hover:bg-brand-mint/25"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            {uploadingFiles ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
                <p className="mt-2 font-heading text-sm font-semibold text-brand-primary">
                  {uploadProgress || "Uploading..."}
                </p>
              </>
            ) : (
              <>
                <Upload className="h-7 w-7 text-brand-primary" />
                <p className="mt-2 font-heading text-sm font-semibold text-brand-primary">
                  Click to select or drag &amp; drop multiple photos
                </p>
                <p className="mt-0.5 text-xs text-brand-muted">
                  PNG, JPG or WebP — select multiple files at once
                </p>
              </>
            )}
          </div>
        )}

        {/* Current Gallery Grid with Reorder / Set Primary / Delete */}
        {images.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {images.map((img, idx) => (
              <div
                key={img.id}
                className={`group overflow-hidden rounded-xl border bg-white ${
                  img.isPrimary ? "border-brand-primary ring-2 ring-brand-primary/20" : "border-brand-border"
                }`}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-brand-bg">
                  {/* eslint-disable-next-line @next/next/img-element */}
                  <img
                    src={img.url}
                    alt={img.altText || product.name}
                    className="h-full w-full object-cover object-top"
                  />
                  {img.isPrimary && (
                    <span className="absolute left-2 top-2 rounded-full bg-brand-primary px-2 py-0.5 font-heading text-[10px] font-semibold text-white">
                      Primary
                    </span>
                  )}
                </div>

                {canWrite && (
                  <div className="flex items-center justify-between gap-1 border-t border-brand-border px-2 py-1.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        aria-label="Move photo left"
                        className="rounded p-1 text-brand-primary hover:bg-brand-mint disabled:opacity-30"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        aria-label="Move photo right"
                        className="rounded p-1 text-brand-primary hover:bg-brand-mint disabled:opacity-30"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {!img.isPrimary && (
                        <button
                          type="button"
                          onClick={() => setPrimaryImage(img.id)}
                          title="Set as primary photo"
                          aria-label="Set as primary photo"
                          className="rounded p-1 text-amber-600 hover:bg-amber-50"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteImage(img.id)}
                        title="Remove photo"
                        aria-label="Remove photo"
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Optional Add by External URL */}
        {canWrite && (
          <form onSubmit={addImage} className="mt-5 flex flex-wrap items-end gap-3 border-t border-brand-border pt-4">
            <div className="min-w-[220px] flex-1">
              <label className="block text-xs font-semibold text-brand-primary">Or Add by Image URL</label>
              <input
                type="text"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/prod-apron.jpg or https://..."
                className="mt-1 min-h-[40px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>
            <div className="min-w-[180px] flex-1">
              <label className="block text-xs font-semibold text-brand-primary">Alt Text</label>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder={product.name}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-brand-primary px-5 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
            >
              <ImagePlus className="h-4 w-4" />
              Add URL
            </button>
          </form>
        )}
      </section>

      {/* Size / Colour Variants & Stock */}
      <section className="rounded-2xl border border-brand-border bg-white p-5">
        <h3 className="font-heading text-base font-bold text-brand-primary">
          Size / Colour Variants, Prices &amp; Stock
        </h3>
        <div className="mt-4 space-y-2.5">
          {variants.map((v, idx) => (
            <div
              key={v.id}
              className="grid grid-cols-1 items-center gap-2 rounded-xl border border-brand-border p-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-3">
                <p className="font-mono text-xs font-bold text-brand-primary">{v.sku}</p>
              </div>
              <div className="sm:col-span-4">
                <input
                  type="text"
                  disabled={!canWrite}
                  value={v.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, title: val } : x)));
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-brand-border px-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  min={0}
                  disabled={!canWrite}
                  value={v.price}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, price: val } : x)));
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-brand-border px-2.5 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="number"
                  min={0}
                  disabled={!canWrite}
                  value={v.quantityOnHand}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setVariants((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, quantityOnHand: val } : x))
                    );
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-brand-border px-2.5 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                {canWrite && (
                  <button
                    type="button"
                    disabled={savingId === v.id}
                    onClick={() => saveVariant(v)}
                    aria-label={`Save ${v.sku}`}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {canWrite && (
          <form onSubmit={addVariant} className="mt-5 grid grid-cols-1 gap-3 border-t border-brand-border pt-4 sm:grid-cols-5">
            <input
              type="text"
              required
              value={newSku}
              onChange={(e) => setNewSku(e.target.value)}
              placeholder="SKU (e.g. AG-NEW-40)"
              className="min-h-[40px] rounded-xl border border-brand-border px-3 font-mono text-xs"
            />
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Title (e.g. White / Size 40)"
              className="min-h-[40px] rounded-xl border border-brand-border px-3 text-xs sm:col-span-2"
            />
            <input
              type="number"
              min={0}
              required
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Price (INR)"
              className="min-h-[40px] rounded-xl border border-brand-border px-3 font-mono text-xs"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                required
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                placeholder="Stock"
                className="min-h-[40px] w-20 rounded-xl border border-brand-border px-2.5 font-mono text-xs"
              />
              <button
                type="submit"
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-full bg-brand-primary-button px-4 text-xs font-semibold text-brand-button-text"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
