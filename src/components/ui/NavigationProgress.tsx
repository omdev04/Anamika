"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Displays a slim top progress bar immediately when navigating between routes
 * so slow database-backed pages give instant visual feedback.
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
      }
    }

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  if (!navigating) {
    return null;
  }

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden bg-brand-primary/15"
    >
      <div className="h-full w-2/3 animate-pulse rounded-r-full bg-brand-secondary transition-all duration-300" />
    </div>
  );
}
