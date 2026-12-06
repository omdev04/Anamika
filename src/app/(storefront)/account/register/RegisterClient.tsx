"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, UserPlus } from "lucide-react";

export function RegisterClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:py-14">
      <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          New Account
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Create Customer Account
        </h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          Save delivery addresses, keep a wishlist, and access GST invoices anytime.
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
          <div>
            <label
              htmlFor="register-name"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dr. Ananya Deshmukh"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Email Address
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ananya@clinic.in"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="register-phone"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Mobile Number (Optional)
            </label>
            <input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/30 px-3.5 text-sm text-brand-text outline-none transition focus:border-brand-secondary focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
            >
              Password (Min. 8 Characters)
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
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
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create Account</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-brand-border pt-5 text-center text-sm text-brand-muted">
          Already have an account?{" "}
          <Link
            href="/account/login"
            className="inline-flex min-h-[44px] items-center font-heading font-semibold text-brand-secondary hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
