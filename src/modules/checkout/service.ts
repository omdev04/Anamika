import crypto from "node:crypto";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ReservationStatus,
  StockMovementType,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  CartValidationError,
  recalculateCart,
  type CartSummary,
} from "@/modules/cart/service";
import {
  getNamePlateCategoryMapping,
  getNamePlateConfig,
} from "@/modules/catalogue/nameplate";

export const POLICY_VERSION = "2026-01";
export const POLICY_NOTICE =
  "No replacement or return. Please check the size chart before ordering.";

const RESERVATION_TTL_MS = 30 * 60 * 1000;

export class CheckoutValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "CheckoutValidationError";
  }
}

export class CheckoutConflictError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "CheckoutConflictError";
  }
}

function getOrderTokenSecret(): string {
  const secret =
    process.env.ORDER_TOKEN_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim();
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "ORDER_TOKEN_SECRET (or AUTH_SECRET / SESSION_SECRET) must be configured in production"
    );
  }
  return "anamika-dev-order-access-secret";
}

export function signOrderAccessToken(orderNumber: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      orderNumber,
      email: email.trim().toLowerCase(),
      iat: Date.now(),
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getOrderTokenSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifyOrderAccessToken(
  orderNumber: string,
  token: string
): { valid: boolean; email?: string } {
  if (!orderNumber || !token || !token.includes(".")) {
    return { valid: false };
  }

  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) {
    return { valid: false };
  }

  const expectedSig = crypto
    .createHmac("sha256", getOrderTokenSecret())
    .update(payloadB64)
    .digest("base64url");

  const a = Buffer.from(sigB64, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { orderNumber?: string; email?: string };

    if (parsed.orderNumber !== orderNumber) {
      return { valid: false };
    }

    return { valid: true, email: parsed.email };
  } catch {
    return { valid: false };
  }
}

export interface CheckoutAddressInput {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  stateCode?: string;
  pincode: string;
  country?: string;
  gstin?: string;
}

export interface PlaceOrderInput {
  cartId: string;
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  policyAccepted: boolean;
  customerId?: string;
  guestEmail?: string;
  guestPhone?: string;
  gstin?: string;
  couponCode?: string;
  customerNotes?: string;
  shippingAddress: CheckoutAddressInput;
  billingAddress?: CheckoutAddressInput;
}

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function isUniqueConstraintError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "P2002";
  }
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function clearCartAfterCheckout(cartId: string): Promise<void> {
  await prisma.$transaction([
    prisma.cartItem.deleteMany({ where: { cartId } }),
    prisma.cart.update({
      where: { id: cartId },
      data: { couponCode: null },
    }),
  ]);
}

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `AG-${ts}-${rand}`;
}

function validateAddress(addr: CheckoutAddressInput | undefined, label: string) {
  if (!addr) {
    throw new CheckoutValidationError(`${label} is required`);
  }
  if (!addr.fullName?.trim()) {
    throw new CheckoutValidationError(`${label}: fullName is required`);
  }
  if (!addr.phone?.trim() || addr.phone.replace(/\D/g, "").length < 10) {
    throw new CheckoutValidationError(`${label}: valid 10-digit phone is required`);
  }
  if (!addr.addressLine1?.trim()) {
    throw new CheckoutValidationError(`${label}: addressLine1 is required`);
  }
  if (!addr.city?.trim()) {
    throw new CheckoutValidationError(`${label}: city is required`);
  }
  if (!addr.state?.trim()) {
    throw new CheckoutValidationError(`${label}: state is required`);
  }
  if (!addr.pincode?.trim() || !/^\d{6}$/.test(addr.pincode.trim())) {
    throw new CheckoutValidationError(`${label}: valid 6-digit pincode is required`);
  }
}

export async function placeOrder(input: PlaceOrderInput) {
  if (input.policyAccepted !== true) {
    throw new CheckoutValidationError(
      "You must accept the No Replacement / No Return policy before placing your order."
    );
  }

  const idempotencyKey = input.idempotencyKey?.trim();
  if (!idempotencyKey) {
    throw new CheckoutValidationError("idempotencyKey is required");
  }

  if (!input.cartId?.trim()) {
    throw new CheckoutValidationError("cartId is required");
  }

  if (
    input.paymentMethod !== PaymentMethod.RAZORPAY &&
    input.paymentMethod !== PaymentMethod.COD
  ) {
    throw new CheckoutValidationError("Unsupported paymentMethod");
  }

  validateAddress(input.shippingAddress, "Shipping address");
  if (input.billingAddress) {
    validateAddress(input.billingAddress, "Billing address");
  }

  const guestEmail = input.guestEmail?.trim().toLowerCase() || null;
  const guestPhone =
    input.guestPhone?.trim() || input.shippingAddress.phone.trim() || null;

  if (!input.customerId && !guestEmail) {
    throw new CheckoutValidationError("Email is required for guest checkout");
  }

  const normalizedGstin =
    input.gstin?.trim().toUpperCase() ||
    input.shippingAddress.gstin?.trim().toUpperCase() ||
    input.billingAddress?.gstin?.trim().toUpperCase() ||
    undefined;

  if (normalizedGstin && !GSTIN_REGEX.test(normalizedGstin)) {
    throw new CheckoutValidationError(
      "Please enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)"
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const existingOrder = await tx.order.findUnique({
        where: { idempotencyKey },
        include: {
          items: { include: { customisation: true } },
          reservations: true,
        },
      });

      if (existingOrder) {
        return {
          order: existingOrder,
          accessToken: signOrderAccessToken(
            existingOrder.orderNumber,
            existingOrder.guestEmail || guestEmail || ""
          ),
          deduplicated: true,
        };
      }

      let summary: CartSummary;
      try {
        summary = await recalculateCart(
          input.cartId,
          {
            couponCode: input.couponCode,
            stateCode: input.shippingAddress.stateCode || input.shippingAddress.state,
          },
          tx
        );
      } catch (err) {
        if (err instanceof CartValidationError) {
          throw new CheckoutValidationError(err.message);
        }
        throw err;
      }

      if (summary.items.length === 0) {
        throw new CheckoutValidationError("Your cart is empty");
      }

      if (input.paymentMethod === PaymentMethod.COD && !summary.codEligible) {
        throw new CheckoutValidationError(
          summary.codDisabledReason ||
            "Cash on Delivery is not available for personalised items."
        );
      }

      const namePlateConfig = await getNamePlateConfig();
      const orderNumber = generateOrderNumber();
      const policyAcceptedAt = new Date();
      const initialOrderStatus =
        input.paymentMethod === PaymentMethod.COD
          ? OrderStatus.CONFIRMED
          : OrderStatus.PENDING_PAYMENT;
      const initialPaymentStatus =
        input.paymentMethod === PaymentMethod.COD
          ? PaymentStatus.DUE
          : PaymentStatus.PENDING;

      const shippingPayload = {
        ...input.shippingAddress,
        ...(normalizedGstin ? { gstin: normalizedGstin } : {}),
        country: input.shippingAddress.country?.trim() || "India",
        policyVersion: POLICY_VERSION,
      };

      const billingPayload = input.billingAddress
        ? {
            ...input.billingAddress,
            ...(normalizedGstin ? { gstin: normalizedGstin } : {}),
          }
        : null;

      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey,
          customerId: input.customerId ?? null,
          guestEmail,
          guestPhone,
          orderStatus: initialOrderStatus,
          paymentStatus: initialPaymentStatus,
          paymentMethod: input.paymentMethod,
          currency: "INR",
          subtotal: summary.subtotal.toFixed(2),
          discountTotal: summary.discountTotal.toFixed(2),
          shippingTotal: summary.shippingTotal.toFixed(2),
          taxTotal: summary.taxTotal.toFixed(2),
          cgstTotal: summary.cgstTotal.toFixed(2),
          sgstTotal: summary.sgstTotal.toFixed(2),
          igstTotal: summary.igstTotal.toFixed(2),
          grandTotal: summary.grandTotal.toFixed(2),
          couponCode: summary.appliedCouponCode,
          shippingAddressJson: JSON.stringify(shippingPayload),
          billingAddressJson: billingPayload ? JSON.stringify(billingPayload) : null,
          customerNotes: input.customerNotes?.trim() || null,
          policyAcceptedAt,
          items: {
            create: summary.items.map((item) => {
              if (item.isNamePlate && item.customisation?.kind === "NAME_PLATE") {
                const np = item.customisation;
                const breakdown = item.namePlateBreakdown!;
                const mapping = getNamePlateCategoryMapping(np.category, namePlateConfig);
                return {
                  variantId: item.variantId,
                  sku: item.sku,
                  productName: item.productName,
                  variantTitle: item.variantTitle,
                  quantity: item.quantity,
                  unitPrice: item.unitPrice.toFixed(2),
                  taxRate: item.taxRate.toFixed(2),
                  taxAmount: item.taxAmount.toFixed(2),
                  lineTotal: item.lineTotal.toFixed(2),
                  isCustomised: true,
                  customisation: {
                    create: {
                      line1Text: np.printedName,
                      line2Text: np.designation ?? null,
                      categoryKey: np.category,
                      backgroundHex: breakdown.plateColourHex,
                      textHex: mapping?.textHex ?? "#FFFFFF",
                      attachmentType: np.fitting,
                      materialType: np.material,
                      surchargeAmount: (
                        breakdown.fittingSurcharge + breakdown.glassSurcharge
                      ).toFixed(2),
                      snapshotPayloadJson: JSON.stringify({
                        ...np,
                        ...breakdown,
                      }),
                    },
                  },
                };
              }

              if (item.isCustomised && item.customisation?.kind === "EMBROIDERY") {
                return {
                  variantId: item.variantId,
                  sku: item.sku,
                  productName: item.productName,
                  variantTitle: item.variantTitle,
                  quantity: item.quantity,
                  unitPrice: item.unitPrice.toFixed(2),
                  taxRate: item.taxRate.toFixed(2),
                  taxAmount: item.taxAmount.toFixed(2),
                  lineTotal: item.lineTotal.toFixed(2),
                  isCustomised: true,
                  customisation: {
                    create: {
                      line1Text: item.customisation.customText,
                      line2Text: null,
                      categoryKey: "EMBROIDERY",
                      backgroundHex: "#FFFFFF",
                      textHex: "#111827",
                      attachmentType: "EMBROIDERY",
                      materialType: "THREAD",
                      surchargeAmount: "0.00",
                      snapshotPayloadJson: JSON.stringify(item.customisation),
                    },
                  },
                };
              }

              return {
                variantId: item.variantId,
                sku: item.sku,
                productName: item.productName,
                variantTitle: item.variantTitle,
                quantity: item.quantity,
                unitPrice: item.unitPrice.toFixed(2),
                taxRate: item.taxRate.toFixed(2),
                taxAmount: item.taxAmount.toFixed(2),
                lineTotal: item.lineTotal.toFixed(2),
                isCustomised: false,
              };
            }),
          },
        },
        include: {
          items: { include: { customisation: true } },
        },
      });

      const reservationExpiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

      for (const item of summary.items) {
        if (item.isNamePlate && !namePlateConfig.stockTracking) {
          continue;
        }

        const inv = await tx.inventory.findUnique({
          where: { variantId: item.variantId },
        });

        if (inv) {
          const available = inv.quantityOnHand - inv.reservedQuantity;
          if (!inv.allowBackorder && available < item.quantity) {
            throw new CheckoutConflictError(
              `Insufficient stock for ${item.productName} (${item.variantTitle})`
            );
          }

          const claimed = await tx.inventory.updateMany({
            where: {
              variantId: item.variantId,
              ...(inv.allowBackorder
                ? { allowBackorder: true }
                : {
                    allowBackorder: false,
                    reservedQuantity: inv.reservedQuantity,
                    quantityOnHand: { gte: inv.reservedQuantity + item.quantity },
                  }),
            },
            data: { reservedQuantity: { increment: item.quantity } },
          });

          if (claimed.count !== 1) {
            throw new CheckoutConflictError(
              `Insufficient stock for ${item.productName} (${item.variantTitle})`
            );
          }

          await tx.inventoryReservation.create({
            data: {
              variantId: item.variantId,
              orderId: order.id,
              quantity: item.quantity,
              status: ReservationStatus.ACTIVE,
              expiresAt: reservationExpiresAt,
            },
          });

          await tx.stockMovement.create({
            data: {
              variantId: item.variantId,
              type: StockMovementType.RESERVE,
              quantityDelta: -item.quantity,
              referenceType: "ORDER",
              referenceId: order.id,
              notes: `Reserved for order ${orderNumber}`,
            },
          });
        }
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: null,
          toStatus: initialOrderStatus,
          note: `Order placed (Policy v${POLICY_VERSION} accepted)`,
        },
      });

      if (summary.couponId && summary.discountTotal > 0) {
        const couponRecord = await tx.coupon.findUnique({
          where: { id: summary.couponId },
          select: { id: true, usageLimit: true, perUserLimit: true },
        });
        if (!couponRecord) {
          throw new CheckoutConflictError("Coupon is no longer available");
        }
        if (input.customerId && couponRecord.perUserLimit > 0) {
          const userRedemptions = await tx.couponRedemption.count({
            where: {
              couponId: couponRecord.id,
              customerId: input.customerId,
            },
          });
          if (userRedemptions >= couponRecord.perUserLimit) {
            throw new CheckoutConflictError(
              "You have reached the per-customer usage limit for this coupon"
            );
          }
        }

        const couponUpdate = await tx.coupon.updateMany({
          where: {
            id: summary.couponId,
            ...(couponRecord.usageLimit !== null
              ? {
                  OR: [
                    { usageLimit: null },
                    { usedCount: { lt: couponRecord.usageLimit } },
                  ],
                }
              : { usageLimit: null }),
          },
          data: { usedCount: { increment: 1 } },
        });

        if (couponUpdate.count !== 1) {
          throw new CheckoutConflictError("This coupon has reached its usage limit");
        }

        await tx.couponRedemption.create({
          data: {
            couponId: summary.couponId,
            orderId: order.id,
            customerId: input.customerId ?? null,
            discountAmount: summary.discountTotal.toFixed(2),
          },
        });
      }

      // For COD, clear cart atomically inside the order transaction.
      // For RAZORPAY, cart is cleared after createRazorpayOrder succeeds.
      if (input.paymentMethod === PaymentMethod.COD) {
        await tx.cartItem.deleteMany({ where: { cartId: input.cartId } });
        await tx.cart.update({
          where: { id: input.cartId },
          data: { couponCode: null },
        });
      }

      return {
        order,
        accessToken: signOrderAccessToken(order.orderNumber, guestEmail || ""),
        deduplicated: false,
      };
    }, { maxWait: 10000, timeout: 30000 });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const existingOrder = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: {
          items: { include: { customisation: true } },
          reservations: true,
        },
      });

      if (existingOrder) {
        return {
          order: existingOrder,
          accessToken: signOrderAccessToken(
            existingOrder.orderNumber,
            existingOrder.guestEmail || guestEmail || ""
          ),
          deduplicated: true,
        };
      }
    }
    throw error;
  }
}
