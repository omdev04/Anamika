"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

interface OrderCancelClientProps {
  orderNumber: string;
  initialStatus: string;
  eligible: boolean;
  ineligibleReason: string | null;
  accessToken?: string;
}

export function OrderCancelClient({
  orderNumber,
  initialStatus,
  eligible,
  ineligibleReason,
  accessToken,
}: OrderCancelClientProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [isEligible, setIsEligible] = useState(eligible);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber)}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reason.trim(),
            ...(accessToken ? { accessToken } : {}),
          }),
        }
      );
      const json = (await res.json()) as {
        order?: { orderStatus: string };
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Unable to submit cancellation request.");
        return;
      }

      setStatus(json.order?.orderStatus || "CANCELLATION_REQUESTED");
      setIsEligible(false);
      setSuccessMsg(
        json.message || "Your cancellation request has been submitted for review."
      );
      setReason("");
      router.refresh();
    } catch {
      setError("Network error while submitting cancellation request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-brand-border bg-white p-5">
      <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
        Order Cancellation
      </h2>

      {successMsg ? (
        <div
          role="status"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      ) : !isEligible ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Current Status: {status.replace(/_/g, " ")}
            </p>
            <p className="mt-1">
              {ineligibleReason ||
                "This order is no longer eligible for customer cancellation."}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <p className="text-xs text-brand-muted">
            Need to cancel this order before dispatch? Provide a brief reason below.
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor={`cancel-reason-${orderNumber}`}
              className="block font-heading text-xs font-semibold text-brand-primary"
            >
              Reason for Cancellation
            </label>
            <textarea
              id={`cancel-reason-${orderNumber}`}
              required
              minLength={3}
              maxLength={500}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Ordered wrong size after checking the size chart"
              className="mt-1.5 w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm text-brand-text outline-none focus:border-brand-secondary"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-rose-600 bg-rose-600 px-5 font-heading text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {submitting ? "Submitting Request..." : "Request Cancellation"}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
