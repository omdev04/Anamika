import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/modules/auth/session";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { GUEST_CART_COOKIE_NAME } from "@/modules/cart/service";

async function safeGetCartCount(): Promise<number> {
  if (!process.env.DATABASE_URL) {
    return 0;
  }

  try {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
    const sessionUser = await getSessionUser().catch(() => null);
    const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;

    if (!customerId && !guestToken) {
      return 0;
    }

    const cart = customerId
      ? await prisma.cart.findFirst({
          where: { customerId },
          orderBy: { updatedAt: "desc" },
          select: { items: { select: { quantity: true } } },
        })
      : await prisma.cart.findUnique({
          where: { guestToken: guestToken! },
          select: { items: { select: { quantity: true } } },
        });

    if (!cart) {
      return 0;
    }

    return cart.items.reduce((sum, item) => sum + item.quantity, 0);
  } catch {
    return 0;
  }
}

export default async function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ branding }, cartCount] = await Promise.all([
    getPublishedThemeAndBranding(),
    safeGetCartCount(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg text-brand-text">
      <Header branding={branding} cartCount={cartCount} />
      <main className="flex-1">{children}</main>
      <Footer branding={branding} />
    </div>
  );
}
