"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, scope: "admin" }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next") || "/admin";
      const safeNext = nextParam.startsWith("/admin") ? nextParam : "/admin";

      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Unable to reach authentication service. Check database connectivity.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-brand-bg px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-brand-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-dark.png"
            alt="Anamika Garments"
            className="h-16 w-auto object-contain"
          />
          <h1 className="mt-3 font-heading text-xl font-bold text-brand-primary">Admin Sign In</h1>
          <p className="text-xs text-brand-muted">
            Anamika Garments Staff &amp; Operations Console
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-brand-primary">
              Staff Email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@anamikagarments.in"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-brand-primary"
            >
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your staff password"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-brand-primary-button px-5 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In to Admin"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-brand-border pt-4 text-xs text-brand-muted">
          <Link href="/" className="font-semibold text-brand-secondary hover:underline">
            Return to Storefront
          </Link>
          <span>Role-based access protected</span>
        </div>
      </div>
    </main>
  );
}
