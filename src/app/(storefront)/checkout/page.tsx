import type { Metadata } from "next";
import { cookies } from "next/headers";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";
import { getSessionUser } from "@/modules/auth/session";
import {
  GUEST_CART_COOKIE_NAME,
  getOrCreateCart,
  recalculateCart,
  type CartSummary,
} from "@/modules/cart/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout | Anamika Garments",
  description: "Complete your order with online payment or Cash on Delivery.",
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

async function safeLoadCheckoutContext() {
  if (!process.env.DATABASE_URL) {
    return { summary: EMPTY_SUMMARY, sessionUser: null };
  }

  try {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
    const sessionUser = await getSessionUser().catch(() => null);
    const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;

    if (!customerId && !guestToken) {
      return { summary: EMPTY_SUMMARY, sessionUser };
    }

    const cart = await getOrCreateCart({ customerId, guestToken });
    const summary = await recalculateCart(cart.id);
    return { summary, sessionUser };
  } catch {
    return { summary: EMPTY_SUMMARY, sessionUser: null };
  }
}

export default async function CheckoutPage() {
  const { summary, sessionUser } = await safeLoadCheckoutContext();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-6">
        <span className="rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
          Secure Checkout
        </span>
        <h1 className="mt-2 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
          Checkout
        </h1>
      </div>

      <CheckoutClient
        initialSummary={summary}
        customerEmail={sessionUser?.type === "CUSTOMER" ? sessionUser.email : null}
        customerName={sessionUser?.type === "CUSTOMER" ? sessionUser.name : null}
        customerPhone={sessionUser?.type === "CUSTOMER" ? sessionUser.phone : null}
      />
    </div>
  );
}
