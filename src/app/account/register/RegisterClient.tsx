"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";

export function RegisterClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to create account.");
        return;
      }

      router.push("/account");
      router.refresh();
    } catch {
      setError("Network error while creating your account. Please try again.");
    } finally {
      setLoading(false);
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
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            New Account
          </span>
          <h1 className="mt-5 text-3xl font-bold leading-tight !text-white xl:text-4xl">
            Join Anamika Garments
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Save your clinic or hospital delivery addresses, keep a wishlist, and access GST
            invoices anytime.
          </p>
        </div>

        <div className="space-y-2 border-t border-white/20 pt-5 text-xs text-white/90">
          <p>• Fast Repeat Ordering for Medical Staff</p>
          <p>• Instant GST PDF Invoice Downloads</p>
          <p>• Live Shipment Tracking Updates</p>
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
              Create Account
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Quick registration for doctors, nurses, and students.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="register-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
                >
                  Full Name *
                </label>
                <input
                  id="register-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Ananya Deshmukh"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="register-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
                >
                  Mobile (Optional)
                </label>
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Email Address *
              </label>
              <input
                id="register-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ananya@clinic.in"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-4 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Password (Min. 8 Characters) *
              </label>
              <div className="relative mt-1.5">
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-4 pr-12 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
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
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 border-t border-brand-border pt-4 text-center text-xs text-brand-muted">
            Already have an account?{" "}
            <Link
              href="/account/login"
              className="font-semibold text-brand-secondary hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-brand-muted">
          Anamika Garments • Clinical Apparel &amp; Institutional Uniforms
        </p>
      </main>
    </div>
  );
}
