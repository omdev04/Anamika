"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";

export function LoginClient({ nextUrl = "/account" }: { nextUrl?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          scope: "customer",
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to sign in. Please check your credentials.");
        return;
      }

      const safeNext =
        nextUrl.startsWith("/") && !nextUrl.startsWith("//") ? nextUrl : "/account";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: FormEvent) {
    e.preventDefault();
    setResetError(null);
    setResetMessage(null);
    setResetLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setResetError(json.error || "Unable to send password reset link.");
        return;
      }
      setResetMessage(
        json.message ||
          "If an account exists for this email, a password reset link has been sent."
      );
    } catch {
      setResetError("Network error. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:py-14">
      <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Customer Portal
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Sign In to Your Account
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          Track orders, download GST invoices, and manage saved delivery addresses.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="doctor@hospital.in"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowReset((v) => !v);
                  if (!resetEmail && email) setResetEmail(email);
                }}
                className="inline-flex min-h-[44px] items-center font-heading text-xs font-semibold text-brand-secondary hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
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
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        {showReset && (
          <form
            onSubmit={handleForgotPassword}
            className="mt-6 rounded-2xl border border-brand-border bg-brand-bg/50 p-4"
          >
            <div className="flex items-center gap-2 font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              <KeyRound className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
              <span>Reset Password</span>
            </div>
            <p className="mt-1 text-xs text-brand-muted">
              Enter your registered email to receive a password reset link.
            </p>
            {resetError && (
              <p className="mt-2 text-xs font-medium text-rose-700">{resetError}</p>
            )}
            {resetMessage && (
              <p className="mt-2 text-xs font-medium text-emerald-700">{resetMessage}</p>
            )}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Password reset email"
                className="min-h-[44px] flex-1 rounded-xl border border-brand-border bg-white px-3 text-sm text-brand-text outline-none focus:border-brand-secondary"
              />
              <button
                type="submit"
                disabled={resetLoading}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-4 font-heading text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{resetLoading ? "Sending..." : "Send Link"}</span>
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 space-y-2 border-t border-brand-border pt-5 text-center text-sm text-brand-muted">
          <p>
            New to Anamika Garments?{" "}
            <Link
              href="/account/register"
              className="inline-flex min-h-[44px] items-center font-heading font-semibold text-brand-secondary hover:underline"
            >
              Create an account
            </Link>
          </p>
          <p className="text-xs">
            Ordered as a guest?{" "}
            <Link
              href="/track-order"
              className="inline-flex min-h-[44px] items-center font-heading font-semibold text-brand-primary underline underline-offset-4"
            >
              Track guest order
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
