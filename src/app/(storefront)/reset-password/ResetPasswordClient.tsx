"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";

export function ResetPasswordClient({ initialToken = "" }: { initialToken?: string }) {
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token.trim()) {
      setError("A valid password reset token is required. Please use the link from your email.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token.trim(),
          newPassword,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(json.error || "Unable to reset password. The link may have expired.");
        return;
      }

      setDone(true);
    } catch {
      setError("Network error while resetting password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:py-14">
      <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          Account Security
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Reset Your Password
        </h1>

        {done ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Password Updated</p>
                <p className="mt-0.5 text-xs">
                  Your password has been reset successfully. Please sign in with your new password.
                </p>
              </div>
            </div>
            <Link
              href="/account/login"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90"
            >
              Sign In to Your Account
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-1.5 text-sm text-brand-muted">
              Enter a new password (at least 8 characters) for your Anamika Garments account.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!initialToken && (
                <div>
                  <label
                    htmlFor="reset-token"
                    className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Reset Token
                  </label>
                  <input
                    id="reset-token"
                    type="text"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Paste reset token from your email"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 font-mono text-xs text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="new-password"
                  className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Password</span>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-brand-border pt-4 text-center text-xs text-brand-muted">
              <Link
                href="/account/login"
                className="inline-flex min-h-[44px] items-center font-heading font-semibold text-brand-secondary hover:underline"
              >
                Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
