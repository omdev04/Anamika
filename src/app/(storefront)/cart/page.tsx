import type { Metadata } from "next";
import { cookies } from "next/headers";
import { CartClient } from "@/components/storefront/CartClient";
import { getSessionUser } from "@/modules/auth/session";
import {
  GUEST_CART_COOKIE_NAME,
  getOrCreateCart,
  recalculateCart,
  type CartSummary,
} from "@/modules/cart/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shopping Cart | Anamika Garments",
  description: "Review your medical uniforms and personalised name plates before checkout.",
};

const EMPTY_SUMMARY: CartSummary = {
  cartId: "offline",
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountTotal: 0,
  shippingTotal: 0,
  taxTotal: 0,
  cgstTotal: 0,
  sgstTotal: 0,
  igstTotal: 0,
  grandTotal: 0,
  codEligible: true,
  codDisabledReason: null,
  appliedCouponCode: null,
  couponId: null,
  gstEnabled: false,
  freeShippingThreshold: 1499,
};

async function safeLoadCartSummary(): Promise<CartSummary> {
  if (!process.env.DATABASE_URL) {
    return EMPTY_SUMMARY;
  }

  try {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
    const sessionUser = await getSessionUser().catch(() => null);
    const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;

    if (!customerId && !guestToken) {
      return EMPTY_SUMMARY;
    }

    const cart = await getOrCreateCart({ customerId, guestToken });
    return await recalculateCart(cart.id);
  } catch {
    return EMPTY_SUMMARY;
  }
}

export default async function CartPage() {
  const summary = await safeLoadCartSummary();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-6">
        <span className="rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          Your Bag
        </span>
        <h1 className="mt-2 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Shopping Cart
        </h1>
      </div>

      <CartClient initialSummary={summary} />
    </div>
  );
}
