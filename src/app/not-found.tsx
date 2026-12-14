import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brand-bg px-4 py-16 text-center text-brand-text">
      <Link href="/" className="mb-6 inline-block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/logo-dark.png"
          alt="Anamika Garments"
          className="h-16 w-auto object-contain"
        />
      </Link>

      <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-mint px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-widest text-brand-primary">
        404 • Page Not Found
      </span>

      <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
        We couldn&apos;t find that page
      </h1>

      <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-muted">
        The link you followed may be broken or the product may have been moved. Browse our medical
        aprons, OT scrubs, nursing uniforms, and custom name plates below.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-brand-primary px-6 font-heading text-sm font-semibold text-white shadow-sm transition hover:bg-brand-secondary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <Link
          href="/shop"
          className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-brand-border bg-white px-6 font-heading text-sm font-semibold text-brand-primary shadow-xs transition hover:bg-brand-mint"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Browse All Apparel</span>
        </Link>
      </div>
    </main>
  );
}
