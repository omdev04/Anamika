"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import type { StoreBrandingData } from "@/modules/branding/service";

interface HeaderProps {
  branding: StoreBrandingData;
  cartCount?: number;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/profession/doctors-interns", label: "Professions" },
  { href: "/size-chart", label: "Size Chart" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header({ branding, cartCount = 0 }: HeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="mobile-menu-toggle"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border bg-white text-brand-primary transition hover:border-brand-primary lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link href="/" className="flex min-h-[44px] items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-header text-white">
              {branding.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={branding.logoUrl}
                  alt={branding.storeName}
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M4 18H20M6 18V15H18V18M16 15V9C16 7.5 14.8 6.5 13 6.5H7.5C6.4 6.5 5.5 7.4 5.5 8.5V11H8.5V13.5M14.5 9.5H17.5M7 11V14.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="17.5" cy="9.5" r="1.25" fill="currentColor" />
                </svg>
              )}
            </span>
            <span className="font-heading text-base font-bold uppercase tracking-tight text-brand-primary sm:text-lg">
              {branding.storeName}
            </span>
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-brand-border bg-white p-1 lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-1.5 font-heading text-xs font-semibold transition ${
                  active
                    ? "bg-brand-primary text-white"
                    : "text-brand-primary hover:bg-brand-mint/60"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-border bg-white px-3.5 py-2 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Cart</span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-mint px-1.5 font-mono text-[11px] font-semibold text-brand-primary">
              {cartCount}
            </span>
          </Link>
          <Link
            href="/contact#bulk-enquiry"
            className="hidden min-h-[44px] items-center rounded-full border border-brand-primary px-4 py-2 font-heading text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white sm:inline-flex"
          >
            Bulk Enquiry
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            data-testid="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-brand-bg p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-brand-border pb-4">
              <span className="font-heading text-base font-bold uppercase text-brand-primary">
                {branding.storeName}
              </span>
              <button
                type="button"
                data-testid="mobile-menu-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border bg-white text-brand-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-4 flex flex-col gap-1.5">
              {NAV_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex min-h-[44px] items-center rounded-xl px-4 font-heading text-sm font-semibold transition ${
                      active
                        ? "bg-brand-primary text-white"
                        : "text-brand-primary hover:bg-brand-mint"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/faq"
                className="flex min-h-[44px] items-center rounded-xl px-4 font-heading text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                FAQ
              </Link>
              <Link
                href="/policies/no-return-policy"
                className="flex min-h-[44px] items-center rounded-xl px-4 font-heading text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                No-Return Policy
              </Link>
            </nav>

            <div className="mt-auto border-t border-brand-border pt-4">
              <p className="text-xs text-brand-muted">{branding.tagline}</p>
              <a
                href={`https://wa.me/${branding.whatsappNumber.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-full bg-brand-primary-button px-4 font-heading text-sm font-semibold text-brand-button-text"
              >
                WhatsApp Support
              </a>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
