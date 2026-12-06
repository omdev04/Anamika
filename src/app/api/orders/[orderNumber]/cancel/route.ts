import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, getSessionUser } from "@/modules/auth/session";
import { verifyOrderAccessToken } from "@/modules/checkout/service";
import {
  OrderAccessDeniedError,
  OrderCancellationError,
  requestOrderCancellation,
} from "@/modules/orders/service";
import {
  OrderNotFoundError,
  OrderStateTransitionError,
} from "@/modules/orders/state-machine";

const CANCEL_RATE_LIMIT = 20;
const CANCEL_WINDOW_MS = 15 * 60 * 1000;

const cancelSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason for cancellation (at least 3 characters)")
    .max(500, "Reason must not exceed 500 characters"),
  accessToken: z.string().trim().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ orderNumber: string }> }
): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rl = checkRateLimit(
    `orders:cancel:${ip}`,
    CANCEL_RATE_LIMIT,
    CANCEL_WINDOW_MS
  );
  if (!rl.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rl.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many cancellation attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }

  const { orderNumber } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid cancellation request" },
      { status: 400 }
    );
  }

  const url = new URL(req.url);
  const accessToken =
    parsed.data.accessToken ||
    url.searchParams.get("token")?.trim() ||
    req.headers.get("x-order-token")?.trim() ||
    undefined;

  const sessionUser = await getSessionUser(req).catch(() => null);
  const customerId =
    sessionUser?.type === "CUSTOMER" ? sessionUser.id : undefined;

  if (!customerId && !accessToken) {
    return NextResponse.json(
      { error: "Authentication or valid order token is required" },
      { status: 401 }
    );
  }

  if (!customerId && accessToken) {
    const tokenCheck = verifyOrderAccessToken(orderNumber, accessToken);
    if (!tokenCheck.valid) {
      return NextResponse.json(
        { error: "Invalid or tampered order access token" },
        { status: 403 }
      );
    }
  }

  try {
    const updatedOrder = await requestOrderCancellation(
      orderNumber,
      { customerId, accessToken },
      parsed.data.reason
    );

    return NextResponse.json(
      {
        order: {
          id: updatedOrder.id,
          orderNumber: updatedOrder.orderNumber,
          orderStatus: updatedOrder.orderStatus,
        },
        message: "Cancellation request submitted.",
      },
      { status: 200 }
    );
  } catch (err) {
    if (
      err instanceof OrderAccessDeniedError ||
      err instanceof OrderCancellationError ||
      err instanceof OrderNotFoundError ||
      err instanceof OrderStateTransitionError
    ) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Unable to process cancellation request. Please try again." },
      { status: 500 }
    );
  }
}
