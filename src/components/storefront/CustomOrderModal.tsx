"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Ruler, X } from "lucide-react";

interface CustomOrderModalProps {
  open: boolean;
  onClose: () => void;
  productName: string;
  whatsappNumber: string;
}

export function CustomOrderModal({
  open,
  onClose,
  productName,
  whatsappNumber,
}: CustomOrderModalProps) {
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [measurements, setMeasurements] = useState("");
  const [colourDesign, setColourDesign] = useState("");
  const [customLogoText, setCustomLogoText] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const notes = [
        `Product: ${productName}`,
        measurements ? `Measurements / Size: ${measurements}` : null,
        colourDesign ? `Colour / Design: ${colourDesign}` : null,
        customLogoText ? `Custom Name / Logo: ${customLogoText}` : null,
      ]
        .filter(Boolean)
        .join(" | ");

      const res = await fetch("/api/bulk-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationName: `[Custom Order] ${productName}`,
          contactName,
          email,
          phone,
          city: city || "Not specified",
          estimatedQuantity: Math.max(1, Number(quantity) || 1),
          productCategories: ["Custom Order", productName],
          customizationNotes: notes,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to submit custom order request.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Network error while submitting custom order request.");
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappDigits = whatsappNumber.replace(/\D/g, "") || "919834448250";
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    `Hello Anamika Garments, I would like to request a custom order for: ${productName}.`
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-order-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-brand-border bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-brand-border pb-4">
          <div className="flex items-center gap-2.5">
            <Ruler className="h-5 w-5 text-brand-secondary" aria-hidden="true" />
            <div>
              <h2 id="custom-order-title" className="font-heading text-lg font-bold text-brand-primary">
                Request a Custom Order
              </h2>
              <p className="text-xs text-brand-muted">{productName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom order form"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-brand-border text-brand-primary hover:bg-brand-bg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-base font-bold text-brand-primary">
              Custom Order Request Received
            </h3>
            <p className="mt-2 text-sm text-brand-muted">
              Our team will confirm your measurements, design, and price quote, and share a Razorpay
              advance payment link shortly.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center rounded-full border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary"
              >
                Chat on WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[42px] items-center rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-brand-primary">Your Name *</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Dr. / Nurse Name"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">Phone / WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">City &amp; Quantity</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                    className="min-h-[42px] w-20 rounded-xl border border-brand-border px-2.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-primary">
                Size or Exact Measurements *
              </label>
              <input
                type="text"
                required
                value={measurements}
                onChange={(e) => setMeasurements(e.target.value)}
                placeholder="e.g. Chest 40, Length 38, Sleeve 23 or Custom 3XL"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-primary">
                Preferred Colour &amp; Design
              </label>
              <input
                type="text"
                value={colourDesign}
                onChange={(e) => setColourDesign(e.target.value)}
                placeholder="e.g. Wine colour, Mandarin collar, 3 pockets"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-primary">
                Custom Name / Hospital Logo Printing Details
              </label>
              <textarea
                rows={2}
                value={customLogoText}
                onChange={(e) => setCustomLogoText(e.target.value)}
                placeholder="Name to embroider or hospital/college logo instructions"
                className="mt-1 w-full rounded-xl border border-brand-border p-3 text-sm"
              />
            </div>

            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              Template prep takes ~3–4 working days, delivery within 10 days after confirmation.
              Advance payment is mandatory and customized items cannot be returned or exchanged.
            </p>

            {error && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-full border border-brand-border px-5 font-heading text-xs font-semibold text-brand-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Custom Order Request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
