"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2, Mail, ShieldCheck } from "lucide-react";

export function LoginClient({ nextUrl }: { nextUrl?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedNext = nextUrl || searchParams.get("next") || "/account";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.type === "CUSTOMER") {
          router.replace("/account");
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [router]);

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
        resolvedNext.startsWith("/") && !resolvedNext.startsWith("//")
          ? resolvedNext
          : "/account";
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
    <div className="grid min-h-dvh w-full bg-white lg:h-dvh lg:grid-cols-12 lg:overflow-hidden">
      {/* Left Full-Height Brand Panel (Desktop) */}
      <aside className="hidden flex-col justify-between bg-brand-primary p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center rounded-xl bg-white/95 px-3 py-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-dark.png"
              alt="Anamika Garments"
              className="h-9 w-auto object-contain"
            />
          </Link>
        </div>

        <div className="max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Customer Portal
          </span>
          <h1 className="mt-5 text-3xl font-bold leading-tight !text-white xl:text-4xl">
            Clinical Apparel &amp; Institutional Uniforms
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Sign in to track your orders, download GST PDF invoices, and manage saved hospital or
            clinic delivery addresses.
          </p>
        </div>

        <div className="space-y-2 border-t border-white/20 pt-5 text-xs text-white/90">
          <p>• 22+ Medical &amp; Professional Wear Products</p>
          <p>• 13 Role-Coded Custom Name Plates</p>
          <p>• Pan-India Courier Tracking via NimbusPost</p>
        </div>
      </aside>

      {/* Right Full-Height Form Panel */}
      <main className="flex flex-col justify-between bg-white px-5 py-6 sm:px-10 lg:col-span-7 lg:px-16 lg:py-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-dark.png"
              alt="Anamika Garments"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <div className="hidden lg:block" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-border px-4 py-2 text-xs font-semibold text-brand-primary transition hover:bg-brand-mint"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Store</span>
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md py-4">
          <div>
            <h2 className="text-2xl font-bold text-brand-primary sm:text-3xl">
              {showReset ? "Reset Password" : "Sign In"}
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              {showReset
                ? "Enter your registered email to receive a reset link."
                : "Access your Anamika Garments customer account."}
            </p>
          </div>

          {!showReset ? (
            <>
              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@hospital.in"
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-brand-border bg-brand-bg px-4 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReset(true);
                        setResetEmail(email);
                        setResetMessage(null);
                        setResetError(null);
                      }}
                      className="text-xs font-semibold text-brand-secondary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="min-h-[46px] w-full rounded-xl border border-brand-border bg-brand-bg px-4 pr-12 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-xl text-brand-secondary hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-brand-border pt-4 text-xs text-brand-muted">
                <span>
                  New here?{" "}
                  <Link
                    href="/account/register"
                    className="font-semibold text-brand-secondary hover:underline"
                  >
                    Create an account
                  </Link>
                </span>
                <Link
                  href="/track-order"
                  className="font-semibold text-brand-primary underline underline-offset-4"
                >
                  Track guest order
                </Link>
              </div>
            </>
          ) : (
            <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
              {resetError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  {resetError}
                </div>
              )}
              {resetMessage && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  {resetMessage}
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
                >
                  Registered Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="doctor@hospital.in"
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-brand-border bg-brand-bg px-4 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowReset(false)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-brand-border px-4 text-xs font-semibold text-brand-primary"
                >
                  Back to Sign In
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-primary-button px-4 text-xs font-semibold text-brand-button-text disabled:opacity-60"
                >
                  {resetLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{resetLoading ? "Sending..." : "Send Link"}</span>
                </button>
              </div>

              <p className="flex items-center gap-1.5 pt-2 text-xs text-brand-muted">
                <KeyRound className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                Reset links expire in 1 hour for your account security.
              </p>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-brand-muted">
          Anamika Garments • Clinical Apparel &amp; Institutional Uniforms
        </p>
      </main>
    </div>
  );
}
