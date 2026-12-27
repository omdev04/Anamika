import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, PackageCheck, ShieldAlert } from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";
import { PurchaseTracker } from "@/components/analytics/TrackingScripts";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/modules/auth/session";
import { POLICY_NOTICE, verifyOrderAccessToken } from "@/modules/checkout/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Confirmation | Anamika Garments",
  description: "View your Anamika Garments order confirmation and payment status.",
};

interface OrderSuccessPageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}

interface ParsedAddress {
  fullName?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
}

export default async function OrderSuccessPage({
  params,
  searchParams,
}: OrderSuccessPageProps) {
  const { orderNumber } = await params;
  const { token } = await searchParams;

  const order = process.env.DATABASE_URL
    ? await prisma.order
        .findUnique({
          where: { orderNumber },
          include: {
            items: {
              include: {
                customisation: true,
              },
            },
          },
        })
        .catch(() => null)
    : null;

  const sessionUser = await getSessionUser().catch(() => null);
  const tokenCheck = token ? verifyOrderAccessToken(orderNumber, token) : { valid: false };
  const isOwner =
    Boolean(order?.customerId) &&
    sessionUser?.type === "CUSTOMER" &&
    sessionUser.id === order?.customerId;

  if (!order || (!tokenCheck.valid && !isOwner)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-brand-border bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-rose/10 text-brand-rose">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-bold text-brand-primary">
            Order Not Found
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            We could not verify access to order{" "}
            <span className="font-mono font-semibold text-brand-primary">{orderNumber}</span>.
            Please check your confirmation link or sign in to your account.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  let shippingAddress: ParsedAddress = {};
  try {
    shippingAddress = JSON.parse(order.shippingAddressJson) as ParsedAddress;
  } catch {
    shippingAddress = {};
  }

  const isPaid = order.paymentStatus === "PAID";
  const isCod = order.paymentMethod === "COD";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full ${
              isPaid || isCod
                ? "bg-brand-mint text-brand-secondary"
                : "bg-amber-50 text-amber-600"
            }`}
          >
            {isPaid || isCod ? (
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            ) : (
              <Clock className="h-8 w-8" aria-hidden="true" />
            )}
          </div>

          <span className="mt-4 rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
            {isPaid
              ? "Payment Confirmed"
              : isCod
                ? "Cash on Delivery"
                : "Awaiting Payment Confirmation"}
          </span>

          <h1 className="mt-3 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
            {isPaid || isCod ? "Thank You for Your Order!" : "Order Received"}
          </h1>
          {(isPaid || isCod) && (
            <PurchaseTracker
              orderNumber={order.orderNumber}
              totalAmount={Number(order.grandTotal)}
            />
          )}

          <p className="mt-2 text-sm text-brand-muted">
            Order Number:{" "}
            <span className="font-mono font-bold text-brand-primary">
              {order.orderNumber}
            </span>
          </p>
        </div>

        <div className="mt-6 grid gap-4 rounded-2xl border border-brand-border bg-brand-bg/50 p-4 text-xs text-brand-text sm:grid-cols-3 sm:p-5">
          <div>
            <p className="font-heading text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Order Status
            </p>
            <p className="mt-1 font-semibold text-brand-primary">{order.orderStatus}</p>
          </div>
          <div>
            <p className="font-heading text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Payment Method
            </p>
            <p className="mt-1 font-semibold text-brand-primary">
              {order.paymentMethod} ({order.paymentStatus})
            </p>
          </div>
          <div>
            <p className="font-heading text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              Total Amount
            </p>
            <p className="mt-1 font-heading text-sm font-bold tabular-nums text-brand-primary">
              {formatInr(Number(order.grandTotal))}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
            Items Ordered ({order.items.length})
          </h2>
          <ul className="mt-3 divide-y divide-brand-border rounded-2xl border border-brand-border">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-heading text-sm font-semibold text-brand-primary">
                    {item.productName}
                  </p>
                  <p className="text-xs text-brand-muted">
                    {item.variantTitle} · SKU: <span className="font-mono">{item.sku}</span> · Qty:{" "}
                    {item.quantity}
                  </p>
                  {item.customisation && (
                    <p className="mt-1 text-xs text-brand-secondary">
                      Customised: {item.customisation.line1Text}
                      {item.customisation.line2Text ? ` — ${item.customisation.line2Text}` : ""}
                    </p>
                  )}
                </div>
                <div className="shrink-0 font-heading text-sm font-bold tabular-nums text-brand-primary">
                  {formatInr(Number(item.lineTotal))}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-brand-border p-4">
            <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              Shipping Address
            </h2>
            <div className="mt-2 space-y-0.5 text-xs text-brand-text">
              {shippingAddress.fullName && (
                <p className="font-semibold text-brand-primary">{shippingAddress.fullName}</p>
              )}
              {shippingAddress.addressLine1 && <p>{shippingAddress.addressLine1}</p>}
              {shippingAddress.addressLine2 && <p>{shippingAddress.addressLine2}</p>}
              <p>
                {[shippingAddress.city, shippingAddress.state, shippingAddress.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              {shippingAddress.phone && <p className="pt-1">Phone: {shippingAddress.phone}</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-brand-border p-4">
            <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              Price Summary
            </h2>
            <dl className="mt-2 space-y-1.5 text-xs text-brand-text">
              <div className="flex justify-between">
                <dt className="text-brand-muted">Subtotal</dt>
                <dd className="font-heading font-semibold tabular-nums">{formatInr(Number(order.subtotal))}</dd>
              </div>
              {Number(order.discountTotal) > 0 && (
                <div className="flex justify-between text-brand-secondary">
                  <dt>Discount</dt>
                  <dd className="font-heading font-semibold tabular-nums">-{formatInr(Number(order.discountTotal))}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-brand-muted">Shipping</dt>
                <dd className="font-heading font-semibold tabular-nums">
                  {Number(order.shippingTotal) === 0
                    ? "FREE"
                    : formatInr(Number(order.shippingTotal))}
                </dd>
              </div>
              {Number(order.taxTotal) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-brand-muted">GST</dt>
                  <dd className="font-heading font-semibold tabular-nums">{formatInr(Number(order.taxTotal))}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-brand-border pt-2 font-heading text-sm font-bold text-brand-primary">
                <dt>Grand Total</dt>
                <dd className="font-heading tabular-nums">{formatInr(Number(order.grandTotal))}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-brand-border bg-brand-bg/50 p-4 text-xs text-brand-muted">
          <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" aria-hidden="true" />
          <p>{POLICY_NOTICE}</p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text transition-opacity hover:opacity-90"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
