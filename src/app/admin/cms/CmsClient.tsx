"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

export interface CmsOverview {
  banners: Array<{ id: string; title: string; placement: string; status: string }>;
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
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState<string | null>(null);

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
        <form onSubmit={handleAddFaq} className="rounded-2xl border border-brand-border bg-white p-5 space-y-3">
          <h2 className="font-heading text-base font-bold text-brand-primary">Quick Add FAQ</h2>
          <input
            type="text"
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="FAQ Question"
            className="min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
          />
          <textarea
            required
            rows={3}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="FAQ Answer"
            className="w-full rounded-xl border border-brand-border p-3 text-sm"
          />
          <button
            type="submit"
            disabled={dbOffline}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Publish FAQ
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
