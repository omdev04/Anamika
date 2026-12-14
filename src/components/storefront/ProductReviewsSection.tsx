"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, MessageSquarePlus, Star } from "lucide-react";

export interface ProductReviewItem {
  id: string;
  authorName: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerified?: boolean;
  createdAt: string | Date;
}

interface ProductReviewsSectionProps {
  productId: string;
  productName: string;
  initialReviews: ProductReviewItem[];
}

export function ProductReviewsSection({
  productId,
  productName,
  initialReviews,
}: ProductReviewsSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const avgRating =
    initialReviews.length > 0
      ? (
          initialReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) /
          initialReviews.length
        ).toFixed(1)
      : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          productId,
          authorName,
          rating,
          title: title.trim() || undefined,
          comment,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Unable to submit review." });
        return;
      }

      setAuthorName("");
      setTitle("");
      setComment("");
      setRating(5);
      setShowForm(false);
      setFeedback({
        type: "success",
        text: data.message || "Thank you! Your review has been submitted for moderation.",
      });
    } catch {
      setFeedback({ type: "error", text: "Network error while submitting review." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-14 border-t border-brand-border pt-10" id="reviews">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
            Customer Feedback
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h2 className="font-heading text-xl font-bold text-brand-primary sm:text-2xl">
              Reviews for {productName}
            </h2>
            {avgRating && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-mint px-3 py-1 font-mono text-xs font-bold text-brand-primary">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                {avgRating} ({initialReviews.length})
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-brand-primary bg-white px-4 font-heading text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>{showForm ? "Cancel" : "Write a Review"}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`mt-4 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-2xl border border-brand-border bg-white p-5 shadow-sm sm:p-6"
        >
          <h3 className="font-heading text-base font-bold text-brand-primary">
            Share Your Experience
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="review-author"
                className="block font-heading text-xs font-semibold text-brand-primary"
              >
                Your Name *
              </label>
              <input
                id="review-author"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Dr. Anjali Patil"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-brand-border bg-brand-bg px-3 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <span className="block font-heading text-xs font-semibold text-brand-primary">
                Rating *
              </span>
              <div className="mt-1.5 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setRating(star)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-brand-border bg-brand-bg transition hover:border-amber-400"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? "fill-amber-400 text-amber-500" : "text-slate-300"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="review-title"
              className="block font-heading text-xs font-semibold text-brand-primary"
            >
              Review Headline (Optional)
            </label>
            <input
              id="review-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Crisp fabric and comfortable fit"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-brand-border bg-brand-bg px-3 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="review-comment"
              className="block font-heading text-xs font-semibold text-brand-primary"
            >
              Review *
            </label>
            <textarea
              id="review-comment"
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share details on fabric comfort, stitching, and sizing..."
              className="mt-1.5 w-full rounded-lg border border-brand-border bg-brand-bg p-3 text-sm text-brand-text focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center rounded-md bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      )}

      {initialReviews.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {initialReviews.map((review) => (
            <article
              key={review.id}
              className="rounded-2xl border border-brand-border bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.max(1, Math.min(5, review.rating)) }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-4 w-4 fill-amber-400 text-amber-500"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="font-mono text-[11px] text-brand-muted">
                  {new Date(review.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              {review.title && (
                <h3 className="mt-2.5 font-heading text-sm font-bold text-brand-primary">
                  {review.title}
                </h3>
              )}
              <p className="mt-1.5 text-sm leading-relaxed text-brand-text">{review.comment}</p>

              <div className="mt-3 flex items-center gap-2 border-t border-brand-border/60 pt-2.5 text-xs">
                <span className="font-heading font-semibold text-brand-primary">
                  {review.authorName}
                </span>
                {review.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded bg-brand-mint px-2 py-0.5 font-semibold text-brand-secondary">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Verified
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-brand-border bg-white p-6 text-center text-sm text-brand-muted">
          No published reviews yet for this product. Be the first to share your feedback!
        </div>
      )}
    </section>
  );
}
