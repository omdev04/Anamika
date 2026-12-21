export const CART_UPDATED_EVENT = "anamika:cart-updated";
export const CART_COUNT_STORAGE_KEY = "anamika_cart_count";

export interface CartCountSummaryLike {
  itemCount?: number;
  items?: Array<{ quantity?: number }>;
}

export interface CartUpdatedDetail {
  count?: number;
  delta?: number;
}

export function computeCartItemCount(summary: CartCountSummaryLike | null | undefined): number | undefined {
  if (!summary) return undefined;
  if (typeof summary.itemCount === "number" && Number.isFinite(summary.itemCount)) {
    return Math.max(0, summary.itemCount);
  }
  if (!Array.isArray(summary.items)) return undefined;
  return summary.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export function readCachedCartCount(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CART_COUNT_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
  } catch {
    return null;
  }
}

export function writeCachedCartCount(count: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_COUNT_STORAGE_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Broadcasts an updated authoritative cart item count and caches it in localStorage
 * so the navbar badge updates immediately with zero flash across navigations.
 */
export function notifyCartUpdated(summary?: CartCountSummaryLike | number | null): void {
  if (typeof window === "undefined") return;
  const count = typeof summary === "number" ? summary : computeCartItemCount(summary);
  if (typeof count === "number") {
    writeCachedCartCount(count);
  }
  window.dispatchEvent(new CustomEvent<CartUpdatedDetail>(CART_UPDATED_EVENT, { detail: { count } }));
}

/**
 * Optimistically increments or decrements the navbar cart badge in 0ms
 * while the backend request completes (call with -delta to roll back on error).
 */
export function notifyCartDelta(delta: number): void {
  if (typeof window === "undefined" || !delta) return;
  const cached = readCachedCartCount();
  if (cached !== null) {
    writeCachedCartCount(Math.max(0, cached + delta));
  }
  window.dispatchEvent(new CustomEvent<CartUpdatedDetail>(CART_UPDATED_EVENT, { detail: { delta } }));
}
