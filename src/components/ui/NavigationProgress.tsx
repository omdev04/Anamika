"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Shows an immediate custom circular loader + slim top bar whenever the user
 * navigates between internal routes, eliminating the feeling of a frozen click.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);

  const routeKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    setNavigating(false);
  }, [routeKey]);

  useEffect(() => {
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;

    function handleClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("http") ||
        anchor.target === "_blank"
      ) {
        return;
      }

      const nextUrl = new URL(href, window.location.origin);
      const currentUrl = new URL(window.location.href);
      if (nextUrl.pathname !== currentUrl.pathname || nextUrl.search !== currentUrl.search) {
        setNavigating(true);
        if (safetyTimer) clearTimeout(safetyTimer);
        safetyTimer = setTimeout(() => setNavigating(false), 12_000);
      }
    }

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (safetyTimer) clearTimeout(safetyTimer);
    };
  }, []);

  if (!navigating) {
    return null;
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden bg-brand-primary/15"
      >
        <div className="h-full w-2/3 animate-pulse rounded-r-full bg-brand-secondary" />
      </div>

      <div
        role="status"
        aria-live="polite"
        aria-label="Loading page"
        className="pointer-events-none fixed inset-0 z-[95] flex items-center justify-center bg-brand-bg/35 backdrop-blur-[1px]"
      >
        <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-brand-border bg-white/95 px-6 py-5 shadow-lg">
          <div className="relative flex h-12 w-12 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute h-12 w-12 rounded-full border-[3px] border-brand-primary/15"
            />
            <span
              aria-hidden="true"
              className="h-12 w-12 animate-spin rounded-full border-[3px] border-transparent border-t-brand-primary border-r-brand-secondary"
              style={{ animationDuration: "0.85s" }}
            />
            <span
              aria-hidden="true"
              className="absolute h-7 w-7 animate-spin rounded-full border-2 border-transparent border-b-brand-accent"
              style={{ animationDuration: "1.35s", animationDirection: "reverse" }}
            />
            <span
              aria-hidden="true"
              className="absolute h-2 w-2 animate-pulse rounded-full bg-brand-primary"
            />
          </div>
          <span className="font-heading text-xs font-semibold tracking-wide text-brand-primary">
            Loading...
          </span>
        </div>
      </div>
    </>
  );
}
