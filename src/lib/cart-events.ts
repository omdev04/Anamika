export const CART_UPDATED_EVENT = "anamika:cart-updated";

export interface CartCountSummaryLike {
  items?: Array<{ quantity?: number }>;
}

export function computeCartItemCount(summary: CartCountSummaryLike | null | undefined): number | undefined {
  if (!summary || !Array.isArray(summary.items)) return undefined;
  return summary.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

/**
 * Broadcasts an updated cart item count so the storefront Header badge
 * updates immediately without requiring a full page reload.
 */
export function notifyCartUpdated(summary?: CartCountSummaryLike | number | null): void {
  if (typeof window === "undefined") return;
  const count = typeof summary === "number" ? summary : computeCartItemCount(summary);
  window.dispatchEvent(new CustomEvent<{ count?: number }>(CART_UPDATED_EVENT, { detail: { count } }));
}
