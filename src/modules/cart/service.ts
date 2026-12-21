import crypto from "node:crypto";
import { DiscountType, PublishStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  NamePlateValidationError,
  calculateNamePlatePrice,
  getNamePlateConfig,
  validateNamePlateInput,
  type NamePlateConfig,
  type NamePlateInput,
} from "@/modules/catalogue/nameplate";

export const GUEST_CART_COOKIE_NAME = "anamika_guest_cart";

export class CartValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "CartValidationError";
  }
}

export class CartNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Cart not found") {
    super(message);
    this.name = "CartNotFoundError";
  }
}

export class InsufficientStockError extends Error {
  readonly statusCode = 409;

  constructor(message = "Insufficient stock for requested quantity") {
    super(message);
    this.name = "InsufficientStockError";
  }
}

type DbClient = Prisma.TransactionClient | typeof prisma;

export interface GstConfig {
  enabled: boolean;
  defaultRate: number;
  sellerStateCode: string;
}

export interface ShippingConfig {
  freeShippingThreshold: number;
  flatRate: number;
}

const DEFAULT_GST_CONFIG: GstConfig = {
  enabled: false,
  defaultRate: 5,
  sellerStateCode: "MH",
};

const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  freeShippingThreshold: 0,
  flatRate: 79,
};

const STATE_NAME_TO_CODE: Record<string, string> = {
  // 28 Indian States
  "andhra pradesh": "AP",
  "arunachal pradesh": "AR",
  assam: "AS",
  bihar: "BR",
  chhattisgarh: "CG",
  chattisgarh: "CG",
  goa: "GA",
  gujarat: "GJ",
  haryana: "HR",
  "himachal pradesh": "HP",
  jharkhand: "JH",
  karnataka: "KA",
  kerala: "KL",
  "madhya pradesh": "MP",
  maharashtra: "MH",
  manipur: "MN",
  meghalaya: "ML",
  mizoram: "MZ",
  nagaland: "NL",
  odisha: "OD",
  orissa: "OD",
  punjab: "PB",
  rajasthan: "RJ",
  sikkim: "SK",
  "tamil nadu": "TN",
  telangana: "TG",
  tripura: "TR",
  "uttar pradesh": "UP",
  uttarakhand: "UK",
  uttaranchal: "UK",
  "west bengal": "WB",
  // 8 Union Territories
  "andaman and nicobar islands": "AN",
  "andaman & nicobar islands": "AN",
  chandigarh: "CH",
  "dadra and nagar haveli and daman and diu": "DN",
  "dadra & nagar haveli and daman & diu": "DN",
  "dadra and nagar haveli": "DN",
  "daman and diu": "DN",
  delhi: "DL",
  "new delhi": "DL",
  "nct of delhi": "DL",
  "jammu and kashmir": "JK",
  "jammu & kashmir": "JK",
  ladakh: "LA",
  lakshadweep: "LD",
  puducherry: "PY",
  pondicherry: "PY",
};

export function normalizeStateCode(stateOrCode?: string | null): string {
  const raw = stateOrCode?.trim();
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (STATE_NAME_TO_CODE[lower]) {
    return STATE_NAME_TO_CODE[lower];
  }
  return raw.toUpperCase();
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface ParsedNamePlateCustomisation extends NamePlateInput {
  kind: "NAME_PLATE";
  plateColour?: string;
  plateColourHex?: string;
  basePrice?: number;
  fittingSurcharge?: number;
  glassSurcharge?: number;
}

export interface ParsedEmbroideryCustomisation {
  kind: "EMBROIDERY";
  customText: string;
}

export type ParsedCartCustomisation =
  | ParsedNamePlateCustomisation
  | ParsedEmbroideryCustomisation;

export function parseCustomisationJson(raw: string | null): ParsedCartCustomisation | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return null;

    if (
      parsed.kind === "NAME_PLATE" ||
      (typeof parsed.category === "string" && typeof parsed.printedName === "string")
    ) {
      return {
        kind: "NAME_PLATE",
        category: String(parsed.category ?? ""),
        printedName: String(parsed.printedName ?? ""),
        designation:
          typeof parsed.designation === "string" ? parsed.designation : undefined,
        material: String(parsed.material ?? ""),
        fitting: String(parsed.fitting ?? ""),
        glassShield: Boolean(parsed.glassShield),
      };
    }

    if (typeof parsed.customText === "string" && parsed.customText.trim().length > 0) {
      return {
        kind: "EMBROIDERY",
        customText: parsed.customText.trim(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

export interface CalculatedCartItem {
  id: string;
  variantId: string;
  sku: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantTitle: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  taxRate: number;
  taxAmount: number;
  isCustomised: boolean;
  isNamePlate: boolean;
  codAllowed: boolean;
  customisation: ParsedCartCustomisation | null;
  namePlateBreakdown: ReturnType<typeof calculateNamePlatePrice> | null;
}

export interface CartSummary {
  cartId: string;
  items: CalculatedCartItem[];
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
  codEligible: boolean;
  codDisabledReason: string | null;
  appliedCouponCode: string | null;
  couponId: string | null;
  gstEnabled: boolean;
  freeShippingThreshold: number;
}

async function getGstConfig(db: DbClient): Promise<GstConfig> {
  try {
    const row = await db.storeSetting.findUnique({ where: { key: "gst_config" } });
    if (!row?.valueJson) return DEFAULT_GST_CONFIG;
    const parsed = JSON.parse(row.valueJson) as Partial<GstConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      defaultRate:
        typeof parsed.defaultRate === "number" && parsed.defaultRate >= 0
          ? parsed.defaultRate
          : DEFAULT_GST_CONFIG.defaultRate,
      sellerStateCode:
        typeof parsed.sellerStateCode === "string" && parsed.sellerStateCode.trim()
          ? normalizeStateCode(parsed.sellerStateCode)
          : DEFAULT_GST_CONFIG.sellerStateCode,
    };
  } catch {
    return DEFAULT_GST_CONFIG;
  }
}

async function getShippingConfig(db: DbClient): Promise<ShippingConfig> {
  try {
    const row = await db.storeSetting.findUnique({ where: { key: "shipping_config" } });
    if (!row?.valueJson) return DEFAULT_SHIPPING_CONFIG;
    const parsed = JSON.parse(row.valueJson) as Partial<ShippingConfig>;
    return {
      freeShippingThreshold:
        typeof parsed.freeShippingThreshold === "number" && parsed.freeShippingThreshold >= 0
          ? parsed.freeShippingThreshold
          : DEFAULT_SHIPPING_CONFIG.freeShippingThreshold,
      flatRate:
        typeof parsed.flatRate === "number" && parsed.flatRate >= 0
          ? parsed.flatRate
          : DEFAULT_SHIPPING_CONFIG.flatRate,
    };
  } catch {
    return DEFAULT_SHIPPING_CONFIG;
  }
}

export async function getOrCreateCart(identity: {
  customerId?: string;
  guestToken?: string;
}) {
  if (identity.customerId) {
    const existingCustomerCart = await prisma.cart.findFirst({
      where: { customerId: identity.customerId },
      orderBy: { updatedAt: "desc" },
    });
    if (existingCustomerCart) {
      return existingCustomerCart;
    }

    if (identity.guestToken) {
      const guestCart = await prisma.cart.findUnique({
        where: { guestToken: identity.guestToken },
      });
      if (guestCart && !guestCart.customerId) {
        return prisma.cart.update({
          where: { id: guestCart.id },
          data: { customerId: identity.customerId },
        });
      }
    }

    return prisma.cart.create({
      data: {
        customerId: identity.customerId,
      },
    });
  }

  if (identity.guestToken) {
    const existingGuestCart = await prisma.cart.findUnique({
      where: { guestToken: identity.guestToken },
    });
    if (existingGuestCart) {
      return existingGuestCart;
    }

    return prisma.cart.create({
      data: {
        guestToken: identity.guestToken,
      },
    });
  }

  const newGuestToken = crypto.randomBytes(24).toString("hex");
  return prisma.cart.create({
    data: {
      guestToken: newGuestToken,
    },
  });
}

export interface AddToCartInput {
  variantId?: string;
  quantity?: number;
  customText?: string;
  namePlate?: NamePlateInput;
  /** When true, skips full price/tax/coupon recalculation and returns lightweight itemCount. */
  fast?: boolean;
}

async function resolveNamePlateVariant(config: NamePlateConfig) {
  const bySlug = await prisma.product.findUnique({
    where: { slug: "custom-engraved-name-plate" },
    include: {
      variants: {
        where: { isActive: true, archivedAt: null },
        orderBy: { createdAt: "asc" },
        take: 1,
      },
    },
  });

  if (bySlug?.variants[0]) {
    return bySlug.variants[0];
  }

  const fallback = await prisma.productVariant.findFirst({
    where: {
      isActive: true,
      archivedAt: null,
      product: {
        status: PublishStatus.PUBLISHED,
        archivedAt: null,
        isCustomisable: true,
        codAllowed: false,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!fallback) {
    throw new CartValidationError(
      config.categories.length > 0
        ? "Name Plate product variant is not configured in the catalogue"
        : "Name Plate product unavailable"
    );
  }

  return fallback;
}

export async function addToCart(cartId: string, input: AddToCartInput) {
  const quantity = input.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new CartValidationError("Quantity must be an integer between 1 and 100");
  }

  let targetVariantId = input.variantId?.trim();
  let customisationJson: string | null = null;
  let isNamePlate = false;

  if (input.namePlate) {
    const config = await getNamePlateConfig();
    try {
      const validated = validateNamePlateInput(input.namePlate, config);
      customisationJson = JSON.stringify({
        kind: "NAME_PLATE",
        ...validated,
      });
      isNamePlate = true;
    } catch (err) {
      if (err instanceof NamePlateValidationError) {
        throw new CartValidationError(err.message);
      }
      throw err;
    }

    if (!targetVariantId) {
      const npVariant = await resolveNamePlateVariant(config);
      targetVariantId = npVariant.id;
    }
  } else if (input.customText?.trim()) {
    customisationJson = JSON.stringify({
      kind: "EMBROIDERY",
      customText: input.customText.trim().slice(0, 60),
    });
  }

  if (!targetVariantId) {
    throw new CartValidationError("variantId is required");
  }

  // Run cart verification, variant lookup, and existing cart items fetch in parallel
  // to cut remote database latency dramatically.
  const [cartCheck, variant, existingItems] = await Promise.all([
    prisma.cart.findUnique({ where: { id: cartId }, select: { id: true } }),
    prisma.productVariant.findUnique({
      where: { id: targetVariantId },
      include: {
        product: {
          select: { id: true, status: true, archivedAt: true, isCustomisable: true },
        },
        inventory: true,
      },
    }),
    prisma.cartItem.findMany({
      where: { cartId },
      select: { id: true, variantId: true, quantity: true, customisationJson: true },
    }),
  ]);

  if (!cartCheck) {
    throw new CartNotFoundError();
  }

  if (
    !variant ||
    !variant.isActive ||
    variant.archivedAt !== null ||
    variant.product.status !== PublishStatus.PUBLISHED ||
    variant.product.archivedAt !== null
  ) {
    throw new CartValidationError("Selected product variant is not available");
  }

  const sameVariantItems = existingItems.filter((item) => item.variantId === targetVariantId);

  const matchingItem = sameVariantItems.find(
    (item) => (item.customisationJson ?? null) === (customisationJson ?? null)
  );

  const totalVariantQtyInCart = sameVariantItems.reduce((acc, item) => acc + item.quantity, 0);
  const desiredTotalQty = totalVariantQtyInCart + quantity;

  if (!isNamePlate && variant.inventory && !variant.inventory.allowBackorder) {
    const available = variant.inventory.quantityOnHand - variant.inventory.reservedQuantity;
    if (available < desiredTotalQty) {
      throw new InsufficientStockError(
        available <= 0
          ? "This variant is currently out of stock"
          : `Only ${available} unit(s) available in stock`
      );
    }
  }

  if (matchingItem) {
    await prisma.cartItem.update({
      where: { id: matchingItem.id },
      data: { quantity: matchingItem.quantity + quantity },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId,
        variantId: targetVariantId,
        quantity,
        customisationJson,
      },
    });
  }

  if (input.fast) {
    const itemCount =
      existingItems.reduce((acc, item) => acc + item.quantity, 0) + quantity;
    return {
      cartId,
      itemCount,
      fast: true as const,
    };
  }

  return recalculateCart(cartId);
}

export async function updateCartItemQuantity(
  cartId: string,
  itemId: string,
  quantity: number
) {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100) {
    throw new CartValidationError("Quantity must be an integer between 0 and 100");
  }

  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId },
    include: {
      variant: { include: { inventory: true } },
    },
  });

  if (!item) {
    throw new CartNotFoundError("Cart item not found");
  }

  if (quantity === 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
    return recalculateCart(cartId);
  }

  const parsedCustomisation = parseCustomisationJson(item.customisationJson);
  const isNamePlate = parsedCustomisation?.kind === "NAME_PLATE";

  if (!isNamePlate && item.variant.inventory && !item.variant.inventory.allowBackorder) {
    const available =
      item.variant.inventory.quantityOnHand - item.variant.inventory.reservedQuantity;
    if (available < quantity) {
      throw new InsufficientStockError(
        `Only ${Math.max(0, available)} unit(s) available in stock`
      );
    }
  }

  await prisma.cartItem.update({
    where: { id: item.id },
    data: { quantity },
  });

  return recalculateCart(cartId);
}

export async function removeCartItem(cartId: string, itemId: string) {
  const existing = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId },
    select: { id: true },
  });

  if (!existing) {
    throw new CartNotFoundError("Cart item not found");
  }

  await prisma.cartItem.delete({ where: { id: existing.id } });
  return recalculateCart(cartId);
}

export async function applyCouponToCart(cartId: string, couponCode: string | null) {
  const trimmed = couponCode?.trim().toUpperCase() || null;
  if (!trimmed) {
    await prisma.cart.update({
      where: { id: cartId },
      data: { couponCode: null },
    });
    return recalculateCart(cartId);
  }

  const summary = await recalculateCart(cartId, { couponCode: trimmed });
  await prisma.cart.update({
    where: { id: cartId },
    data: { couponCode: summary.appliedCouponCode },
  });
  return summary;
}

export async function recalculateCart(
  cartId: string,
  options?: { couponCode?: string; stateCode?: string },
  db: DbClient = prisma
): Promise<CartSummary> {
  const cart = await db.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  gstRate: true,
                  isCustomisable: true,
                  codAllowed: true,
                  status: true,
                  archivedAt: true,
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
  });

  if (!cart) {
    throw new CartNotFoundError(`Cart ${cartId} not found`);
  }

  const [namePlateConfig, gstConfig, shippingConfig] = await Promise.all([
    getNamePlateConfig(),
    getGstConfig(db),
    getShippingConfig(db),
  ]);

  let subtotal = 0;
  let itemCount = 0;
  let codEligible = true;
  let codDisabledReason: string | null = null;

  const calculatedItems: CalculatedCartItem[] = [];

  for (const item of cart.items) {
    if (
      !item.variant ||
      item.variant.isActive === false ||
      item.variant.archivedAt != null ||
      item.variant.product.status !== PublishStatus.PUBLISHED ||
      item.variant.product.archivedAt != null
    ) {
      throw new CartValidationError(
        `Product "${item.variant?.product?.name ?? "item"}" (${item.variant?.title ?? ""}) is no longer available`
      );
    }

    const parsedCustomisation = parseCustomisationJson(item.customisationJson);
    const isNamePlate = parsedCustomisation?.kind === "NAME_PLATE";
    const isCustomised = parsedCustomisation !== null;

    let unitPrice = Number(item.variant.price);
    let namePlateBreakdown: ReturnType<typeof calculateNamePlatePrice> | null = null;

    if (isNamePlate && parsedCustomisation) {
      const validated = validateNamePlateInput(parsedCustomisation, namePlateConfig);
      namePlateBreakdown = calculateNamePlatePrice(validated, namePlateConfig);
      unitPrice = namePlateBreakdown.unitPrice;
    }

    const lineTotal = round2(unitPrice * item.quantity);
    subtotal = round2(subtotal + lineTotal);
    itemCount += item.quantity;

    const itemCodAllowed = !isCustomised && item.variant.product.codAllowed;
    if (!itemCodAllowed) {
      codEligible = false;
      codDisabledReason = isNamePlate
        ? "Personalised Name Plates are prepaid-only (COD is disabled)."
        : "Cash on Delivery is disabled for customised or prepaid-only items in your cart.";
    }

    const taxRate = Number(item.variant.product.gstRate ?? gstConfig.defaultRate);

    calculatedItems.push({
      id: item.id,
      variantId: item.variantId,
      sku: item.variant.sku,
      productId: item.variant.product.id,
      productName: item.variant.product.name,
      productSlug: item.variant.product.slug,
      variantTitle: item.variant.title,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      taxRate,
      taxAmount: 0,
      isCustomised,
      isNamePlate,
      codAllowed: itemCodAllowed,
      customisation: parsedCustomisation,
      namePlateBreakdown,
    });
  }

  const requestedCouponCode =
    options?.couponCode !== undefined
      ? options.couponCode.trim().toUpperCase() || null
      : cart.couponCode?.trim().toUpperCase() || null;

  let discountTotal = 0;
  let appliedCouponCode: string | null = null;
  let couponId: string | null = null;

  if (requestedCouponCode && calculatedItems.length > 0) {
    const coupon = await db.coupon.findUnique({
      where: { code: requestedCouponCode },
    });

    const explicitCouponRequest = options?.couponCode !== undefined;

    if (!coupon || coupon.status !== PublishStatus.PUBLISHED) {
      if (explicitCouponRequest) {
        throw new CartValidationError("Invalid or inactive coupon code");
      }
    } else {
      const now = new Date();
      const notStarted = coupon.startsAt && coupon.startsAt > now;
      const expired = coupon.endsAt && coupon.endsAt < now;
      const exhausted =
        coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit;
      const belowMin =
        coupon.minOrderAmount !== null && subtotal < Number(coupon.minOrderAmount);

      let perUserExceeded = false;
      if (cart.customerId && coupon.perUserLimit > 0) {
        const userRedemptions = await db.couponRedemption.count({
          where: {
            couponId: coupon.id,
            customerId: cart.customerId,
          },
        });
        if (userRedemptions >= coupon.perUserLimit) {
          perUserExceeded = true;
        }
      }

      if (notStarted || expired) {
        if (explicitCouponRequest) {
          throw new CartValidationError("This coupon has expired or is not active yet");
        }
      } else if (exhausted) {
        if (explicitCouponRequest) {
          throw new CartValidationError("This coupon has reached its usage limit");
        }
      } else if (perUserExceeded) {
        if (explicitCouponRequest) {
          throw new CartValidationError(
            "You have reached the per-customer usage limit for this coupon"
          );
        }
      } else if (belowMin) {
        if (explicitCouponRequest) {
          throw new CartValidationError(
            `Minimum order amount of ₹${Number(coupon.minOrderAmount)} required for this coupon`
          );
        }
      } else {
        if (coupon.discountType === DiscountType.PERCENTAGE) {
          discountTotal = round2((subtotal * Number(coupon.discountValue)) / 100);
          if (coupon.maxDiscount !== null) {
            discountTotal = Math.min(discountTotal, Number(coupon.maxDiscount));
          }
        } else {
          discountTotal = Math.min(subtotal, Number(coupon.discountValue));
        }
        discountTotal = round2(Math.max(0, Math.min(subtotal, discountTotal)));
        appliedCouponCode = coupon.code;
        couponId = coupon.id;
      }
    }
  }

  const netSubtotal = round2(Math.max(0, subtotal - discountTotal));

  const shippingTotal =
    calculatedItems.length === 0
      ? 0
      : shippingConfig.freeShippingThreshold > 0 && netSubtotal >= shippingConfig.freeShippingThreshold
        ? 0
        : shippingConfig.flatRate;

  let taxTotal = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;

  if (gstConfig.enabled && netSubtotal > 0) {
    const discountRatio = subtotal > 0 ? netSubtotal / subtotal : 1;
    for (const item of calculatedItems) {
      const taxableAmount = round2(item.lineTotal * discountRatio);
      item.taxAmount = round2((taxableAmount * item.taxRate) / 100);
      taxTotal = round2(taxTotal + item.taxAmount);
    }

    const buyerState = normalizeStateCode(options?.stateCode);
    const sellerState = normalizeStateCode(gstConfig.sellerStateCode);

    if (buyerState && sellerState && buyerState === sellerState) {
      cgstTotal = round2(taxTotal / 2);
      sgstTotal = round2(taxTotal - cgstTotal);
      igstTotal = 0;
    } else {
      igstTotal = taxTotal;
      cgstTotal = 0;
      sgstTotal = 0;
    }
  }

  const grandTotal = round2(netSubtotal + shippingTotal + taxTotal);

  return {
    cartId: cart.id,
    items: calculatedItems,
    itemCount,
    subtotal,
    discountTotal,
    shippingTotal,
    taxTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    grandTotal,
    codEligible,
    codDisabledReason,
    appliedCouponCode,
    couponId,
    gstEnabled: gstConfig.enabled,
    freeShippingThreshold: shippingConfig.freeShippingThreshold,
  };
}
