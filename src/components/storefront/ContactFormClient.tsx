"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/bulk-enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationName: "[Contact Form]",
          contactName: name,
          email,
          phone,
          city: city || "Pune",
          estimatedQuantity: 1,
          productCategories: ["General Contact"],
          customizationNotes: message,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to send your message.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-700" aria-hidden="true" />
        <h3 className="mt-3 font-heading text-base font-bold text-brand-primary">
          Message Sent Successfully
        </h3>
        <p className="mt-1.5 text-sm text-brand-muted">
          Thank you for reaching out. Our team will get back to you shortly on phone or email.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold text-brand-primary">
            Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-semibold text-brand-primary">
            Phone / WhatsApp *
          </label>
          <input
            id="contact-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-semibold text-brand-primary">
            Email *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="contact-city" className="block text-xs font-semibold text-brand-primary">
            City
          </label>
          <input
            id="contact-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Pune"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold text-brand-primary">
          Message *
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we help you with aprons, scrubs, uniforms, or name plates?"
          className="mt-1 w-full rounded-xl border border-brand-border bg-white p-3.5 text-sm"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text disabled:opacity-60"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>{submitting ? "Sending..." : "Send Message"}</span>
      </button>
    </form>
  );
}
