import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReservationStatus,
  StockMovementType,
} from "@prisma/client";

const TEST_ENCRYPTION_KEY =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const TEST_KEY_ID = "rzp_test_1234567890";
const TEST_KEY_SECRET = "rzp_secret_abcdefghij";
const TEST_WEBHOOK_SECRET = "whsec_test_secret_12345";

const { mockPrisma, mockRazorpayPaymentsFetch, mockRazorpayOrdersCreate } = vi.hoisted(() => {
  const tx = {
    order: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    payment: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    paymentWebhookEvent: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    inventoryReservation: {
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    inventory: {
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    integrationCredential: {
      findUnique: vi.fn(),
    },
  };

  return {
    mockPrisma: {
      ...tx,
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    },
    mockRazorpayPaymentsFetch: vi.fn(),
    mockRazorpayOrdersCreate: vi.fn(),
  };
});

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("razorpay", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      orders: {
        create: mockRazorpayOrdersCreate,
      },
      payments: {
        fetch: mockRazorpayPaymentsFetch,
      },
    })),
  };
});

import { encryptSecret } from "@/lib/crypto";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/modules/payments/razorpay";
import { POST as webhookPost } from "@/app/api/webhooks/razorpay/route";
import { POST as verifyPost } from "@/app/api/payments/razorpay/verify/route";

function signWebhookBody(rawBody: string, secret = TEST_WEBHOOK_SECRET): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

function signPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  secret = TEST_KEY_SECRET
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
}

describe("Razorpay Payments & Idempotent Webhooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("APP_ENCRYPTION_KEY", TEST_ENCRYPTION_KEY);

    const encryptedPayload = encryptSecret(
      JSON.stringify({
        keyId: TEST_KEY_ID,
        keySecret: TEST_KEY_SECRET,
        webhookSecret: TEST_WEBHOOK_SECRET,
      })
    );

    mockPrisma.integrationCredential.findUnique.mockResolvedValue({
      id: "cred_rzp",
      provider: "RAZORPAY",
      encryptedPayload,
      isActive: true,
      updatedAt: new Date(),
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("verifies payment and webhook HMAC signatures using constant-time comparison", () => {
    const rzpOrderId = "order_Rzp123";
    const rzpPaymentId = "pay_Rzp456";
    const validPaySig = signPayment(rzpOrderId, rzpPaymentId);

    expect(
      verifyRazorpayPaymentSignature(
        {
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: rzpPaymentId,
          razorpaySignature: validPaySig,
        },
        TEST_KEY_SECRET
      )
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature(
        {
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: rzpPaymentId,
          razorpaySignature: "0".repeat(64),
        },
        TEST_KEY_SECRET
      )
    ).toBe(false);

    const body = JSON.stringify({ event: "payment.captured" });
    const validWhSig = signWebhookBody(body);
    expect(verifyRazorpayWebhookSignature(body, validWhSig, TEST_WEBHOOK_SECRET)).toBe(true);
    expect(verifyRazorpayWebhookSignature(body, "bad_sig", TEST_WEBHOOK_SECRET)).toBe(false);
  });

  it("rejects webhook with invalid HMAC signature (401) and does not mutate Order or Payment", async () => {
    const rawBody = JSON.stringify({
      id: "evt_invalid_1",
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_123",
            order_id: "order_rzp_123",
            amount: 149900,
            currency: "INR",
            status: "captured",
          },
        },
      },
    });

    const req = new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "invalid_signature_hex",
      },
      body: rawBody,
    });

    const res = await webhookPost(req);
    expect([400, 401]).toContain(res.status);
    expect(mockPrisma.order.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.create).not.toHaveBeenCalled();
    expect(mockPrisma.paymentWebhookEvent.create).not.toHaveBeenCalled();
  });

  it("rejects verify endpoint with invalid HMAC signature (400) and does not mutate Order or Payment", async () => {
    const req = new Request("http://localhost/api/payments/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: "ord_1",
        razorpayOrderId: "order_rzp_1",
        razorpayPaymentId: "pay_rzp_1",
        razorpaySignature: "invalid_signature",
      }),
    });

    const res = await verifyPost(req);
    expect([400, 401]).toContain(res.status);
    expect(mockPrisma.order.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).not.toHaveBeenCalled();
    expect(mockRazorpayPaymentsFetch).not.toHaveBeenCalled();
  });

  it("processes valid payment.captured webhook: transitions PENDING_PAYMENT -> CONFIRMED, sets PAID, deducts reserved stock, and records event", async () => {
    const rawBody = JSON.stringify({
      id: "evt_cap_1",
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_rzp_cap_1",
            order_id: "order_rzp_cap_1",
            amount: 199900,
            currency: "INR",
            status: "captured",
            notes: {
              orderId: "ord_cap_1",
              orderNumber: "AG-1001",
            },
          },
        },
      },
    });

    mockPrisma.paymentWebhookEvent.findUnique.mockResolvedValue(null);
    mockPrisma.payment.findFirst.mockResolvedValue({
      id: "pmt_1",
      orderId: "ord_cap_1",
      providerOrderId: "order_rzp_cap_1",
      providerPaymentId: null,
      status: PaymentStatus.PENDING,
    });
    mockPrisma.order.findUnique.mockResolvedValue({
      id: "ord_cap_1",
      orderNumber: "AG-1001",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.RAZORPAY,
      grandTotal: "1999.00",
    });
    mockPrisma.inventoryReservation.findMany.mockResolvedValue([
      {
        id: "res_1",
        variantId: "var_1",
        orderId: "ord_cap_1",
        quantity: 2,
        status: ReservationStatus.ACTIVE,
      },
    ]);
    mockPrisma.inventoryReservation.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.order.update.mockResolvedValue({
      id: "ord_cap_1",
      orderStatus: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
    });

    const req = new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": signWebhookBody(rawBody),
      },
      body: rawBody,
    });

    const res = await webhookPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.deduplicated).toBe(false);

    expect(mockPrisma.paymentWebhookEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          provider: "RAZORPAY",
          providerEventId: "evt_cap_1",
          eventType: "payment.captured",
        }),
      })
    );

    expect(mockPrisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "pmt_1" },
        data: expect.objectContaining({
          providerPaymentId: "pay_rzp_cap_1",
          status: PaymentStatus.PAID,
        }),
      })
    );

    expect(mockPrisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord_cap_1" },
        data: expect.objectContaining({
          paymentStatus: PaymentStatus.PAID,
        }),
      })
    );

    expect(mockPrisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord_cap_1" },
        data: { orderStatus: OrderStatus.CONFIRMED },
      })
    );

    expect(mockPrisma.orderStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          orderId: "ord_cap_1",
          fromStatus: OrderStatus.PENDING_PAYMENT,
          toStatus: OrderStatus.CONFIRMED,
        }),
      })
    );

    expect(mockPrisma.inventoryReservation.updateMany).toHaveBeenCalledWith({
      where: { id: "res_1", status: ReservationStatus.ACTIVE },
      data: { status: ReservationStatus.COMMITTED },
    });

    expect(mockPrisma.inventory.update).toHaveBeenCalledWith({
      where: { variantId: "var_1" },
      data: {
        quantityOnHand: { decrement: 2 },
        reservedQuantity: { decrement: 2 },
      },
    });

    expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          variantId: "var_1",
          type: StockMovementType.SALE,
          quantityDelta: -2,
          referenceType: "ORDER",
          referenceId: "ord_cap_1",
        }),
      })
    );
  });

  it("deduplicates duplicate webhook with same providerEventId without re-running transitions or stock deductions", async () => {
    const rawBody = JSON.stringify({
      id: "evt_dup_1",
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_rzp_dup_1",
            order_id: "order_rzp_dup_1",
            amount: 199900,
            currency: "INR",
            status: "captured",
          },
        },
      },
    });

    mockPrisma.paymentWebhookEvent.findUnique.mockResolvedValue({
      id: "wh_existing",
      provider: "RAZORPAY",
      providerEventId: "evt_dup_1",
      eventType: "payment.captured",
      processedAt: new Date(),
    });

    const req = new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": signWebhookBody(rawBody),
      },
      body: rawBody,
    });

    const res = await webhookPost(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual(expect.objectContaining({ deduplicated: true }));
    expect(mockPrisma.order.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).not.toHaveBeenCalled();
    expect(mockPrisma.inventory.update).not.toHaveBeenCalled();
    expect(mockPrisma.stockMovement.create).not.toHaveBeenCalled();
  });

  it("handles payment.failed webhook by setting paymentStatus: FAILED", async () => {
    const rawBody = JSON.stringify({
      id: "evt_fail_1",
      event: "payment.failed",
      payload: {
        payment: {
          entity: {
            id: "pay_rzp_fail_1",
            order_id: "order_rzp_fail_1",
            amount: 199900,
            currency: "INR",
            status: "failed",
            notes: {
              orderId: "ord_fail_1",
            },
          },
        },
      },
    });

    mockPrisma.paymentWebhookEvent.findUnique.mockResolvedValue(null);
    mockPrisma.payment.findFirst.mockResolvedValue({
      id: "pmt_fail_1",
      orderId: "ord_fail_1",
      providerOrderId: "order_rzp_fail_1",
      status: PaymentStatus.PENDING,
    });
    mockPrisma.order.findUnique.mockResolvedValue({
      id: "ord_fail_1",
      orderNumber: "AG-FAIL-1",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.RAZORPAY,
    });

    const req = new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": signWebhookBody(rawBody),
      },
      body: rawBody,
    });

    const res = await webhookPost(req);
    expect(res.status).toBe(200);

    expect(mockPrisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "pmt_fail_1" },
        data: expect.objectContaining({
          providerPaymentId: "pay_rzp_fail_1",
          status: PaymentStatus.FAILED,
        }),
      })
    );

    expect(mockPrisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord_fail_1" },
        data: { paymentStatus: PaymentStatus.FAILED },
      })
    );
  });

  it("rejects verify when razorpayOrderId does not belong to the order (cross-order substitution)", async () => {
    const rzpOrderId = "order_other_orders_rzp";
    const rzpPaymentId = "pay_valid_for_other_order";
    const sig = signPayment(rzpOrderId, rzpPaymentId);

    mockPrisma.order.findUnique.mockResolvedValue({
      id: "ord_target_1",
      orderNumber: "AG-TARGET-1",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      grandTotal: "1999.00",
    });
    mockPrisma.payment.findFirst.mockResolvedValue(null);

    const req = new Request("http://localhost/api/payments/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: "ord_target_1",
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: sig,
      }),
    });

    const res = await verifyPost(req);
    expect([400, 403]).toContain(res.status);
    expect(mockRazorpayPaymentsFetch).not.toHaveBeenCalled();
    expect(mockPrisma.order.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).not.toHaveBeenCalled();
  });

  it("rejects verify when Razorpay payment amount does not match order grandTotal", async () => {
    const rzpOrderId = "order_amt_mismatch";
    const rzpPaymentId = "pay_amt_mismatch";
    const sig = signPayment(rzpOrderId, rzpPaymentId);

    mockPrisma.order.findUnique.mockResolvedValue({
      id: "ord_amt_1",
      orderNumber: "AG-AMT-1",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      grandTotal: "2500.00",
    });
    mockPrisma.payment.findFirst.mockResolvedValue({
      id: "pmt_amt_1",
      orderId: "ord_amt_1",
      providerOrderId: rzpOrderId,
      status: PaymentStatus.PENDING,
    });
    mockRazorpayPaymentsFetch.mockResolvedValue({
      id: rzpPaymentId,
      order_id: rzpOrderId,
      amount: 10000, // 100 INR instead of 2500 INR
      currency: "INR",
      status: "captured",
    });

    const req = new Request("http://localhost/api/payments/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: "ord_amt_1",
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: sig,
      }),
    });

    const res = await verifyPost(req);
    expect(res.status).toBe(400);
    expect(mockPrisma.order.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).not.toHaveBeenCalled();
  });

  it("rejects payment.captured webhook when amount does not match order grandTotal and does not record webhook event", async () => {
    const rawBody = JSON.stringify({
      id: "evt_amt_mismatch_1",
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_rzp_bad_amt",
            order_id: "order_rzp_bad_amt",
            amount: 50000,
            currency: "INR",
            status: "captured",
            notes: {
              orderId: "ord_bad_amt",
            },
          },
        },
      },
    });

    mockPrisma.paymentWebhookEvent.findUnique.mockResolvedValue(null);
    mockPrisma.payment.findFirst.mockResolvedValue({
      id: "pmt_bad_amt",
      orderId: "ord_bad_amt",
      providerOrderId: "order_rzp_bad_amt",
      status: PaymentStatus.PENDING,
    });
    mockPrisma.order.findUnique.mockResolvedValue({
      id: "ord_bad_amt",
      orderNumber: "AG-BAD-AMT",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      grandTotal: "1999.00",
    });

    const req = new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": signWebhookBody(rawBody),
      },
      body: rawBody,
    });

    const res = await webhookPost(req);
    expect(res.status).toBe(400);
    expect(mockPrisma.paymentWebhookEvent.create).not.toHaveBeenCalled();
    expect(mockPrisma.order.update).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).not.toHaveBeenCalled();
  });

  it("still atomically deducts quantityOnHand when payment.captured arrives after reservation EXPIRED", async () => {
    const rawBody = JSON.stringify({
      id: "evt_cap_exp_1",
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_rzp_exp_1",
            order_id: "order_rzp_exp_1",
            amount: 150000,
            currency: "INR",
            status: "captured",
            notes: {
              orderId: "ord_exp_1",
            },
          },
        },
      },
    });

    mockPrisma.paymentWebhookEvent.findUnique.mockResolvedValue(null);
    mockPrisma.payment.findFirst.mockResolvedValue({
      id: "pmt_exp_1",
      orderId: "ord_exp_1",
      providerOrderId: "order_rzp_exp_1",
      status: PaymentStatus.PENDING,
    });
    mockPrisma.order.findUnique.mockResolvedValue({
      id: "ord_exp_1",
      orderNumber: "AG-EXP-1",
      orderStatus: OrderStatus.PENDING_PAYMENT,
      paymentStatus: PaymentStatus.PENDING,
      grandTotal: "1500.00",
      guestEmail: "buyer@example.com",
      customer: null,
    });
    mockPrisma.inventoryReservation.findMany.mockResolvedValue([
      {
        id: "res_exp_1",
        variantId: "var_exp_1",
        orderId: "ord_exp_1",
        quantity: 2,
        status: ReservationStatus.EXPIRED,
      },
    ]);
    mockPrisma.inventoryReservation.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.inventory.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.order.update.mockResolvedValue({
      id: "ord_exp_1",
      orderStatus: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.PAID,
    });

    const req = new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": signWebhookBody(rawBody),
      },
      body: rawBody,
    });

    const res = await webhookPost(req);
    expect(res.status).toBe(200);
    expect(mockPrisma.inventoryReservation.updateMany).toHaveBeenCalledWith({
      where: { id: "res_exp_1", status: ReservationStatus.EXPIRED },
      data: { status: ReservationStatus.COMMITTED },
    });
    expect(mockPrisma.inventory.updateMany).toHaveBeenCalledWith({
      where: { variantId: "var_exp_1", quantityOnHand: { gte: 2 } },
      data: { quantityOnHand: { decrement: 2 } },
    });
    expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          variantId: "var_exp_1",
          type: StockMovementType.SALE,
          quantityDelta: -2,
        }),
      })
    );
  });
});
