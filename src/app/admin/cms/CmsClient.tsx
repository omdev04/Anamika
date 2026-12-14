"use client";

import { useState, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";

export interface CmsBannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  placement: string;
  sortOrder: number;
  status: string;
}

export interface CmsOverview {
  banners: CmsBannerRow[];
  faqs: Array<{ id: string; question: string; category: string; status: string }>;
  pages: Array<{ id: string; title: string; slug: string; status: string }>;
  testimonials: Array<{ id: string; authorName: string; institution: string | null; status: string }>;
}

export function CmsClient({
  initialData,
  canWrite,
  dbOffline,
}: {
  initialData: CmsOverview;
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [data, setData] = useState(initialData);
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("/images/hero-slide-1.jpg");
  const [bannerCtaLabel, setBannerCtaLabel] = useState("Shop Now");
  const [bannerCtaUrl, setBannerCtaUrl] = useState("/shop");
  const [bannerSortOrder, setBannerSortOrder] = useState("1");
  const [message, setMessage] = useState<string | null>(null);

  function openNewBannerModal() {
    setEditingBannerId(null);
    setBannerTitle("");
    setBannerSubtitle("");
    setBannerImageUrl("/images/hero-slide-1.jpg");
    setBannerCtaLabel("Shop Now");
    setBannerCtaUrl("/shop");
    setBannerSortOrder(String(data.banners.length + 1));
    setBannerModalOpen(true);
  }

  function openEditBannerModal(b: CmsBannerRow) {
    setEditingBannerId(b.id);
    setBannerTitle(b.title);
    setBannerSubtitle(b.subtitle ?? "");
    setBannerImageUrl(b.imageUrl);
    setBannerCtaLabel(b.ctaLabel ?? "Shop Now");
    setBannerCtaUrl(b.ctaUrl ?? "/shop");
    setBannerSortOrder(String(b.sortOrder || 1));
    setBannerModalOpen(true);
  }

  async function handleBannerFileUpload(file: File) {
    setUploadingBanner(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("kind", "banner");
      fd.append("file", file);
      const res = await fetch("/api/admin/branding/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Failed to upload banner image");
        return;
      }
      setBannerImageUrl(json.url);
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleSaveBanner(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const isEdit = Boolean(editingBannerId);
    const res = await fetch("/api/admin/cms", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...(isEdit ? { id: editingBannerId } : {}),
        entity: "BANNER",
        title: bannerTitle,
        subtitle: bannerSubtitle || null,
        imageUrl: bannerImageUrl,
        ctaLabel: bannerCtaLabel || null,
        ctaUrl: bannerCtaUrl || null,
        placement: "HERO",
        sortOrder: Number(bannerSortOrder) || 1,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to save banner");
      return;
    }
    const savedRow: CmsBannerRow = {
      id: json.item.id,
      title: json.item.title,
      subtitle: json.item.subtitle ?? null,
      imageUrl: json.item.imageUrl,
      ctaLabel: json.item.ctaLabel ?? null,
      ctaUrl: json.item.ctaUrl ?? null,
      placement: json.item.placement,
      sortOrder: json.item.sortOrder ?? 1,
      status: json.item.status,
    };
    setData((prev) => ({
      ...prev,
      banners: isEdit
        ? prev.banners.map((b) => (b.id === savedRow.id ? savedRow : b)).sort((a, b) => a.sortOrder - b.sortOrder)
        : [...prev.banners, savedRow].sort((a, b) => a.sortOrder - b.sortOrder),
    }));
    setEditingBannerId(null);
    setBannerTitle("");
    setBannerSubtitle("");
    setBannerModalOpen(false);
    setMessage(isEdit ? "Homepage banner updated." : "Homepage banner published.");
  }

  async function handleDeleteCmsItem(entity: "BANNER" | "FAQ", id: string) {
    setMessage(null);
    const res = await fetch(
      `/api/admin/cms?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      setMessage(`Failed to delete ${entity.toLowerCase()}.`);
      return;
    }
    setData((prev) => ({
      ...prev,
      banners: entity === "BANNER" ? prev.banners.filter((b) => b.id !== id) : prev.banners,
      faqs: entity === "FAQ" ? prev.faqs.filter((f) => f.id !== id) : prev.faqs,
    }));
    setMessage(`${entity === "BANNER" ? "Banner" : "FAQ"} deleted.`);
  }

  async function handleAddFaq(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ entity: "FAQ", question, answer }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to add FAQ");
      return;
    }
    setData((prev) => ({
      ...prev,
      faqs: [
        {
          id: json.item.id,
          question: json.item.question,
          category: json.item.category,
          status: json.item.status,
        },
        ...prev.faqs,
      ],
    }));
    setQuestion("");
    setAnswer("");
    setFaqModalOpen(false);
    setMessage("FAQ published.");
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-border bg-white p-4">
          <p className="text-xs text-brand-muted">Banners</p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-primary">
            {data.banners.length}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-4">
          <p className="text-xs text-brand-muted">FAQs</p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-primary">
            {data.faqs.length}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-4">
          <p className="text-xs text-brand-muted">Content Pages</p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-primary">
            {data.pages.length}
          </p>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-4">
          <p className="text-xs text-brand-muted">Testimonials</p>
          <p className="mt-1 font-heading text-2xl font-bold text-brand-primary">
            {data.testimonials.length}
          </p>
        </div>
      </div>

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Publish FAQs, testimonials, and storefront CMS content.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={dbOffline}
              onClick={openNewBannerModal}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-primary bg-white px-5 text-sm font-semibold text-brand-primary shadow-sm transition hover:bg-brand-mint disabled:opacity-50"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Add Homepage Banner
            </button>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => setFaqModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add New FAQ
            </button>
          </div>
        </div>
      )}

      <AdminModal
        open={faqModalOpen}
        onClose={() => setFaqModalOpen(false)}
        title="Publish New FAQ"
        subtitle="Customers will see this question and answer on the Homepage and FAQ page."
      >
        <form onSubmit={handleAddFaq} className="space-y-4">
          <div>
            <label htmlFor="cms-faq-q" className="block text-sm font-semibold text-brand-primary">
              Question *
            </label>
            <input
              id="cms-faq-q"
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. How long does Pan-India shipping take?"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cms-faq-a" className="block text-sm font-semibold text-brand-primary">
              Answer *
            </label>
            <textarea
              id="cms-faq-a"
              required
              rows={4}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write a clear, helpful answer..."
              className="mt-1.5 w-full rounded-xl border border-brand-border bg-brand-bg p-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setFaqModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              Publish FAQ
            </button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={bannerModalOpen}
        onClose={() => setBannerModalOpen(false)}
        title={editingBannerId ? "Edit Homepage Hero Banner" : "Add Homepage Hero Banner"}
        subtitle="Published HERO banners appear automatically in the homepage hero slider."
      >
        <form onSubmit={handleSaveBanner} className="space-y-3.5">
          <div>
            <label className="block text-sm font-semibold text-brand-primary">Banner Headline *</label>
            <input
              type="text"
              required
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder="Clinical Apparel Tailored for Everyday Confidence"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-primary">Subtitle</label>
            <input
              type="text"
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              placeholder="Pure cotton aprons, OT scrubs & nursing uniforms"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm"
            />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="block text-sm font-semibold text-brand-primary">
                Banner Image (Upload or URL) *
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-brand-primary/30 bg-brand-mint px-3 py-1 text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploadingBanner ? "Uploading..." : "Upload Photo"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  disabled={uploadingBanner}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleBannerFileUpload(f);
                  }}
                />
              </label>
            </div>
            <input
              type="text"
              required
              value={bannerImageUrl}
              onChange={(e) => setBannerImageUrl(e.target.value)}
              placeholder="/images/hero-slide-1.jpg"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm"
            />
            {bannerImageUrl && (
              <div className="mt-2 overflow-hidden rounded-xl border border-brand-border bg-brand-bg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerImageUrl}
                  alt="Hero banner preview"
                  className="aspect-[16/9] max-h-36 w-full object-cover object-top"
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-brand-primary">Button Label</label>
              <input
                type="text"
                value={bannerCtaLabel}
                onChange={(e) => setBannerCtaLabel(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-primary">Button URL</label>
              <input
                type="text"
                value={bannerCtaUrl}
                onChange={(e) => setBannerCtaUrl(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-primary">Order</label>
              <input
                type="number"
                min={1}
                value={bannerSortOrder}
                onChange={(e) => setBannerSortOrder(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setBannerModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={dbOffline || uploadingBanner}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {editingBannerId ? "Save Changes" : "Publish Banner"}
            </button>
          </div>
        </form>
      </AdminModal>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-brand-border bg-white p-5">
          <h3 className="font-heading text-base font-bold text-brand-primary">Homepage Banners</h3>
          {data.banners.length === 0 ? (
            <p className="mt-3 text-xs text-brand-muted">
              Using default 3 hero slides. Add a banner above to customize homepage slides.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {data.banners.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-brand-border p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      className="h-12 w-20 shrink-0 rounded-lg border border-brand-border object-cover object-top"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-primary">{b.title}</p>
                      <p className="text-xs text-brand-muted">
                        #{b.sortOrder} • {b.placement} • {b.status}
                      </p>
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditBannerModal(b)}
                        aria-label={`Edit banner ${b.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-border text-brand-primary hover:bg-brand-mint"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCmsItem("BANNER", b.id)}
                        aria-label={`Delete banner ${b.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-5">
          <h3 className="font-heading text-base font-bold text-brand-primary">FAQs</h3>
          {data.faqs.length === 0 ? (
            <p className="mt-3 text-xs text-brand-muted">No FAQs configured yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {data.faqs.map((f) => (
                <li key={f.id} className="rounded-xl border border-brand-border p-3">
                  <p className="font-semibold text-brand-primary">{f.question}</p>
                  <p className="text-xs text-brand-muted">
                    {f.category} • {f.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-brand-border bg-white p-5">
          <h3 className="font-heading text-base font-bold text-brand-primary">Static & Policy Pages</h3>
          {data.pages.length === 0 ? (
            <p className="mt-3 text-xs text-brand-muted">No CMS pages configured yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {data.pages.map((p) => (
                <li key={p.id} className="flex items-center justify-between rounded-xl border border-brand-border p-3">
                  <span className="font-semibold text-brand-primary">{p.title}</span>
                  <span className="font-mono text-xs text-brand-muted">/{p.slug}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
