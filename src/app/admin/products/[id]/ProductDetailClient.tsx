"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ImagePlus, Plus, Save, Trash2 } from "lucide-react";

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
  const [savingId, setSavingId] = useState<string | null>(null);

  const [newSku, setNewSku] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("500");
  const [newStock, setNewStock] = useState("25");

  const [imageUrl, setImageUrl] = useState("");
  const [altText, setAltText] = useState("");

  async function saveVariant(v: AdminVariantRow) {
    setSavingId(v.id);
    setMessage(null);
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
        setMessage(json.error || "Failed to update variant");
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
      setMessage(json.error || "Failed to add variant");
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

  async function addImage(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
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
      setMessage(json.error || "Failed to add image");
      return;
    }
    setImages((prev) => [...prev, json.image]);
    setImageUrl("");
    setAltText("");
    setMessage("Product photo added.");
  }

  async function deleteImage(imageId: string) {
    const res = await fetch(
      `/api/admin/products/${encodeURIComponent(product.id)}/images?imageId=${encodeURIComponent(
        imageId
      )}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setImages((prev) => prev.filter((img) => img.id !== imageId));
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
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {/* Product Photos */}
      <section className="rounded-2xl border border-brand-border bg-white p-5">
        <h3 className="font-heading text-base font-bold text-brand-primary">Product Photos</h3>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {images.map((img) => (
            <div key={img.id} className="overflow-hidden rounded-xl border border-brand-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.altText || product.name}
                className="aspect-square w-full object-cover"
              />
              <div className="flex items-center justify-between px-2.5 py-2 text-xs">
                <span className="truncate font-semibold text-brand-primary">
                  {img.isPrimary ? "Primary" : "Gallery"}
                </span>
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => deleteImage(img.id)}
                    aria-label="Remove photo"
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {canWrite && (
          <form onSubmit={addImage} className="mt-4 flex flex-wrap items-end gap-3 border-t border-brand-border pt-4">
            <div className="min-w-[220px] flex-1">
              <label className="block text-xs font-semibold text-brand-primary">Image URL *</label>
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text"
            >
              <ImagePlus className="h-4 w-4" />
              Add Photo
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
