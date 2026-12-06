import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrderStatus, PaymentMethod, PaymentStatus, PublishStatus } from "@prisma/client";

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
    },
    inventoryReservation: {
      create: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    coupon: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    couponRedemption: {
      create: vi.fn(),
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

import { recalculateCart } from "@/modules/cart/service";
import {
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
    expect(Number(result.order.grandTotal)).toBe(expectedSubtotal); // >= 1499 so free shipping, GST disabled by default
    expect(mockPrisma.order.create).toHaveBeenCalledTimes(1);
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
});
