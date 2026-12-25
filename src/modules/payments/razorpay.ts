import crypto from "node:crypto";
import Razorpay from "razorpay";
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
  ReservationStatus,
  StockMovementType,
} from "@prisma/client";
import { decryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { verifyOrderAccessToken } from "@/modules/checkout/service";
import { sendOrderEmail } from "@/modules/notifications/email";
import { isValidOrderTransition } from "@/modules/orders/state-machine";

export class RazorpayConfigError extends Error {
  readonly statusCode = 500;

  constructor(message: string) {
    super(message);
    this.name = "RazorpayConfigError";
  }
}

export class RazorpaySignatureError extends Error {
  readonly statusCode: number;

  constructor(message = "Invalid Razorpay signature", statusCode = 400) {
    super(message);
    this.name = "RazorpaySignatureError";
    this.statusCode = statusCode;
  }
}

export class RazorpayVerificationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "RazorpayVerificationError";
    this.statusCode = statusCode;
  }
}

export class RazorpayOrderNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Order not found") {
    super(message);
    this.name = "RazorpayOrderNotFoundError";
  }
}

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

interface StoredRazorpayPayload {
  keyId?: string;
  keySecret?: string;
  webhookSecret?: string;
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  if (!aHex || !bHex || aHex.length !== bHex.length) {
    return false;
  }
  const a = Buffer.from(aHex, "utf8");
  const b = Buffer.from(bHex, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Reads Razorpay credentials from `integration_credentials` (decrypted via AES-256-GCM)
 * with fallback to environment variables for local development.
 */
export async function getRazorpayConfig(): Promise<RazorpayConfig> {
  const credential = await prisma.integrationCredential.findUnique({
    where: { provider: "RAZORPAY" },
  });

  if (credential && credential.isActive) {
    const decrypted = decryptSecret(credential.encryptedPayload);
    const parsed = JSON.parse(decrypted) as StoredRazorpayPayload;
    const keyId = parsed.keyId?.trim() || "";
    const keySecret = parsed.keySecret?.trim() || "";
    const webhookSecret = parsed.webhookSecret?.trim() || "";

    if (!keyId || !keySecret) {
      throw new RazorpayConfigError("Razorpay credentials are incomplete");
    }

    return { keyId, keySecret, webhookSecret };
  }

  const envKeyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const envWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";

  if (!envKeyId || !envKeySecret) {
    throw new RazorpayConfigError("Razorpay integration is not configured");
  }

  return {
    keyId: envKeyId,
    keySecret: envKeySecret,
    webhookSecret: envWebhookSecret,
  };
}

export function verifyRazorpayPaymentSignature(
  params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  },
  keySecret: string
): boolean {
  if (
    !params.razorpayOrderId ||
    !params.razorpayPaymentId ||
    !params.razorpaySignature ||
    !keySecret
  ) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  return timingSafeHexEqual(expected, params.razorpaySignature.trim());
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): boolean {
  if (!rawBody || !signature || !webhookSecret) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  return timingSafeHexEqual(expected, signature.trim());
}

export async function createRazorpayOrder(order: {
  id: string;
  orderNumber: string;
  grandTotal: number;
}): Promise<{
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
}> {
  const config = await getRazorpayConfig();

  const existing = await prisma.payment.findFirst({
    where: {
      orderId: order.id,
      provider: "RAZORPAY",
      providerOrderId: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existing?.providerOrderId) {
    return {
      keyId: config.keyId,
      razorpayOrderId: existing.providerOrderId,
      amount: Math.round(Number(existing.amount) * 100),
      currency: existing.currency || "INR",
    };
  }

  const client = new Razorpay({
    key_id: config.keyId,
    key_secret: config.keySecret,
  });

  const amountPaise = Math.round(order.grandTotal * 100);
  const rzpOrder = await client.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: order.orderNumber,
    notes: {
      orderId: order.id,
      orderNumber: order.orderNumber,
    },
  });

  await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: "RAZORPAY",
      providerOrderId: rzpOrder.id,
      amount: order.grandTotal.toFixed(2),
      currency: "INR",
      status: PaymentStatus.PENDING,
    },
  });

  return {
    keyId: config.keyId,
    razorpayOrderId: rzpOrder.id,
    amount: Number(rzpOrder.amount ?? amountPaise),
    currency: String(rzpOrder.currency || "INR"),
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

async function commitCapturedPaymentWithTx(
  tx: Prisma.TransactionClient,
  params: {
    orderId: string;
    existingPaymentId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId: string;
    amountRupees: string;
    currency: string;
    rawPayloadJson: string;
    note: string;
  }
): Promise<OrderStatus> {
  const order = await tx.order.findUnique({
    where: { id: params.orderId },
    select: {
      id: true,
      orderStatus: true,
      paymentStatus: true,
      grandTotal: true,
    },
  });

  if (!order) {
    throw new RazorpayOrderNotFoundError(`Order ${params.orderId} not found`);
  }

  if (order.paymentStatus === PaymentStatus.PAID) {
    return order.orderStatus;
  }

  if (params.existingPaymentId) {
    await tx.payment.update({
      where: { id: params.existingPaymentId },
      data: {
        providerPaymentId: params.razorpayPaymentId,
        status: PaymentStatus.PAID,
        capturedAt: new Date(),
        rawPayloadJson: params.rawPayloadJson,
      },
    });
  } else {
    await tx.payment.create({
      data: {
        orderId: params.orderId,
        provider: "RAZORPAY",
        providerOrderId: params.razorpayOrderId ?? null,
        providerPaymentId: params.razorpayPaymentId,
        amount: params.amountRupees,
        currency: params.currency,
        status: PaymentStatus.PAID,
        capturedAt: new Date(),
        rawPayloadJson: params.rawPayloadJson,
      },
    });
  }

  await tx.order.update({
    where: { id: params.orderId },
    data: { paymentStatus: PaymentStatus.PAID },
  });

  const reservations = await tx.inventoryReservation.findMany({
    where: {
      orderId: params.orderId,
      status: { in: [ReservationStatus.ACTIVE, ReservationStatus.EXPIRED] },
    },
  });

  for (const res of reservations) {
    if (res.status === ReservationStatus.ACTIVE) {
      const claimed = await tx.inventoryReservation.updateMany({
        where: { id: res.id, status: ReservationStatus.ACTIVE },
        data: { status: ReservationStatus.COMMITTED },
      });

      if (claimed.count > 0) {
        await tx.inventory.update({
          where: { variantId: res.variantId },
          data: {
            quantityOnHand: { decrement: res.quantity },
            reservedQuantity: { decrement: res.quantity },
          },
        });

        await tx.stockMovement.create({
          data: {
            variantId: res.variantId,
            type: StockMovementType.SALE,
            quantityDelta: -res.quantity,
            referenceType: "ORDER",
            referenceId: params.orderId,
            notes: params.note,
          },
        });
      }
    } else if (res.status === ReservationStatus.EXPIRED) {
      const claimed = await tx.inventoryReservation.updateMany({
        where: { id: res.id, status: ReservationStatus.EXPIRED },
        data: { status: ReservationStatus.COMMITTED },
      });

      if (claimed.count > 0) {
        const deducted = await tx.inventory.updateMany({
          where: {
            variantId: res.variantId,
            quantityOnHand: { gte: res.quantity },
          },
          data: {
            quantityOnHand: { decrement: res.quantity },
          },
        });

        if (deducted.count > 0) {
          await tx.stockMovement.create({
            data: {
              variantId: res.variantId,
              type: StockMovementType.SALE,
              quantityDelta: -res.quantity,
              referenceType: "ORDER",
              referenceId: params.orderId,
              notes: `${params.note} (captured after reservation expiry)`,
            },
          });
        } else {
          console.warn(
            `[Razorpay] Paid order ${params.orderId} captured after reservation expiry, but insufficient quantityOnHand for variant ${res.variantId} (qty ${res.quantity})`
          );
        }
      }
    }
  }

  let finalOrderStatus = order.orderStatus;
  if (isValidOrderTransition(order.orderStatus, OrderStatus.CONFIRMED)) {
    const updated = await tx.order.update({
      where: { id: params.orderId },
      data: { orderStatus: OrderStatus.CONFIRMED },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: params.orderId,
        fromStatus: order.orderStatus,
        toStatus: OrderStatus.CONFIRMED,
        note: params.note,
        changedById: null,
      },
    });

    finalOrderStatus = updated.orderStatus;
  }

  return finalOrderStatus;
}

export async function verifyAndReconcileRazorpayPayment(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  accessToken?: string;
}): Promise<{
  verified: boolean;
  reconciled: boolean;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
}> {
  const config = await getRazorpayConfig();

  const signatureValid = verifyRazorpayPaymentSignature(
    {
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      razorpaySignature: input.razorpaySignature,
    },
    config.keySecret
  );

  if (!signatureValid) {
    throw new RazorpaySignatureError("Invalid Razorpay payment signature", 400);
  }

  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    select: {
      id: true,
      orderNumber: true,
      orderStatus: true,
      paymentStatus: true,
      grandTotal: true,
      guestEmail: true,
      customer: { select: { email: true } },
    },
  });

  if (!order) {
    throw new RazorpayOrderNotFoundError();
  }

  if (input.accessToken) {
    const tokenCheck = verifyOrderAccessToken(order.orderNumber, input.accessToken);
    if (!tokenCheck.valid) {
      throw new RazorpaySignatureError("Invalid order access token", 401);
    }
  }

  const existingPayment = await prisma.payment.findFirst({
    where: {
      orderId: order.id,
      providerOrderId: input.razorpayOrderId,
    },
  });

  if (!existingPayment) {
    throw new RazorpayVerificationError(
      "Razorpay order does not belong to this order",
      400
    );
  }

  const client = new Razorpay({
    key_id: config.keyId,
    key_secret: config.keySecret,
  });

  const rzpPayment = await client.payments.fetch(input.razorpayPaymentId);
  if (rzpPayment.order_id && rzpPayment.order_id !== input.razorpayOrderId) {
    throw new RazorpayVerificationError("Payment does not match Razorpay order", 400);
  }

  const expectedAmountPaise = Math.round(Number(order.grandTotal) * 100);
  const actualAmountPaise = Number(rzpPayment.amount);
  const actualCurrency = String(rzpPayment.currency || "").toUpperCase();

  if (actualAmountPaise !== expectedAmountPaise || actualCurrency !== "INR") {
    throw new RazorpayVerificationError(
      "Payment amount or currency mismatch",
      400
    );
  }

  if (rzpPayment.status === "captured") {
    const wasAlreadyPaid = order.paymentStatus === PaymentStatus.PAID;
    const finalStatus = await prisma.$transaction((tx) =>
      commitCapturedPaymentWithTx(tx, {
        orderId: order.id,
        existingPaymentId: existingPayment.id,
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        amountRupees: Number(order.grandTotal).toFixed(2),
        currency: actualCurrency,
        rawPayloadJson: JSON.stringify(rzpPayment),
        note: `Payment ${input.razorpayPaymentId} verified & captured via Razorpay`,
      }),
      { maxWait: 10000, timeout: 30000 }
    );

    if (!wasAlreadyPaid) {
      const recipientEmail = order.guestEmail || order.customer?.email || "";
      if (recipientEmail) {
        void sendOrderEmail("ORDER_CONFIRMED", {
          to: recipientEmail,
          orderNumber: order.orderNumber,
          grandTotal: Number(order.grandTotal).toFixed(2),
        }).catch(() => undefined);
      }
      void sendOrderEmail("ADMIN_NEW_ORDER", {
        orderNumber: order.orderNumber,
        grandTotal: Number(order.grandTotal).toFixed(2),
      }).catch(() => undefined);
    }

    return {
      verified: true,
      reconciled: true,
      orderNumber: order.orderNumber,
      orderStatus: finalStatus,
      paymentStatus: PaymentStatus.PAID,
    };
  }

  if (rzpPayment.status === "failed") {
    await prisma.$transaction(async (tx) => {
      if (existingPayment) {
        await tx.payment.update({
          where: { id: existingPayment.id },
          data: {
            providerPaymentId: input.razorpayPaymentId,
            status: PaymentStatus.FAILED,
            rawPayloadJson: JSON.stringify(rzpPayment),
          },
        });
      }
      if (order.paymentStatus !== PaymentStatus.PAID) {
        await tx.order.update({
          where: { id: order.id },
          data: { paymentStatus: PaymentStatus.FAILED },
        });
      }
    }, { maxWait: 10000, timeout: 30000 });

    const recipientEmail = order.guestEmail || order.customer?.email || "";
    if (recipientEmail) {
      void sendOrderEmail("PAYMENT_FAILED", {
        to: recipientEmail,
        orderNumber: order.orderNumber,
      }).catch(() => undefined);
    }

    throw new RazorpayVerificationError("Payment failed at Razorpay", 400);
  }

  // Uncertain / intermediate state (e.g. "authorized" or "created"): record paymentId without marking PAID
  if (existingPayment) {
    await prisma.payment.update({
      where: { id: existingPayment.id },
      data: {
        providerPaymentId: input.razorpayPaymentId,
        rawPayloadJson: JSON.stringify(rzpPayment),
      },
    });
  }

  return {
    verified: true,
    reconciled: false,
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
  };
}

interface RazorpayWebhookPayload {
  id?: string;
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

export async function handleRazorpayWebhook(
  rawBody: string,
  signature: string,
  eventIdHeader?: string
): Promise<{
  deduplicated: boolean;
  eventType: string;
  ignored?: boolean;
}> {
  const config = await getRazorpayConfig();
  if (!config.webhookSecret) {
    throw new RazorpayConfigError("Razorpay webhook secret is not configured");
  }

  const valid = verifyRazorpayWebhookSignature(rawBody, signature, config.webhookSecret);
  if (!valid) {
    throw new RazorpaySignatureError("Invalid Razorpay webhook signature", 401);
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    throw new RazorpayVerificationError("Malformed webhook JSON payload", 400);
  }

  const eventType = parsed.event || "unknown";
  const providerEventId =
    eventIdHeader?.trim() ||
    parsed.id?.trim() ||
    crypto.createHash("sha256").update(rawBody).digest("hex");

  const existingEvent = await prisma.paymentWebhookEvent.findUnique({
    where: { providerEventId },
  });

  if (existingEvent) {
    return {
      deduplicated: true,
      eventType: existingEvent.eventType,
    };
  }

  const paymentEntity = parsed.payload?.payment?.entity;
  const razorpayPaymentId = paymentEntity?.id;
  const razorpayOrderId = paymentEntity?.order_id;
  const noteOrderId = paymentEntity?.notes?.orderId;

  const existingPayment = razorpayOrderId
    ? await prisma.payment.findFirst({
        where: { providerOrderId: razorpayOrderId },
      })
    : null;

  const targetOrderId = existingPayment?.orderId || noteOrderId;

  if (!targetOrderId || !razorpayPaymentId) {
    try {
      await prisma.paymentWebhookEvent.create({
        data: {
          provider: "RAZORPAY",
          providerEventId,
          eventType,
          payloadJson: rawBody,
          processedAt: new Date(),
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return { deduplicated: true, eventType };
      }
      throw error;
    }

    return {
      deduplicated: false,
      eventType,
      ignored: true,
    };
  }

  if (eventType === "payment.captured" || eventType === "order.paid") {
    const order = await prisma.order.findUnique({
      where: { id: targetOrderId },
      select: {
        id: true,
        orderNumber: true,
        orderStatus: true,
        paymentStatus: true,
        grandTotal: true,
        guestEmail: true,
        customer: { select: { email: true } },
      },
    });

    if (!order) {
      throw new RazorpayOrderNotFoundError(`Order ${targetOrderId} not found`);
    }

    const expectedAmountPaise = Math.round(Number(order.grandTotal) * 100);
    const actualAmountPaise = paymentEntity?.amount;
    const actualCurrency = String(paymentEntity?.currency || "").toUpperCase();

    if (
      typeof actualAmountPaise !== "number" ||
      actualAmountPaise !== expectedAmountPaise ||
      actualCurrency !== "INR"
    ) {
      throw new RazorpayVerificationError(
        "Webhook payment amount or currency mismatch",
        400
      );
    }

    const amountRupees = (actualAmountPaise / 100).toFixed(2);
    const wasAlreadyPaid = order.paymentStatus === PaymentStatus.PAID;

    try {
      await prisma.$transaction(async (tx) => {
        await tx.paymentWebhookEvent.create({
          data: {
            provider: "RAZORPAY",
            providerEventId,
            eventType,
            payloadJson: rawBody,
            processedAt: new Date(),
          },
        });

        await commitCapturedPaymentWithTx(tx, {
          orderId: targetOrderId,
          existingPaymentId: existingPayment?.id,
          razorpayOrderId,
          razorpayPaymentId,
          amountRupees,
          currency: actualCurrency,
          rawPayloadJson: rawBody,
          note: `Payment ${razorpayPaymentId} captured via Razorpay webhook (${eventType})`,
        });
      }, { maxWait: 10000, timeout: 30000 });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return { deduplicated: true, eventType };
      }
      throw error;
    }

    if (!wasAlreadyPaid) {
      const recipientEmail = order.guestEmail || order.customer?.email || "";
      if (recipientEmail) {
        void sendOrderEmail("ORDER_CONFIRMED", {
          to: recipientEmail,
          orderNumber: order.orderNumber,
          grandTotal: Number(order.grandTotal).toFixed(2),
        }).catch(() => undefined);
      }
      void sendOrderEmail("ADMIN_NEW_ORDER", {
        orderNumber: order.orderNumber,
        grandTotal: Number(order.grandTotal).toFixed(2),
      }).catch(() => undefined);
    }

    return { deduplicated: false, eventType };
  }

  if (eventType === "payment.failed") {
    const order = await prisma.order.findUnique({
      where: { id: targetOrderId },
      select: {
        id: true,
        orderNumber: true,
        paymentStatus: true,
        guestEmail: true,
        customer: { select: { email: true } },
      },
    });

    try {
      await prisma.$transaction(async (tx) => {
        await tx.paymentWebhookEvent.create({
          data: {
            provider: "RAZORPAY",
            providerEventId,
            eventType,
            payloadJson: rawBody,
            processedAt: new Date(),
          },
        });

        if (existingPayment) {
          await tx.payment.update({
            where: { id: existingPayment.id },
            data: {
              providerPaymentId: razorpayPaymentId,
              status: PaymentStatus.FAILED,
              rawPayloadJson: rawBody,
            },
          });
        } else {
          await tx.payment.create({
            data: {
              orderId: targetOrderId,
              provider: "RAZORPAY",
              providerOrderId: razorpayOrderId ?? null,
              providerPaymentId: razorpayPaymentId,
              amount:
                typeof paymentEntity?.amount === "number"
                  ? (paymentEntity.amount / 100).toFixed(2)
                  : "0.00",
              currency: paymentEntity?.currency || "INR",
              status: PaymentStatus.FAILED,
              rawPayloadJson: rawBody,
            },
          });
        }

        if (order && order.paymentStatus !== PaymentStatus.PAID) {
          await tx.order.update({
            where: { id: targetOrderId },
            data: { paymentStatus: PaymentStatus.FAILED },
          });
        }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return { deduplicated: true, eventType };
      }
      throw error;
    }

    if (order && order.paymentStatus !== PaymentStatus.PAID) {
      const recipientEmail = order.guestEmail || order.customer?.email || "";
      if (recipientEmail) {
        void sendOrderEmail("PAYMENT_FAILED", {
          to: recipientEmail,
          orderNumber: order.orderNumber,
        }).catch(() => undefined);
      }
    }

    return { deduplicated: false, eventType };
  }

  try {
    await prisma.paymentWebhookEvent.create({
      data: {
        provider: "RAZORPAY",
        providerEventId,
        eventType,
        payloadJson: rawBody,
        processedAt: new Date(),
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { deduplicated: true, eventType };
    }
    throw error;
  }

  return { deduplicated: false, eventType, ignored: true };
}
