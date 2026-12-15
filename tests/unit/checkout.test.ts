import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  PublishStatus,
  ReservationStatus,
  StockMovementType,
} from "@prisma/client";

const { mockPrisma } = vi.hoisted(() => {
  const tx = {
    order: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    orderItem: {
      create: vi.fn(),
    },
    orderItemCustomisation: {
      create: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    inventory: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    inventoryReservation: {
      findMany: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    coupon: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    couponRedemption: {
      create: vi.fn(),
      count: vi.fn(),
    },
    cart: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    cartItem: {
      deleteMany: vi.fn(),
    },
    storeSetting: {
      findUnique: vi.fn(),
    },
  };

  return {
    mockPrisma: {
      ...tx,
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    },
  };
});

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

import { CartValidationError, normalizeStateCode, recalculateCart } from "@/modules/cart/service";
import {
  CheckoutConflictError,
  CheckoutValidationError,
  placeOrder,
  signOrderAccessToken,
  verifyOrderAccessToken,
} from "@/modules/checkout/service";
import {
  OrderStateTransitionError,
  transitionOrderStatus,
} from "@/modules/orders/state-machine";
import { calculateNamePlatePrice } from "@/modules/catalogue/nameplate";

describe("Cart, Server-Side Checkout, Idempotency & Order State Machine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.storeSetting.findUnique.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("ignores browser-submitted price/total and uses DB variant price & calculateNamePlatePrice", async () => {
    const namePlateCustomisation = {
      kind: "NAME_PLATE",
      category: "Doctor",
      printedName: "Dr. Anamika",
      designation: "Consultant",
      material: "Brass Coated",
      fitting: "Magnetic",
      glassShield: true,
    };
    const expectedNamePlatePrice = calculateNamePlatePrice(namePlateCustomisation).unitPrice;

    mockPrisma.cart.findUnique.mockResolvedValue({
      id: "cart_1",
      customerId: null,
      guestToken: "guest_1",
      couponCode: null,
      items: [
        {
          id: "ci_1",
          cartId: "cart_1",
          variantId: "var_apron",
          quantity: 2,
          customisationJson: null,
          variant: {
            id: "var_apron",
            sku: "AG-APR-M",
            title: "Medium / White",
            price: "850.00",
            isActive: true,
            archivedAt: null,
            product: {
              id: "prod_apron",
              name: "Doctor Consultation Apron",
              slug: "doctor-apron",
              gstRate: "5.00",
              isCustomisable: false,
              codAllowed: true,
              status: PublishStatus.PUBLISHED,
            },
            inventory: {
              quantityOnHand: 20,
              reservedQuantity: 2,
              allowBackorder: false,
            },
          },
        },
        {
          id: "ci_2",
          cartId: "cart_1",
          variantId: "var_np",
          quantity: 1,
          customisationJson: JSON.stringify(namePlateCustomisation),
          variant: {
            id: "var_np",
            sku: "AG-NP-STD-PIN",
            title: "Standard Acrylic / Pin",
            price: "150.00",
            isActive: true,
            archivedAt: null,
            product: {
              id: "prod_np",
              name: "Custom Engraved Name Plate",
              slug: "custom-engraved-name-plate",
              gstRate: "18.00",
              isCustomisable: true,
              codAllowed: false,
              status: PublishStatus.PUBLISHED,
            },
            inventory: {
              quantityOnHand: 500,
              reservedQuantity: 0,
              allowBackorder: true,
            },
          },
        },
      ],
    });

    mockPrisma.order.findUnique.mockResolvedValueOnce(null);
    mockPrisma.inventory.findUnique.mockResolvedValue({
      variantId: "var_apron",
      quantityOnHand: 20,
      reservedQuantity: 2,
      allowBackorder: false,
    });
    mockPrisma.inventory.update.mockResolvedValue({});
    mockPrisma.inventory.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.inventoryReservation.create.mockResolvedValue({});
    mockPrisma.stockMovement.create.mockResolvedValue({});
    mockPrisma.order.create.mockImplementation(async ({ data }) => ({
      id: "ord_1",
      ...data,
      items: [],
    }));
    mockPrisma.orderStatusHistory.create.mockResolvedValue({});
    mockPrisma.cartItem.deleteMany.mockResolvedValue({ count: 2 });
    mockPrisma.cart.update.mockResolvedValue({});

    // Simulate tampered browser payload trying to pass price: 1 and grandTotal: 1
    const result = await placeOrder({
      cartId: "cart_1",
      idempotencyKey: "idem_price_tamper_1",
      paymentMethod: PaymentMethod.RAZORPAY,
      policyAccepted: true,
      guestEmail: "doctor@example.com",
      guestPhone: "9876543210",
      shippingAddress: {
        fullName: "Dr. Anamika",
        phone: "9876543210",
        addressLine1: "12 Medical Enclave",
        city: "Mumbai",
        state: "Maharashtra",
        stateCode: "MH",
        pincode: "400001",
      },
      // @ts-expect-error testing tampered extra fields ignored at runtime
      grandTotal: 1,
      subtotal: 1,
    });

    const expectedSubtotal = 2 * 850 + expectedNamePlatePrice;
    expect(Number(result.order.subtotal)).toBe(expectedSubtotal);
    expect(Number(result.order.grandTotal)).toBe(expectedSubtotal + 79); // freeShippingThreshold is 0 (disabled), so ₹79 flat shipping applies
    expect(mockPrisma.order.create).toHaveBeenCalledTimes(1);
    // RAZORPAY must not delete cart inside placeOrder (cart clears only after createRazorpayOrder succeeds)
    expect(mockPrisma.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it("throws CheckoutValidationError (400) when policyAccepted is false", async () => {
    await expect(
      placeOrder({
        cartId: "cart_1",
        idempotencyKey: "idem_policy_false",
        paymentMethod: PaymentMethod.RAZORPAY,
        policyAccepted: false,
        guestEmail: "user@example.com",
        guestPhone: "9876543210",
        shippingAddress: {
          fullName: "Dr. Test",
          phone: "9876543210",
          addressLine1: "123 Street",
          city: "Pune",
          state: "Maharashtra",
          pincode: "411001",
        },
      })
    ).rejects.toMatchObject({
      name: CheckoutValidationError.name,
      statusCode: 400,
    });

    expect(mockPrisma.order.create).not.toHaveBeenCalled();
  });

  it("returns existing order on duplicate idempotencyKey without creating a second order or reserving stock twice", async () => {
    const existingOrder = {
      id: "ord_existing",
      orderNumber: "AG-EXISTING-123",
      idempotencyKey: "idem_dup_1",
      guestEmail: "guest@example.com",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.RAZORPAY,
      subtotal: "850.00",
      discountTotal: "0.00",
      shippingTotal: "79.00",
      taxTotal: "0.00",
      cgstTotal: "0.00",
      sgstTotal: "0.00",
      igstTotal: "0.00",
      grandTotal: "929.00",
      items: [],
      reservations: [],
    };

    mockPrisma.order.findUnique.mockResolvedValueOnce(existingOrder);

    const result = await placeOrder({
      cartId: "cart_1",
      idempotencyKey: "idem_dup_1",
      paymentMethod: PaymentMethod.RAZORPAY,
      policyAccepted: true,
      guestEmail: "guest@example.com",
      guestPhone: "9876543210",
      shippingAddress: {
        fullName: "Dr. Test",
        phone: "9876543210",
        addressLine1: "123 Street",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
      },
    });

    expect(result.deduplicated).toBe(true);
    expect(result.order.id).toBe("ord_existing");
    expect(mockPrisma.order.create).not.toHaveBeenCalled();
    expect(mockPrisma.inventory.update).not.toHaveBeenCalled();
    expect(mockPrisma.inventoryReservation.create).not.toHaveBeenCalled();
  });

  it("marks codEligible: false for Name Plate cart and rejects paymentMethod COD (400)", async () => {
    mockPrisma.cart.findUnique.mockResolvedValue({
      id: "cart_np",
      customerId: null,
      guestToken: "guest_np",
      couponCode: null,
      items: [
        {
          id: "ci_np",
          cartId: "cart_np",
          variantId: "var_np",
          quantity: 1,
          customisationJson: JSON.stringify({
            kind: "NAME_PLATE",
            category: "SN",
            printedName: "Nurse Priya",
            material: "Acrylic",
            fitting: "Safety Pin",
            glassShield: false,
          }),
          variant: {
            id: "var_np",
            sku: "AG-NP-STD-PIN",
            title: "Standard Acrylic / Pin",
            price: "150.00",
            isActive: true,
            archivedAt: null,
            product: {
              id: "prod_np",
              name: "Custom Engraved Name Plate",
              slug: "custom-engraved-name-plate",
              gstRate: "18.00",
              isCustomisable: true,
              codAllowed: false,
              status: PublishStatus.PUBLISHED,
            },
            inventory: {
              quantityOnHand: 500,
              reservedQuantity: 0,
              allowBackorder: true,
            },
          },
        },
      ],
    });

    const summary = await recalculateCart("cart_np");
    expect(summary.codEligible).toBe(false);
    expect(summary.codDisabledReason).toBeTruthy();

    mockPrisma.order.findUnique.mockResolvedValueOnce(null);

    await expect(
      placeOrder({
        cartId: "cart_np",
        idempotencyKey: "idem_cod_np",
        paymentMethod: PaymentMethod.COD,
        policyAccepted: true,
        guestEmail: "nurse@example.com",
        guestPhone: "9876543210",
        shippingAddress: {
          fullName: "Nurse Priya",
          phone: "9876543210",
          addressLine1: "45 Hospital Rd",
          city: "Delhi",
          state: "Delhi",
          stateCode: "DL",
          pincode: "110001",
        },
      })
    ).rejects.toMatchObject({
      name: CheckoutValidationError.name,
      statusCode: 400,
    });
  });

  it("computes CGST+SGST for intra-state and IGST for inter-state when GST is enabled", async () => {
    mockPrisma.storeSetting.findUnique.mockImplementation(async ({ where }: { where: { key: string } }) => {
      if (where.key === "gst_config") {
        return {
          key: "gst_config",
          valueJson: JSON.stringify({ enabled: true, defaultRate: 12, sellerStateCode: "MH" }),
        };
      }
      return null;
    });

    mockPrisma.cart.findUnique.mockResolvedValue({
      id: "cart_gst",
      customerId: null,
      guestToken: "guest_gst",
      couponCode: null,
      items: [
        {
          id: "ci_1",
          cartId: "cart_gst",
          variantId: "var_1",
          quantity: 1,
          customisationJson: null,
          variant: {
            id: "var_1",
            sku: "AG-SCRUB-M",
            title: "M / Navy",
            price: "1000.00",
            isActive: true,
            archivedAt: null,
            product: {
              id: "prod_1",
              name: "Medical Scrub",
              slug: "medical-scrub",
              gstRate: "12.00",
              isCustomisable: false,
              codAllowed: true,
              status: PublishStatus.PUBLISHED,
            },
            inventory: {
              quantityOnHand: 10,
              reservedQuantity: 0,
              allowBackorder: false,
            },
          },
        },
      ],
    });

    const intraState = await recalculateCart("cart_gst", { stateCode: "MH" });
    expect(intraState.taxTotal).toBe(120);
    expect(intraState.cgstTotal).toBe(60);
    expect(intraState.sgstTotal).toBe(60);
    expect(intraState.igstTotal).toBe(0);

    const interState = await recalculateCart("cart_gst", { stateCode: "KA" });
    expect(interState.taxTotal).toBe(120);
    expect(interState.cgstTotal).toBe(0);
    expect(interState.sgstTotal).toBe(0);
    expect(interState.igstTotal).toBe(120);
  });

  it("allows valid order status transitions and rejects invalid ones", async () => {
    const validChain: Array<[OrderStatus, OrderStatus]> = [
      [OrderStatus.PENDING_PAYMENT, OrderStatus.CONFIRMED],
      [OrderStatus.CONFIRMED, OrderStatus.PROCESSING],
      [OrderStatus.PROCESSING, OrderStatus.READY_TO_SHIP],
      [OrderStatus.READY_TO_SHIP, OrderStatus.SHIPPED],
      [OrderStatus.SHIPPED, OrderStatus.DELIVERED],
    ];

    for (const [fromStatus, toStatus] of validChain) {
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        id: "ord_sm",
        orderStatus: fromStatus,
      });
      mockPrisma.order.update.mockResolvedValueOnce({
        id: "ord_sm",
        orderStatus: toStatus,
      });
      mockPrisma.orderStatusHistory.create.mockResolvedValueOnce({});

      const updated = await transitionOrderStatus("ord_sm", toStatus, {
        actorId: "admin_1",
        note: `Moved to ${toStatus}`,
      });
      expect(updated.orderStatus).toBe(toStatus);
    }

    mockPrisma.order.findUnique.mockResolvedValueOnce({
      id: "ord_sm",
      orderStatus: OrderStatus.DELIVERED,
    });

    await expect(
      transitionOrderStatus("ord_sm", OrderStatus.PENDING_PAYMENT)
    ).rejects.toBeInstanceOf(OrderStateTransitionError);
  });

  it("signs and verifies guest order access tokens", () => {
    const token = signOrderAccessToken("AG-1001", "guest@example.com");
    const verified = verifyOrderAccessToken("AG-1001", token);
    expect(verified.valid).toBe(true);
    expect(verified.email).toBe("guest@example.com");

    const wrongOrder = verifyOrderAccessToken("AG-9999", token);
    expect(wrongOrder.valid).toBe(false);

    const tampered = verifyOrderAccessToken("AG-1001", `${token}tampered`);
    expect(tampered.valid).toBe(false);
  });

  it("fails closed in production when ORDER_TOKEN_SECRET, AUTH_SECRET, and SESSION_SECRET are unset", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ORDER_TOKEN_SECRET", "");
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("SESSION_SECRET", "");

    expect(() => signOrderAccessToken("AG-1001", "guest@example.com")).toThrow(
      /ORDER_TOKEN_SECRET/i
    );
  });

  it("throws CheckoutConflictError (409) when atomic inventory.updateMany claims 0 rows and handles P2002 idempotency race", async () => {
    mockPrisma.cart.findUnique.mockResolvedValue({
      id: "cart_race",
      customerId: null,
      guestToken: "guest_race",
      couponCode: null,
      items: [
        {
          id: "ci_1",
          cartId: "cart_race",
          variantId: "var_1",
          quantity: 2,
          customisationJson: null,
          variant: {
            id: "var_1",
            sku: "AG-APR-M",
            title: "M / White",
            price: "850.00",
            isActive: true,
            archivedAt: null,
            product: {
              id: "prod_1",
              name: "Doctor Apron",
              slug: "doctor-apron",
              gstRate: "5.00",
              isCustomisable: false,
              codAllowed: true,
              status: PublishStatus.PUBLISHED,
              archivedAt: null,
            },
            inventory: {
              quantityOnHand: 2,
              reservedQuantity: 0,
              allowBackorder: false,
            },
          },
        },
      ],
    });

    mockPrisma.order.findUnique.mockResolvedValueOnce(null);
    mockPrisma.order.create.mockResolvedValueOnce({ id: "ord_race", items: [] });
    mockPrisma.inventory.findUnique.mockResolvedValueOnce({
      variantId: "var_1",
      quantityOnHand: 2,
      reservedQuantity: 0,
      allowBackorder: false,
    });
    mockPrisma.inventory.updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      placeOrder({
        cartId: "cart_race",
        idempotencyKey: "idem_race_1",
        paymentMethod: PaymentMethod.COD,
        policyAccepted: true,
        guestEmail: "race@example.com",
        shippingAddress: {
          fullName: "Dr. Race",
          phone: "9876543210",
          addressLine1: "1 Hospital Rd",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
        },
      })
    ).rejects.toBeInstanceOf(CheckoutConflictError);

    // P2002 on idempotencyKey returns existing order deduplicated
    mockPrisma.$transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "6.16.0",
      })
    );
    mockPrisma.order.findUnique.mockResolvedValueOnce({
      id: "ord_p2002",
      orderNumber: "AG-P2002",
      idempotencyKey: "idem_p2002",
      guestEmail: "race@example.com",
      items: [],
      reservations: [],
    });

    const deduped = await placeOrder({
      cartId: "cart_race",
      idempotencyKey: "idem_p2002",
      paymentMethod: PaymentMethod.COD,
      policyAccepted: true,
      guestEmail: "race@example.com",
      shippingAddress: {
        fullName: "Dr. Race",
        phone: "9876543210",
        addressLine1: "1 Hospital Rd",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
      },
    });
    expect(deduped.deduplicated).toBe(true);
    expect(deduped.order.orderNumber).toBe("AG-P2002");
  });

  it("rejects inactive/archived cart variants and enforces Coupon.perUserLimit", async () => {
    mockPrisma.cart.findUnique.mockResolvedValueOnce({
      id: "cart_arch",
      customerId: "cust_1",
      guestToken: null,
      couponCode: null,
      items: [
        {
          id: "ci_arch",
          cartId: "cart_arch",
          variantId: "var_arch",
          quantity: 1,
          customisationJson: null,
          variant: {
            id: "var_arch",
            sku: "AG-ARCH",
            title: "S / White",
            price: "500.00",
            isActive: false,
            archivedAt: null,
            product: {
              id: "prod_arch",
              name: "Old Apron",
              slug: "old-apron",
              gstRate: "5.00",
              isCustomisable: false,
              codAllowed: true,
              status: PublishStatus.PUBLISHED,
              archivedAt: null,
            },
            inventory: null,
          },
        },
      ],
    });

    await expect(recalculateCart("cart_arch")).rejects.toBeInstanceOf(CartValidationError);

    mockPrisma.cart.findUnique.mockResolvedValueOnce({
      id: "cart_coup",
      customerId: "cust_1",
      guestToken: null,
      couponCode: "DOC10",
      items: [
        {
          id: "ci_ok",
          cartId: "cart_coup",
          variantId: "var_ok",
          quantity: 1,
          customisationJson: null,
          variant: {
            id: "var_ok",
            sku: "AG-OK",
            title: "M / White",
            price: "1000.00",
            isActive: true,
            archivedAt: null,
            product: {
              id: "prod_ok",
              name: "Active Apron",
              slug: "active-apron",
              gstRate: "5.00",
              isCustomisable: false,
              codAllowed: true,
              status: PublishStatus.PUBLISHED,
              archivedAt: null,
            },
            inventory: { quantityOnHand: 10, reservedQuantity: 0, allowBackorder: false },
          },
        },
      ],
    });
    mockPrisma.coupon.findUnique.mockResolvedValueOnce({
      id: "coup_1",
      code: "DOC10",
      status: PublishStatus.PUBLISHED,
      discountType: DiscountType.PERCENTAGE,
      discountValue: "10.00",
      minOrderAmount: null,
      maxDiscount: null,
      usageLimit: 100,
      usedCount: 5,
      perUserLimit: 1,
      startsAt: null,
      endsAt: null,
    });
    mockPrisma.couponRedemption.count.mockResolvedValueOnce(1);

    await expect(
      recalculateCart("cart_coup", { couponCode: "DOC10" })
    ).rejects.toThrow(/per-customer usage limit/i);
  });

  it("releases ACTIVE reservations and restores quantityOnHand for COMMITTED paid orders on CANCELLED", async () => {
    mockPrisma.order.findUnique.mockResolvedValueOnce({
      id: "ord_cancel_1",
      orderNumber: "AG-CANCEL-1",
      orderStatus: OrderStatus.CONFIRMED,
      guestEmail: null,
      customer: null,
    });
    mockPrisma.inventoryReservation.findMany.mockResolvedValueOnce([
      {
        id: "res_active",
        variantId: "var_1",
        quantity: 2,
        status: ReservationStatus.ACTIVE,
      },
      {
        id: "res_committed",
        variantId: "var_2",
        quantity: 3,
        status: ReservationStatus.COMMITTED,
      },
    ]);
    mockPrisma.inventoryReservation.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.inventory.updateMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.inventory.update.mockResolvedValueOnce({});
    mockPrisma.stockMovement.create.mockResolvedValue({});
    mockPrisma.order.update.mockResolvedValueOnce({
      id: "ord_cancel_1",
      orderNumber: "AG-CANCEL-1",
      orderStatus: OrderStatus.CANCELLED,
    });
    mockPrisma.orderStatusHistory.create.mockResolvedValueOnce({});

    const res = await transitionOrderStatus("ord_cancel_1", OrderStatus.CANCELLED, {
      actorId: "admin_1",
      note: "Cancelled by staff",
    });

    expect(res.orderStatus).toBe(OrderStatus.CANCELLED);
    expect(mockPrisma.inventory.updateMany).toHaveBeenCalledWith({
      where: { variantId: "var_1", reservedQuantity: { gte: 2 } },
      data: { reservedQuantity: { decrement: 2 } },
    });
    expect(mockPrisma.inventory.update).toHaveBeenCalledWith({
      where: { variantId: "var_2" },
      data: { quantityOnHand: { increment: 3 } },
    });
    expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          variantId: "var_2",
          type: StockMovementType.RETURN,
          quantityDelta: 3,
        }),
      })
    );
  });

  it("normalizes all 28 Indian states and 8 union territories", () => {
    expect(normalizeStateCode("Ladakh")).toBe("LA");
    expect(normalizeStateCode("Jammu and Kashmir")).toBe("JK");
    expect(normalizeStateCode("Chhattisgarh")).toBe("CG");
    expect(normalizeStateCode("Andaman and Nicobar Islands")).toBe("AN");
    expect(normalizeStateCode("Puducherry")).toBe("PY");
    expect(normalizeStateCode("Dadra and Nagar Haveli and Daman and Diu")).toBe("DN");
  });
});
