"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import type { StoreBrandingData } from "@/modules/branding/service";
import { CART_UPDATED_EVENT, computeCartItemCount } from "@/lib/cart-events";

interface HeaderProps {
  branding: StoreBrandingData;
  cartCount?: number;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/name-plates", label: "Name Plates" },
  { href: "/profession/doctors", label: "Professions" },
  { href: "/size-chart", label: "Size Chart" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header({ branding, cartCount = 0 }: HeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [liveCartCount, setLiveCartCount] = useState(cartCount);
  const lastScrollY = useRef(0);

  useEffect(() => {
    setLiveCartCount(cartCount);
  }, [cartCount]);

  useEffect(() => {
    const onCartUpdated = async (event: Event) => {
      const customEvent = event as CustomEvent<{ count?: number }>;
      if (typeof customEvent.detail?.count === "number") {
        setLiveCartCount(customEvent.detail.count);
        return;
      }
      try {
        const res = await fetch("/api/cart", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const next = computeCartItemCount(data);
          if (typeof next === "number") setLiveCartCount(next);
        }
      } catch {
        // Ignore network errors while syncing badge
      }
    };

    window.addEventListener(CART_UPDATED_EVENT, onCartUpdated);
    return () => window.removeEventListener(CART_UPDATED_EVENT, onCartUpdated);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setHeaderVisible(true);
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      if (mobileOpen) {
        setHeaderVisible(true);
        return;
      }
      const currentY = window.scrollY;
      if (currentY <= 60) {
        setHeaderVisible(true);
      } else if (currentY > lastScrollY.current + 8 && currentY > 100) {
        setHeaderVisible(false);
      } else if (currentY < lastScrollY.current - 6) {
        setHeaderVisible(true);
      }
      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [mobileOpen]);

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
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b border-brand-border bg-white text-brand-text shadow-[0_2px_14px_rgba(36,20,27,0.08)] transition-transform duration-300 ease-out ${
          headerVisible || mobileOpen ? "translate-y-0" : "-translate-y-full"
        }`}
      >
      {/* Top Announcement & Utility Bar */}
      <div className="bg-brand-footer text-[11px] text-white/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6 lg:px-8">
          <p className="min-w-0 truncate font-medium tracking-wide">
            <span className="mr-1.5 text-amber-300">✦</span>
            Pan-India Delivery &bull; Medical Aprons, Scrubs, Nursing Uniforms &amp; Custom Name Plates
          </p>
          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <Link href="/track-order" className="whitespace-nowrap transition hover:text-amber-200">
              Track Order
            </Link>
            <span className="text-white/25" aria-hidden="true">|</span>
            <Link href="/account" className="whitespace-nowrap transition hover:text-amber-200">
              My Account
            </Link>
          </div>
        </div>
      </div>

      {/* Main E-Commerce Navigation Bar */}
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-[70px] items-center justify-between gap-3 sm:h-[78px] sm:gap-5">
          {/* Left: Mobile Menu Toggle + Brand Logo */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="mobile-menu-toggle"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-bg text-brand-primary transition hover:border-brand-primary/40 hover:bg-brand-mint lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              href="/"
              className="flex min-h-[44px] shrink-0 items-center py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png"
                alt={branding.storeName}
                className="h-12 w-auto object-contain sm:h-[60px]"
              />
            </Link>
          </div>

          {/* Center: Segmented Navigation Rail */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-0.5 rounded-full border border-brand-border bg-brand-bg/90 p-1 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3.5 py-2 font-heading text-xs font-semibold tracking-wide transition duration-150 xl:px-4 ${
                    active
                      ? "bg-brand-primary text-white shadow-sm"
                      : "text-brand-text/85 hover:bg-white hover:text-brand-primary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Uniform Utility & Action Cluster */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/shop"
              aria-label="Search products"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-bg/70 text-brand-text/80 transition hover:border-brand-primary/35 hover:bg-brand-mint hover:text-brand-primary"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/account"
              aria-label="My account"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-brand-bg/70 text-brand-text/80 transition hover:border-brand-primary/35 hover:bg-brand-mint hover:text-brand-primary sm:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/cart"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-brand-border bg-brand-bg/70 px-4 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary/40 hover:bg-brand-mint"
            >
              <ShoppingBag className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-primary px-1.5 font-mono text-[11px] font-bold text-white">
                {liveCartCount}
              </span>
            </Link>

            <Link
              href="/bulk-orders"
              className="hidden h-10 items-center whitespace-nowrap rounded-full bg-brand-primary px-5 font-heading text-xs font-bold tracking-wide text-white shadow-sm transition hover:bg-brand-secondary md:inline-flex"
            >
              Bulk Orders
            </Link>
          </div>
        </div>
      </div>
      </header>

      {/* Mobile & Tablet Slide-Over Drawer (outside <header> so transform doesn't clip fixed height) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            data-testid="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 flex h-dvh w-72 max-w-[85vw] flex-col bg-white p-5 text-brand-text shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-brand-border pb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png"
                alt={branding.storeName}
                className="h-12 w-auto object-contain"
              />
              <button
                type="button"
                data-testid="mobile-menu-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-brand-border bg-white text-brand-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto">
              {NAV_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex min-h-[44px] items-center rounded-md px-3.5 font-heading text-sm font-semibold transition ${
                      active
                        ? "bg-brand-primary text-white"
                        : "text-brand-primary hover:bg-brand-mint"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="my-2 border-t border-brand-border" />
              <Link
                href="/track-order"
                className="flex min-h-[44px] items-center rounded-md px-3.5 font-heading text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                Track Order
              </Link>
              <Link
                href="/account"
                className="flex min-h-[44px] items-center rounded-md px-3.5 font-heading text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                My Account
              </Link>
            </nav>

            <div className="mt-4 border-t border-brand-border pt-4">
              <Link
                href="/bulk-orders"
                className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-brand-primary px-4 font-heading text-sm font-semibold text-white"
              >
                Request Bulk Quote
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
