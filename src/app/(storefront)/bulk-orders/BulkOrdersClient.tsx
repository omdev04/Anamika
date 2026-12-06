"use client";

import { useState, type FormEvent } from "react";
import { Building2, CheckCircle2, Loader2, Send } from "lucide-react";

const PRODUCT_OPTIONS = [
  "Medical Aprons / Lab Coats",
  "OT Scrubs",
  "Nursing Uniforms",
  "Industrial Coats & Workwear",
  "Custom Engraved Name Plates",
];

const PRINTING_OPTIONS = [
  "Hospital / College Logo Embroidery",
  "Individual Name & Designation Embroidery",
  "Screen Printing / Batch Branding",
  "Engraved Name Plates (Magnetic / Pin)",
  "Plain / No Printing Required",
];

export function BulkOrdersClient() {
  const [institution, setInstitution] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([
    "Medical Aprons / Lab Coats",
  ]);
  const [quantity, setQuantity] = useState("25");
  const [printingRequirement, setPrintingRequirement] = useState(
    PRINTING_OPTIONS[0]
  );
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedEnquiry, setSubmittedEnquiry] = useState<{
    id: string;
    organisationName: string;
    estimatedQty: number;
  } | null>(null);

  function toggleProduct(option: string) {
    setSelectedProducts((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : [...prev, option]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (selectedProducts.length === 0) {
      setError("Please select at least one product category.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bulk-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institution: institution.trim(),
          contact: contact.trim(),
          phone: phone.trim(),
          email: email.trim(),
          city: city.trim(),
          products: selectedProducts,
          quantity: Number(quantity),
          printingRequirement,
          message: message.trim(),
        }),
      });

      const json = (await res.json()) as {
        enquiry?: {
          id: string;
          organisationName: string;
          estimatedQty: number;
        };
        error?: string;
      };

      if (!res.ok || !json.enquiry) {
        setError(json.error || "Unable to submit your enquiry. Please try again.");
        return;
      }

      setSubmittedEnquiry(json.enquiry);
    } catch {
      setError("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            Institutional &amp; Bulk Supply
          </span>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
            Bulk &amp; Institutional Uniform Orders
          </h1>
          <p className="text-sm leading-relaxed text-brand-muted sm:text-base">
            Direct manufacturing pricing, custom hospital/college emblem embroidery, batch size
            kits, and GST-compliant invoicing for healthcare groups, medical colleges, labs, and
            corporate teams.
          </p>

          <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-sm">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
              Why Partner With Anamika Garments
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-brand-text">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                  aria-hidden="true"
                />
                <span>Tiered wholesale pricing starting from 15+ garments per order.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                  aria-hidden="true"
                />
                <span>
                  Custom chest-pocket embroidery, colour-coded piping, and matching engraved name
                  plates.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                  aria-hidden="true"
                />
                <span>Dedicated GST tax invoices with HSN codes for institutional procurement.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                  aria-hidden="true"
                />
                <span>Pan-India tracked dispatch with batch-wise packing lists.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submittedEnquiry ? (
            <div className="rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-mint text-brand-secondary">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-heading text-2xl font-bold text-brand-primary">
                Enquiry Received!
              </h2>
              <p className="mt-2 text-sm text-brand-muted">
                Thank you. Our institutional desk has received your request for{" "}
                <strong className="text-brand-primary">
                  {submittedEnquiry.organisationName}
                </strong>{" "}
                ({submittedEnquiry.estimatedQty} units).
              </p>
              <p className="mt-2 font-mono text-xs text-brand-muted">
                Reference ID: {submittedEnquiry.id}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedEnquiry(null);
                  setMessage("");
                }}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-primary px-6 font-heading text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white"
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-8"
            >
              <h2 className="font-heading text-xl font-bold text-brand-primary">
                Request a Bulk Quotation
              </h2>
              <p className="mt-1 text-xs text-brand-muted">
                Share your institution details and estimated quantity. We respond within 1 business
                day.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
                >
                  {error}
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="bulk-institution"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Institution / Hospital / College Name
                  </label>
                  <input
                    id="bulk-institution"
                    type="text"
                    required
                    minLength={2}
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g. Sahyadri Medical College & Hospital"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm outline-none focus:border-brand-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-contact"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Contact Person
                  </label>
                  <input
                    id="bulk-contact"
                    type="text"
                    required
                    minLength={2}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm outline-none focus:border-brand-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-phone"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Phone / WhatsApp Number
                  </label>
                  <input
                    id="bulk-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm outline-none focus:border-brand-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-email"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Official Email
                  </label>
                  <input
                    id="bulk-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="procurement@hospital.in"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm outline-none focus:border-brand-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-city"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Delivery City
                  </label>
                  <input
                    id="bulk-city"
                    type="text"
                    required
                    minLength={2}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Pune, Maharashtra"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm outline-none focus:border-brand-secondary"
                  />
                </div>

                <fieldset className="sm:col-span-2">
                  <legend className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary">
                    Products Interested In
                  </legend>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PRODUCT_OPTIONS.map((option) => {
                      const checked = selectedProducts.includes(option);
                      return (
                        <label
                          key={option}
                          className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                            checked
                              ? "border-brand-secondary bg-brand-mint/40 text-brand-primary"
                              : "border-brand-border bg-white text-brand-text"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProduct(option)}
                            className="h-4 w-4 accent-brand-primary"
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="bulk-qty"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Estimated Quantity (Units)
                  </label>
                  <input
                    id="bulk-qty"
                    type="number"
                    required
                    min={1}
                    max={100000}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 font-mono text-sm outline-none focus:border-brand-secondary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-printing"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Printing / Embroidery
                  </label>
                  <select
                    id="bulk-printing"
                    value={printingRequirement}
                    onChange={(e) => setPrintingRequirement(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm outline-none focus:border-brand-secondary"
                  >
                    {PRINTING_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="bulk-message"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Size Breakdown &amp; Delivery Notes (Optional)
                  </label>
                  <textarea
                    id="bulk-message"
                    rows={3}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share approximate size distribution (e.g. 20 M, 30 L, 15 XL), fabric preference, or target delivery date..."
                    className="mt-1.5 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm outline-none focus:border-brand-secondary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60 sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Submitting Enquiry...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Bulk Enquiry</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
