import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/modules/auth/session";
import { AccountClient } from "./AccountClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your Anamika Garments profile, saved delivery addresses, wishlist, and order history.",
};

export default async function AccountPage() {
  if (!process.env.DATABASE_URL) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center sm:px-6">
        <div className="rounded-3xl border border-brand-border bg-white p-8">
          <h1 className="font-heading text-2xl font-bold text-brand-primary">
            Account Service Offline
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Customer account data is currently unavailable. Please sign in again once the database
            connection is configured.
          </p>
          <Link
            href="/account/login"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const sessionUser = await getSessionUser().catch(() => null);
  if (!sessionUser || sessionUser.type !== "CUSTOMER") {
    redirect("/account/login?next=/account");
  }

  const [customer, orders, addresses, wishlist] = await Promise.all([
    prisma.customer
      .findUnique({
        where: { id: sessionUser.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          gstin: true,
        },
      })
      .catch(() => null),
    prisma.order
      .findMany({
        where: { customerId: sessionUser.id },
        orderBy: { createdAt: "desc" },
        include: {
          items: { select: { id: true } },
          invoice: { select: { id: true } },
        },
      })
      .catch(() => []),
    prisma.customerAddress
      .findMany({
        where: { customerId: sessionUser.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      })
      .catch(() => []),
    prisma.wishlist
      .findUnique({
        where: { customerId: sessionUser.id },
        include: {
          items: {
            orderBy: { createdAt: "desc" },
            include: {
              variant: {
                include: {
                  product: {
                    select: {
                      name: true,
                      slug: true,
                      images: {
                        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                        take: 1,
                        select: { url: true },
                      },
                    },
                  },
                  inventory: {
                    select: {
                      quantityOnHand: true,
                      reservedQuantity: true,
                      allowBackorder: true,
                    },
                  },
                },
              },
            },
          },
        },
      })
      .catch(() => null),
  ]);

  if (!customer) {
    redirect("/account/login?next=/account");
  }

  return (
    <AccountClient
      initialProfile={customer}
      initialOrders={orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        grandTotal: Number(order.grandTotal),
        itemCount: order.items.length,
        createdAt: order.createdAt.toISOString(),
        hasInvoice: Boolean(order.invoice),
      }))}
      initialAddresses={addresses.map((addr) => ({
        id: addr.id,
        fullName: addr.fullName,
        phone: addr.phone,
        addressLine1: addr.addressLine1,
        addressLine2: addr.addressLine2,
        landmark: addr.landmark,
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
        country: addr.country,
        isDefault: addr.isDefault,
      }))}
      initialWishlist={(wishlist?.items ?? []).map((item) => ({
        id: item.id,
        variantId: item.variantId,
        sku: item.variant.sku,
        variantTitle: item.variant.title,
        price: Number(item.variant.price),
        productName: item.variant.product.name,
        productSlug: item.variant.product.slug,
        imageUrl: item.variant.product.images[0]?.url ?? null,
        inStock: item.variant.inventory
          ? item.variant.inventory.allowBackorder ||
            item.variant.inventory.quantityOnHand -
              item.variant.inventory.reservedQuantity >
              0
          : true,
      }))}
    />
  );
}
