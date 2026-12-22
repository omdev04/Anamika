import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser, shouldUseSecureCookie } from "@/modules/auth/session";
import {
  CartNotFoundError,
  CartValidationError,
  GUEST_CART_COOKIE_NAME,
  InsufficientStockError,
  addToCart,
  applyCouponToCart,
  getOrCreateCart,
  recalculateCart,
  removeCartItem,
  updateCartItemQuantity,
} from "@/modules/cart/service";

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

function attachGuestCartCookie(
  res: NextResponse,
  guestToken: string | null | undefined,
  req: Request
) {
  if (req.method !== "GET") {
    revalidatePath("/cart");
    revalidatePath("/checkout");
  }
  if (!guestToken) return res;
  res.cookies.set({
    name: GUEST_CART_COOKIE_NAME,
    value: guestToken,
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return res;
}

function handleCartError(error: unknown): NextResponse {
  if (
    error instanceof CartValidationError ||
    error instanceof CartNotFoundError ||
    error instanceof InsufficientStockError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  console.error("[api/cart] unexpected error:", error);
  return NextResponse.json(
    { error: "Unable to process cart request" },
    { status: 500 }
  );
}

async function resolveCartForRequest(req: Request) {
  const sessionUser = await getSessionUser(req).catch(() => null);
  const customerId = sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;
  const existingGuestToken = extractCookie(req, GUEST_CART_COOKIE_NAME);
  const cart = await getOrCreateCart({
    customerId,
    guestToken: existingGuestToken,
  });
  return {
    cart,
    newGuestToken:
      !existingGuestToken && cart.guestToken ? cart.guestToken : null,
  };
}

export async function GET(req: Request): Promise<NextResponse> {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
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
      freeShippingThreshold: 0,
    });
  }

  try {
    const url = new URL(req.url);
    const stateCode = url.searchParams.get("stateCode") ?? undefined;
    const { cart, newGuestToken } = await resolveCartForRequest(req);
    const summary = await recalculateCart(cart.id, { stateCode });
    const res = NextResponse.json(summary);
    return attachGuestCartCookie(res, newGuestToken, req);
  } catch (error) {
    return handleCartError(error);
  }
}

const addItemSchema = z.object({
  action: z.enum(["add", "apply_coupon"]).optional(),
  variantId: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1).max(100).optional(),
  customText: z.string().max(60).optional(),
  couponCode: z.string().max(64).nullable().optional(),
  fast: z.boolean().optional(),
  namePlate: z
    .object({
      category: z.string(),
      printedName: z.string(),
      designation: z.string().optional(),
      material: z.string(),
      fitting: z.string(),
      glassShield: z.boolean(),
    })
    .optional(),
});

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid cart payload" },
      { status: 400 }
    );
  }

  try {
    const { cart, newGuestToken } = await resolveCartForRequest(req);
    const data = parsed.data;

    const summary =
      data.action === "apply_coupon"
        ? await applyCouponToCart(cart.id, data.couponCode ?? null)
        : await addToCart(cart.id, {
            variantId: data.variantId,
            quantity: data.quantity,
            customText: data.customText,
            namePlate: data.namePlate,
            fast: data.fast,
          });

    const res = NextResponse.json(summary, { status: 200 });
    return attachGuestCartCookie(res, newGuestToken, req);
  } catch (error) {
    return handleCartError(error);
  }
}

const patchItemSchema = z.object({
  itemId: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(0).max(100).optional(),
  couponCode: z.string().max(64).nullable().optional(),
});

export async function PATCH(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = patchItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  try {
    const { cart, newGuestToken } = await resolveCartForRequest(req);
    const { itemId, quantity, couponCode } = parsed.data;

    let summary;
    if (couponCode !== undefined && !itemId) {
      summary = await applyCouponToCart(cart.id, couponCode);
    } else if (itemId && quantity !== undefined) {
      summary = await updateCartItemQuantity(cart.id, itemId, quantity);
    } else {
      return NextResponse.json(
        { error: "Provide itemId and quantity, or couponCode" },
        { status: 400 }
      );
    }

    const res = NextResponse.json(summary);
    return attachGuestCartCookie(res, newGuestToken, req);
  } catch (error) {
    return handleCartError(error);
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  let itemId = url.searchParams.get("itemId")?.trim();

  if (!itemId) {
    try {
      const body = (await req.json()) as { itemId?: string };
      itemId = body?.itemId?.trim();
    } catch {
      // ignore empty body
    }
  }

  if (!itemId) {
    return NextResponse.json({ error: "itemId is required" }, { status: 400 });
  }

  try {
    const { cart, newGuestToken } = await resolveCartForRequest(req);
    const summary = await removeCartItem(cart.id, itemId);
    const res = NextResponse.json(summary);
    return attachGuestCartCookie(res, newGuestToken, req);
  } catch (error) {
    return handleCartError(error);
  }
}
