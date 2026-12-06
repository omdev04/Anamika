import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { verifyOrderAccessToken } from "@/modules/checkout/service";
import { sendOrderEmail } from "@/modules/notifications/email";
import { OrderNotFoundError, transitionOrderStatus } from "./state-machine";

export class OrderAccessDeniedError extends Error {
  readonly statusCode: number;

  constructor(message = "Access denied for this order", statusCode = 403) {
    super(message);
    this.name = "OrderAccessDeniedError";
    this.statusCode = statusCode;
  }
}

export class OrderCancellationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "OrderCancellationError";
    this.statusCode = statusCode;
  }
}

export interface OrderIdentity {
  customerId?: string;
  accessToken?: string;
}

function isNamePlateOrderItem(item: {
  sku: string;
  productName: string;
  isCustomised: boolean;
  customisation?: {
    categoryKey: string;
    snapshotPayloadJson: string;
  } | null;
}): boolean {
  if (item.customisation) {
    if (
      item.customisation.categoryKey &&
      item.customisation.categoryKey !== "EMBROIDERY"
    ) {
      return true;
    }
    try {
      const parsed = JSON.parse(item.customisation.snapshotPayloadJson) as {
        kind?: string;
      };
      if (parsed.kind === "NAME_PLATE") {
        return true;
      }
    } catch {
      // Ignore malformed snapshot JSON
    }
  }

  return item.isCustomised && /name[\s-]*plate/i.test(item.productName);
}

const ORDER_TRACKING_INCLUDE = {
  items: {
    include: {
      customisation: true,
    },
  },
  statusHistory: {
    orderBy: { createdAt: "asc" as const },
  },
  shipments: {
    include: {
      events: {
        orderBy: { occurredAt: "desc" as const },
      },
    },
    orderBy: { createdAt: "desc" as const },
  },
  invoice: true,
} as const;

/**
 * Fetches full order tracking details for a guest using a signed HMAC accessToken.
 * Strictly rejects invalid, missing, or tampered tokens.
 */
export async function getGuestOrderByToken(
  orderNumber: string,
  accessToken: string
) {
  const cleanOrderNumber = orderNumber?.trim();
  const cleanToken = accessToken?.trim();
  if (!cleanOrderNumber || !cleanToken) {
    throw new OrderAccessDeniedError("Order number and access token are required", 401);
  }

  const check = verifyOrderAccessToken(cleanOrderNumber, cleanToken);
  if (!check.valid) {
    throw new OrderAccessDeniedError("Invalid or tampered order access token", 403);
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: cleanOrderNumber },
    include: ORDER_TRACKING_INCLUDE,
  });

  if (!order) {
    throw new OrderNotFoundError(`Order ${cleanOrderNumber} not found`);
  }

  return order;
}

/**
 * Fetches full order tracking details for a guest by orderNumber + matching email,
 * or by accessToken (when provided, accessToken must be valid).
 */
export async function lookupOrderForTracking(params: {
  orderNumber: string;
  accessToken?: string;
  email?: string;
  customerId?: string;
}) {
  const cleanOrderNumber = params.orderNumber?.trim();
  if (!cleanOrderNumber) {
    throw new OrderAccessDeniedError("Order number is required", 400);
  }

  if (params.accessToken?.trim()) {
    return getGuestOrderByToken(cleanOrderNumber, params.accessToken);
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: cleanOrderNumber },
    include: {
      ...ORDER_TRACKING_INCLUDE,
      customer: { select: { email: true } },
    },
  });

  if (!order) {
    throw new OrderNotFoundError(`Order ${cleanOrderNumber} not found`);
  }

  if (params.customerId && order.customerId === params.customerId) {
    return order;
  }

  const cleanEmail = params.email?.trim().toLowerCase();
  const orderEmail = (order.guestEmail || order.customer?.email || "").trim().toLowerCase();

  if (!cleanEmail || !orderEmail || cleanEmail !== orderEmail) {
    throw new OrderAccessDeniedError(
      "Could not verify order ownership. Please check your order number and email or tracking link.",
      403
    );
  }

  return order;
}

/**
 * Checks whether an order is eligible for customer cancellation and returns a reason if blocked.
 */
export function evaluateOrderCancellationEligibility(order: {
  orderStatus: OrderStatus;
  items: Array<{
    sku: string;
    productName: string;
    isCustomised: boolean;
    customisation?: {
      categoryKey: string;
      snapshotPayloadJson: string;
    } | null;
  }>;
}): { eligible: boolean; reason: string | null } {
  if (order.orderStatus === OrderStatus.CANCELLATION_REQUESTED) {
    return {
      eligible: false,
      reason: "A cancellation request has already been submitted for this order.",
    };
  }

  if (order.orderStatus === OrderStatus.CANCELLED) {
    return {
      eligible: false,
      reason: "This order has already been cancelled.",
    };
  }

  if (
    order.orderStatus !== OrderStatus.CONFIRMED &&
    order.orderStatus !== OrderStatus.PROCESSING
  ) {
    return {
      eligible: false,
      reason:
        "Cancellation requests are only allowed while an order is CONFIRMED or PROCESSING prior to dispatch.",
    };
  }

  if (
    order.orderStatus === OrderStatus.PROCESSING &&
    order.items.some(isNamePlateOrderItem)
  ) {
    return {
      eligible: false,
      reason:
        "Orders containing personalised Name Plates cannot be cancelled once production (PROCESSING) has started.",
    };
  }

  return { eligible: true, reason: null };
}

/**
 * Submits a customer or guest cancellation request for an order, enforcing ownership
 * and Anamika Garments cancellation eligibility rules.
 */
export async function requestOrderCancellation(
  orderNumber: string,
  identity: OrderIdentity,
  reason: string
) {
  const cleanOrderNumber = orderNumber?.trim();
  if (!cleanOrderNumber) {
    throw new OrderCancellationError("Order number is required", 400);
  }

  const cleanReason = reason?.trim();
  if (!cleanReason || cleanReason.length < 3) {
    throw new OrderCancellationError(
      "Please provide a brief reason for cancellation (at least 3 characters).",
      400
    );
  }

  const hasCustomerAuth = Boolean(identity.customerId);
  const cleanAccessToken = identity.accessToken?.trim() || "";
  const hasTokenAuth = Boolean(cleanAccessToken);
  if (!hasCustomerAuth && !hasTokenAuth) {
    throw new OrderAccessDeniedError("Authentication or valid order token is required", 401);
  }

  let tokenVerified = false;
  if (hasTokenAuth) {
    const tokenCheck = verifyOrderAccessToken(cleanOrderNumber, cleanAccessToken);
    if (tokenCheck.valid) {
      tokenVerified = true;
    } else if (!hasCustomerAuth) {
      throw new OrderAccessDeniedError("Invalid or tampered order access token", 403);
    }
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: cleanOrderNumber },
    include: {
      customer: { select: { email: true } },
      items: {
        include: {
          customisation: true,
        },
      },
    },
  });

  if (!order) {
    throw new OrderNotFoundError(`Order ${cleanOrderNumber} not found`);
  }

  let authorized = tokenVerified;
  if (!authorized && hasCustomerAuth) {
    if (order.customerId && order.customerId === identity.customerId) {
      authorized = true;
    }
  }

  if (!authorized) {
    throw new OrderAccessDeniedError("You are not authorized to cancel this order", 403);
  }

  const eligibility = evaluateOrderCancellationEligibility(order);
  if (!eligibility.eligible) {
    const statusCode =
      order.orderStatus === OrderStatus.CANCELLATION_REQUESTED ? 409 : 400;
    throw new OrderCancellationError(
      eligibility.reason || "This order cannot be cancelled.",
      statusCode
    );
  }

  const actorTag = identity.customerId
    ? `customer:${identity.customerId}`
    : "guest";

  const updated = await transitionOrderStatus(order.id, OrderStatus.CANCELLATION_REQUESTED, {
    note: `Customer cancellation requested (${actorTag}): ${cleanReason.slice(0, 400)}`,
  });

  const recipientEmail = order.guestEmail || order.customer?.email || "";
  if (recipientEmail) {
    void sendOrderEmail("ORDER_CANCELLATION_REQUESTED", {
      to: recipientEmail,
      orderNumber: order.orderNumber,
      reason: cleanReason,
    }).catch(() => undefined);
  }

  return updated;
}
