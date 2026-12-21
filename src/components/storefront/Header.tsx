"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import type { StoreBrandingData } from "@/modules/branding/service";
import {
  CART_UPDATED_EVENT,
  computeCartItemCount,
  writeCachedCartCount,
  type CartUpdatedDetail,
} from "@/lib/cart-events";

interface HeaderProps {
  branding: StoreBrandingData;
  cartCount?: number;
  isLoggedIn?: boolean;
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

export function Header({ branding, cartCount = 0, isLoggedIn = false }: HeaderProps) {
  const accountHref = isLoggedIn ? "/account" : "/account/login";
  const accountLabel = isLoggedIn ? "My Account" : "Sign In";
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [liveCartCount, setLiveCartCount] = useState(cartCount);
  const [cartBump, setCartBump] = useState(false);
  const lastScrollY = useRef(0);
  const prevCartCount = useRef(cartCount);

  useEffect(() => {
    setLiveCartCount(cartCount);
    writeCachedCartCount(cartCount);
  }, [cartCount]);

  useEffect(() => {
    if (liveCartCount !== prevCartCount.current) {
      prevCartCount.current = liveCartCount;
      setCartBump(true);
      const timer = window.setTimeout(() => setCartBump(false), 380);
      return () => window.clearTimeout(timer);
    }
  }, [liveCartCount]);

  useEffect(() => {
    const onCartUpdated = async (event: Event) => {
      const customEvent = event as CustomEvent<CartUpdatedDetail>;
      if (typeof customEvent.detail?.count === "number") {
        setLiveCartCount(customEvent.detail.count);
        writeCachedCartCount(customEvent.detail.count);
        return;
      }
      if (typeof customEvent.detail?.delta === "number") {
        const delta = customEvent.detail.delta;
        setLiveCartCount((prev) => {
          const next = Math.max(0, prev + delta);
          writeCachedCartCount(next);
          return next;
        });
        return;
      }
      try {
        const res = await fetch("/api/cart", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const next = computeCartItemCount(data);
          if (typeof next === "number") {
            setLiveCartCount(next);
            writeCachedCartCount(next);
          }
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
      setIsScrolled(currentY > 12);

      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (currentY / docHeight) * 100)) : 0;
      setScrollProgress(pct);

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
        className={`sticky top-0 z-40 w-full border-b bg-white text-brand-text transition-all duration-300 ease-out ${
          isScrolled
            ? "border-brand-border shadow-[0_6px_22px_rgba(36,20,27,0.10)]"
            : "border-brand-border/70 shadow-[0_1px_10px_rgba(36,20,27,0.05)]"
        } ${headerVisible || mobileOpen ? "translate-y-0" : "-translate-y-full"}`}
      >
        {/* Slim Announcement Bar */}
        <div className="bg-brand-footer text-[11px] text-white/90">
          <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-1.5 sm:justify-between sm:px-6 lg:px-8">
            <p className="truncate text-center font-medium tracking-wide sm:text-left">
              Pan-India Delivery &bull; Aprons, Scrubs, Nursing Uniforms &amp; Name Plates
            </p>
            <div className="hidden shrink-0 items-center gap-4 sm:flex">
              <Link href="/track-order" className="whitespace-nowrap transition hover:text-amber-200">
                Track Order
              </Link>
              <span className="text-white/25" aria-hidden="true">|</span>
              <Link href="/bulk-orders" className="whitespace-nowrap transition hover:text-amber-200">
                Bulk Enquiries
              </Link>
            </div>
          </div>
        </div>

        {/* Main Responsive Navbar */}
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          {/* Mobile & Tablet (< lg): Symmetrical 3-column bar (≡ | LOGO | User Cart) */}
          <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:hidden">
            {/* Left: Clean Hamburger Button */}
            <div className="flex items-center justify-start">
              <button
                type="button"
                data-testid="mobile-menu-toggle"
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-brand-primary transition duration-150 hover:bg-brand-mint/70 active:scale-90"
              >
                <Menu className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>

            {/* Center: Perfectly Centered Brand Logo */}
            <Link
              href="/"
              className="flex items-center justify-center py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png"
                alt={branding.storeName}
                className="h-11 w-auto object-contain sm:h-12"
              />
            </Link>

            {/* Right: Minimal Icon-Only Actions */}
            <div className="flex items-center justify-end gap-0.5 sm:gap-1.5">
              <Link
                href="/shop"
                aria-label="Search products"
                className="hidden h-10 w-10 items-center justify-center rounded-full text-brand-primary transition hover:bg-brand-mint/70 sm:inline-flex"
              >
                <Search className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
              </Link>

              <Link
                href={accountHref}
                prefetch={true}
                aria-label={accountLabel}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-primary transition hover:bg-brand-mint/70"
              >
                <User className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
              </Link>

              <Link
                href="/cart"
                aria-label={`Cart (${liveCartCount} items)`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-primary transition duration-150 hover:bg-brand-mint/70 active:scale-90"
              >
                <ShoppingBag className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
                {liveCartCount > 0 && (
                  <span
                    className={`absolute right-1 top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-primary px-1 font-mono text-[10px] font-bold leading-none text-white transition-transform duration-300 ${
                      cartBump ? "scale-125 bg-brand-accent" : "scale-100"
                    }`}
                  >
                    {liveCartCount > 99 ? "99+" : liveCartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Desktop (>= lg): Clean Logo | Links | Minimal Utility Actions */}
          <div className="hidden h-[72px] items-center justify-between gap-6 lg:flex">
            <Link
              href="/"
              className="flex shrink-0 items-center py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png"
                alt={branding.storeName}
                className="h-12 w-auto object-contain xl:h-[52px]"
              />
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-1 xl:gap-2">
              {NAV_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative whitespace-nowrap px-3 py-2 font-heading text-[13px] font-semibold tracking-wide transition-colors duration-200 ${
                      active
                        ? "text-brand-primary"
                        : "text-brand-text/75 hover:text-brand-primary"
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-3 bottom-0.5 h-[2px] origin-left rounded-full bg-brand-primary transition-transform duration-200 ease-out ${
                        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/shop"
                aria-label="Search products"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-primary transition hover:bg-brand-mint/70"
              >
                <Search className="h-[19px] w-[19px]" strokeWidth={1.85} aria-hidden="true" />
              </Link>

              <Link
                href={accountHref}
                prefetch={true}
                aria-label={accountLabel}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-primary transition hover:bg-brand-mint/70"
              >
                <User className="h-[19px] w-[19px]" strokeWidth={1.85} aria-hidden="true" />
              </Link>

              <Link
                href="/cart"
                aria-label={`Cart (${liveCartCount} items)`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-primary transition duration-150 hover:bg-brand-mint/70 active:scale-90"
              >
                <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.85} aria-hidden="true" />
                {liveCartCount > 0 && (
                  <span
                    className={`absolute right-1 top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-primary px-1 font-mono text-[10px] font-bold leading-none text-white transition-transform duration-300 ${
                      cartBump ? "scale-125 bg-brand-accent" : "scale-100"
                    }`}
                  >
                    {liveCartCount > 99 ? "99+" : liveCartCount}
                  </span>
                )}
              </Link>

              <Link
                href="/bulk-orders"
                className="ml-2 inline-flex h-9 items-center whitespace-nowrap rounded-full bg-brand-primary px-4 font-heading text-xs font-semibold tracking-wide text-white transition duration-150 hover:-translate-y-px hover:bg-brand-secondary hover:shadow-sm active:translate-y-0 active:scale-95"
              >
                Bulk Orders
              </Link>
            </div>
          </div>
        </div>

        {/* Subtle Scroll Progress Line */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full overflow-hidden bg-transparent"
        >
          <div
            className="h-full origin-left bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent transition-[width] duration-150 ease-out"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      {/* Mobile & Tablet Slide-Over Drawer (smooth slide + backdrop fade) */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 transition-opacity duration-300 lg:hidden ${
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
        <aside
          data-testid="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className={`fixed inset-y-0 left-0 flex h-dvh w-72 max-w-[82vw] flex-col bg-white p-5 text-brand-text shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
            <div className="flex items-center justify-between border-b border-brand-border pb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png"
                alt={branding.storeName}
                className="h-11 w-auto object-contain"
              />
              <button
                type="button"
                data-testid="mobile-menu-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-brand-primary transition hover:bg-brand-mint"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-4 flex flex-1 flex-col gap-0.5 overflow-y-auto">
              <Link
                href="/shop"
                className="mb-2 flex min-h-[42px] items-center gap-2.5 rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm text-brand-muted transition hover:border-brand-primary/40"
              >
                <Search className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <span>Search uniforms &amp; aprons...</span>
              </Link>

              {NAV_LINKS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex min-h-[44px] items-center rounded-xl px-3.5 font-heading text-sm font-semibold transition ${
                      active
                        ? "bg-brand-primary text-white"
                        : "text-brand-text hover:bg-brand-mint/70 hover:text-brand-primary"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="my-2 border-t border-brand-border" />
              <Link
                href="/track-order"
                className="flex min-h-[44px] items-center rounded-xl px-3.5 font-heading text-sm font-medium text-brand-text hover:bg-brand-mint/70 hover:text-brand-primary"
              >
                Track Order
              </Link>
              <Link
                href={accountHref}
                prefetch={true}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 font-heading text-sm font-medium text-brand-text hover:bg-brand-mint/70 hover:text-brand-primary"
              >
                {accountLabel}
              </Link>
            </nav>

            <div className="mt-4 border-t border-brand-border pt-4">
              <Link
                href="/bulk-orders"
                className="flex min-h-[44px] w-full items-center justify-center rounded-full bg-brand-primary px-4 font-heading text-sm font-semibold text-white transition hover:bg-brand-secondary active:scale-95"
              >
                Request Bulk Quote
              </Link>
            </div>
          </aside>
        </div>
    </>
  );
}
