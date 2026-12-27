import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/modules/auth/session";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { GUEST_CART_COOKIE_NAME } from "@/modules/cart/service";

async function safeGetSessionAndCartCount(): Promise<{
  cartCount: number;
  isLoggedIn: boolean;
  customerName: string | null;
}> {
  if (!process.env.DATABASE_URL) {
    return { cartCount: 0, isLoggedIn: false, customerName: null };
  }

  try {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;
    const sessionUser = await getSessionUser().catch(() => null);
    const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;
    const customerName = sessionUser?.type === "CUSTOMER" ? sessionUser.name : null;
    const isLoggedIn = Boolean(customerId);

    if (!customerId && !guestToken) {
      return { cartCount: 0, isLoggedIn, customerName };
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
      return { cartCount: 0, isLoggedIn, customerName };
    }

    return {
      cartCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      isLoggedIn,
      customerName,
    };
  } catch {
    return { cartCount: 0, isLoggedIn: false, customerName: null };
  }
}

export default async function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ branding }, { cartCount, isLoggedIn, customerName }] = await Promise.all([
    getPublishedThemeAndBranding(),
    safeGetSessionAndCartCount(),
  ]);

  const whatsappDigits = branding.whatsappNumber.replace(/\D/g, "") || "919834448250";

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg text-brand-text">
      <Header
        branding={branding}
        cartCount={cartCount}
        isLoggedIn={isLoggedIn}
        customerName={customerName}
      />
      <main className="flex-1">{children}</main>
      <Footer branding={branding} />
      <a
        href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
          `Hello ${branding.storeName}, I have a query about medical uniforms.`
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-20 right-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#25D366] px-4 font-heading text-xs font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-[#1EBE5D] md:bottom-6 md:right-6"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 32 32"
          className="h-5 w-5 fill-current"
          aria-hidden="true"
        >
          <path d="M16.002 3C8.832 3 3 8.832 3 16c0 2.293.6 4.53 1.737 6.504L3 29l6.654-1.71A12.94 12.94 0 0 0 16.002 29C23.17 29 29 23.168 29 16S23.17 3 16.002 3zm0 23.72a10.67 10.67 0 0 1-5.442-1.49l-.39-.232-3.95 1.015 1.055-3.85-.254-.396A10.675 10.675 0 0 1 5.28 16c0-5.912 4.81-10.72 10.722-10.72 5.91 0 10.718 4.808 10.718 10.72 0 5.91-4.808 10.72-10.718 10.72zm5.88-8.03c-.322-.16-1.904-.94-2.2-1.048-.295-.108-.51-.16-.724.162-.215.32-.83 1.046-1.018 1.26-.188.216-.375.242-.697.08-.322-.16-1.36-.502-2.59-1.6-.958-.854-1.605-1.908-1.793-2.23-.188-.32-.02-.495.14-.655.145-.144.322-.376.483-.564.16-.188.215-.322.322-.537.107-.215.054-.403-.027-.564-.08-.16-.724-1.745-.992-2.388-.26-.628-.526-.543-.724-.553l-.617-.01c-.214 0-.563.08-.858.402-.295.322-1.126 1.1-1.126 2.683 0 1.583 1.153 3.112 1.314 3.327.16.215 2.27 3.465 5.498 4.86.768.33 1.368.528 1.835.676.77.245 1.473.21 2.027.127.618-.092 1.904-.778 2.172-1.53.268-.752.268-1.396.188-1.53-.08-.135-.295-.216-.617-.376z" />
        </svg>
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
