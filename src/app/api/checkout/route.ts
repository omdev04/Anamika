import { NextResponse } from "next/server";
import { PaymentMethod, PaymentStatus } from "@prisma/client";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, getSessionUser } from "@/modules/auth/session";
import {
  CartNotFoundError,
  CartValidationError,
  GUEST_CART_COOKIE_NAME,
  InsufficientStockError,
  getOrCreateCart,
} from "@/modules/cart/service";
import {
  CheckoutConflictError,
  CheckoutValidationError,
  clearCartAfterCheckout,
  placeOrder,
} from "@/modules/checkout/service";
import { sendOrderEmail } from "@/modules/notifications/email";
import {
  RazorpayConfigError,
  createRazorpayOrder,
} from "@/modules/payments/razorpay";

const CHECKOUT_RATE_LIMIT = 20;
const CHECKOUT_WINDOW_MS = 15 * 60 * 1000;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function extractCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    if (part.slice(0, idx).trim() === name) {
      const val = part.slice(idx + 1).trim();
      if (!val) return undefined;
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return undefined;
}

const addressSchema = z.object({
  fullName: z.string().trim().min(1),
  phone: z.string().trim().min(10),
  addressLine1: z.string().trim().min(1),
  addressLine2: z.string().trim().optional(),
  landmark: z.string().trim().optional(),
  city: z.string().trim().min(1),
  state: z.string().trim().min(1),
  stateCode: z.string().trim().optional(),
  pincode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit pincode is required"),
  country: z.string().trim().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .max(32)
    .optional()
    .refine((val) => !val || GSTIN_REGEX.test(val), {
      message: "Please enter a valid 15-character GSTIN",
    }),
});

const checkoutSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128),
  paymentMethod: z.literal(PaymentMethod.RAZORPAY, {
    errorMap: () => ({
      message: "Cash on Delivery is not available. Only online payment via Razorpay is accepted.",
    }),
  }),
  policyAccepted: z.boolean().refine((v) => v === true, {
    message: "Please confirm the size chart and exchange policy before placing your order.",
  }),
  guestEmail: z.string().trim().email().optional(),
  guestPhone: z.string().trim().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .max(32)
    .optional()
    .refine((val) => !val || GSTIN_REGEX.test(val), {
      message: "Please enter a valid 15-character GSTIN",
    }),
  couponCode: z.string().trim().max(64).optional(),
  customerNotes: z.string().trim().max(500).optional(),
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
});

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rl = checkRateLimit(
    `checkout:${ip}`,
    CHECKOUT_RATE_LIMIT,
    CHECKOUT_WINDOW_MS
  );
  if (!rl.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many checkout attempts. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid checkout payload" },
      { status: 400 }
    );
  }

  try {
    const sessionUser = await getSessionUser(req).catch(() => null);
    const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;
    const guestToken = extractCookie(req, GUEST_CART_COOKIE_NAME);

    const cart = await getOrCreateCart({ customerId, guestToken });
    const data = parsed.data;

    const result = await placeOrder({
      cartId: cart.id,
      idempotencyKey: data.idempotencyKey,
      paymentMethod: data.paymentMethod,
      policyAccepted: data.policyAccepted,
      customerId,
      guestEmail: data.guestEmail ?? sessionUser?.email,
      guestPhone: data.guestPhone ?? sessionUser?.phone ?? data.shippingAddress.phone,
      gstin: data.gstin,
      couponCode: data.couponCode,
      customerNotes: data.customerNotes,
      shippingAddress: data.shippingAddress,
      billingAddress: data.billingAddress,
    });

    let razorpayOrder: {
      keyId: string;
      razorpayOrderId: string;
      amount: number;
      currency: string;
    } | null = null;

    if (
      result.order.paymentMethod === PaymentMethod.RAZORPAY &&
      result.order.paymentStatus !== PaymentStatus.PAID
    ) {
      razorpayOrder = await createRazorpayOrder({
        id: result.order.id,
        orderNumber: result.order.orderNumber,
        grandTotal: Number(result.order.grandTotal),
      });
      await clearCartAfterCheckout(cart.id).catch(() => undefined);
    }

    if (!result.deduplicated && result.order.paymentMethod === PaymentMethod.COD) {
      const recipientEmail = result.order.guestEmail || sessionUser?.email || "";
      if (recipientEmail) {
        void sendOrderEmail("ORDER_CONFIRMED", {
          to: recipientEmail,
          orderNumber: result.order.orderNumber,
          grandTotal: Number(result.order.grandTotal).toFixed(2),
        }).catch(() => undefined);
      }
      void sendOrderEmail("ADMIN_NEW_ORDER", {
        orderNumber: result.order.orderNumber,
        grandTotal: Number(result.order.grandTotal).toFixed(2),
      }).catch(() => undefined);
    }

    return NextResponse.json(
      {
        deduplicated: result.deduplicated,
        accessToken: result.accessToken,
        razorpay: razorpayOrder,
        order: {
          id: result.order.id,
          orderNumber: result.order.orderNumber,
          orderStatus: result.order.orderStatus,
          paymentStatus: result.order.paymentStatus,
          paymentMethod: result.order.paymentMethod,
          subtotal: Number(result.order.subtotal),
          discountTotal: Number(result.order.discountTotal),
          shippingTotal: Number(result.order.shippingTotal),
          taxTotal: Number(result.order.taxTotal),
          cgstTotal: Number(result.order.cgstTotal),
          sgstTotal: Number(result.order.sgstTotal),
          igstTotal: Number(result.order.igstTotal),
          grandTotal: Number(result.order.grandTotal),
          policyAcceptedAt: result.order.policyAcceptedAt,
          items: result.order.items.map((item) => ({
            id: item.id,
            sku: item.sku,
            productName: item.productName,
            variantTitle: item.variantTitle,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            lineTotal: Number(item.lineTotal),
            isCustomised: item.isCustomised,
          })),
        },
      },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (error) {
    if (
      error instanceof CheckoutValidationError ||
      error instanceof CheckoutConflictError ||
      error instanceof CartValidationError ||
      error instanceof CartNotFoundError ||
      error instanceof InsufficientStockError ||
      error instanceof RazorpayConfigError
    ) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to place order. Please try again." },
      { status: 500 }
    );
  }
}
