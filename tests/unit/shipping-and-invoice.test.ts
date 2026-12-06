import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NotificationStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReservationStatus,
  ShipmentStatus,
  StockMovementType,
} from "@prisma/client";

const TEST_ENCRYPTION_KEY =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

const {
  mockPrisma,
  mockPutObject,
  mockDeleteObject,
  mockReadFile,
  mockSendMail,
  mockCreateTransport,
} = vi.hoisted(() => {
  const tx = {
    order: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    invoice: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    storeSetting: {
      findUnique: vi.fn(),
    },
    inventoryReservation: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    inventory: {
      update: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    integrationCredential: {
      findUnique: vi.fn(),
    },
    notificationLog: {
      create: vi.fn(),
      update: vi.fn(),
    },
    shipment: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    shipmentEvent: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  };

  const sendMail = vi.fn();
  const createTransport = vi.fn(() => ({
    sendMail,
  }));

  return {
    mockPrisma: {
      ...tx,
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    },
    mockPutObject: vi.fn(),
    mockDeleteObject: vi.fn(),
    mockReadFile: vi.fn(),
    mockSendMail: sendMail,
    mockCreateTransport: createTransport,
  };
});

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/storage", () => ({
  storageAdapter: {
    putObject: mockPutObject,
    deleteObject: mockDeleteObject,
  },
}));

vi.mock("node:fs/promises", () => ({
  default: {
    readFile: mockReadFile,
  },
  readFile: mockReadFile,
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: mockCreateTransport,
  },
  createTransport: mockCreateTransport,
}));

import { encryptSecret } from "@/lib/crypto";
import { getOrGenerateInvoicePdf } from "@/modules/invoices/pdf";
import { POST as expireReservationsPost } from "@/app/api/cron/expire-reservations/route";
import { POST as nimbuspostWebhookPost } from "@/app/api/webhooks/nimbuspost/route";
import { NimbusPostProvider } from "@/modules/shipping/nimbuspost";
import type { ShippingProvider } from "@/modules/shipping/provider";
import { applyShipmentTrackingUpdate } from "@/modules/shipping/tracking-sync";
import { sendOrderEmail, sendPasswordResetEmail } from "@/modules/notifications/email";

describe("Task 10: Shipping, Cron, GST PDF Invoices & Email Notifications", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    process.env.APP_ENCRYPTION_KEY = TEST_ENCRYPTION_KEY;
    process.env.CRON_SECRET = "test-cron-secret-123";
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "mailer@anamikagarments.in";
    process.env.SMTP_PASS = "smtp-pass";
    process.env.SMTP_FROM = "Anamika Garments <orders@anamikagarments.in>";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  describe("getOrGenerateInvoicePdf", () => {
    it("generates a valid PDF from order_items snapshots, persists sequential Invoice, and returns cached PDF on second call", async () => {
      const orderRecord = {
        id: "ord_123",
        orderNumber: "ORD-2026-0001",
        orderStatus: OrderStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: PaymentMethod.RAZORPAY,
        currency: "INR",
        subtotal: "1000.00",
        discountTotal: "0.00",
        shippingTotal: "79.00",
        taxTotal: "50.00",
        cgstTotal: "25.00",
        sgstTotal: "25.00",
        igstTotal: "0.00",
        grandTotal: "1129.00",
        guestEmail: "dr.mehta@example.com",
        guestPhone: "9876543210",
        shippingAddressJson: JSON.stringify({
          fullName: "Dr. A. Mehta",
          phone: "9876543210",
          addressLine1: "42 Medical Enclave",
          city: "Jaipur",
          state: "Rajasthan",
          stateCode: "08",
          pincode: "302001",
        }),
        billingAddressJson: null,
        createdAt: new Date("2026-05-10T10:00:00Z"),
        customer: {
          name: "Dr. A. Mehta",
          email: "dr.mehta@example.com",
          gstin: "08ABCDE1234F1Z5",
        },
        items: [
          {
            id: "oi_1",
            sku: "LAB-COAT-M",
            productName: "Doctor Lab Coat",
            variantTitle: "White / M",
            quantity: 1,
            unitPrice: "1000.00",
            taxRate: "5.00",
            taxAmount: "50.00",
            lineTotal: "1050.00",
            isCustomised: true,
            customisation: {
              line1Text: "Dr. A. Mehta",
              line2Text: "Cardiology",
              categoryKey: "DOCTOR",
              backgroundHex: "#FFFFFF",
              textHex: "#0F172A",
              attachmentType: "MAGNETIC",
              materialType: "GLASS",
              surchargeAmount: "150.00",
            },
          },
        ],
        invoice: null,
      };

      mockPrisma.order.findUnique.mockResolvedValueOnce(orderRecord);
      mockPrisma.storeSetting.findUnique.mockResolvedValueOnce({
        key: "gst_config",
        valueJson: JSON.stringify({
          enabled: true,
          gstin: "08AABCA1234B1Z9",
          legalName: "Anamika Garments Pvt Ltd",
          address: "MI Road, Jaipur",
          state: "Rajasthan",
          stateCode: "08",
        }),
      });
      mockPrisma.invoice.findFirst.mockResolvedValueOnce(null);

      let storedPdfBuffer: Buffer | null = null;
      mockPutObject.mockImplementation(async (key: string, buf: Buffer) => {
        if (key.endsWith(".pdf")) {
          storedPdfBuffer = buf;
        }
        return { key, url: `/uploads/${key}` };
      });
      mockPrisma.invoice.create.mockImplementation(async ({ data }) => ({
        id: "inv_1",
        issuedAt: new Date("2026-05-10T10:01:00Z"),
        ...data,
      }));
      mockPrisma.invoice.update.mockResolvedValue({ id: "inv_1" });

      const first = await getOrGenerateInvoicePdf("ord_123");

      expect(first.invoiceNumber).toMatch(/^INV-\d{4}-00001$/);
      expect(first.pdfBuffer.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(first.pdfUrl).toBe(`/uploads/invoices/${first.invoiceNumber}.pdf`);
      expect(mockPrisma.invoice.create).toHaveBeenCalledTimes(1);
      expect(mockPutObject).toHaveBeenCalledWith(
        `invoices/${first.invoiceNumber}.pdf`,
        expect.any(Buffer),
        "application/pdf"
      );

      // Second call: invoice already exists, returns cached PDF without regenerating
      mockPrisma.order.findUnique.mockResolvedValueOnce({
        ...orderRecord,
        invoice: {
          id: "inv_1",
          orderId: "ord_123",
          invoiceNumber: first.invoiceNumber,
          pdfUrl: first.pdfUrl,
          subtotal: "1000.00",
          taxTotal: "50.00",
          grandTotal: "1129.00",
          issuedAt: new Date("2026-05-10T10:01:00Z"),
        },
      });
      mockReadFile.mockResolvedValueOnce(storedPdfBuffer);

      const second = await getOrGenerateInvoicePdf("ord_123");
      expect(second.invoiceNumber).toBe(first.invoiceNumber);
      expect(second.pdfUrl).toBe(first.pdfUrl);
      expect(second.pdfBuffer.equals(first.pdfBuffer)).toBe(true);
      expect(mockPrisma.invoice.create).toHaveBeenCalledTimes(1);
      expect(mockPutObject).toHaveBeenCalledTimes(2); // only PDF + snapshot JSON from first call
    });
  });

  describe("/api/cron/expire-reservations", () => {
    it("rejects missing or invalid CRON_SECRET with 401", async () => {
      const reqMissing = new Request("http://localhost/api/cron/expire-reservations", {
        method: "POST",
      });
      const resMissing = await expireReservationsPost(reqMissing);
      expect(resMissing.status).toBe(401);

      const reqWrong = new Request("http://localhost/api/cron/expire-reservations", {
        method: "POST",
        headers: { Authorization: "Bearer wrong-secret" },
      });
      const resWrong = await expireReservationsPost(reqWrong);
      expect(resWrong.status).toBe(401);
    });

    it("releases expired InventoryReservation rows back to Inventory", async () => {
      mockPrisma.inventoryReservation.findMany.mockResolvedValueOnce([
        {
          id: "res_1",
          variantId: "var_1",
          orderId: "ord_1",
          quantity: 3,
          status: ReservationStatus.ACTIVE,
          expiresAt: new Date(Date.now() - 60_000),
        },
        {
          id: "res_2",
          variantId: "var_2",
          orderId: "ord_2",
          quantity: 2,
          status: ReservationStatus.ACTIVE,
          expiresAt: new Date(Date.now() - 120_000),
        },
      ]);
      mockPrisma.inventoryReservation.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });
      mockPrisma.inventory.update.mockResolvedValue({});
      mockPrisma.stockMovement.create.mockResolvedValue({});

      const req = new Request("http://localhost/api/cron/expire-reservations", {
        method: "POST",
        headers: { Authorization: "Bearer test-cron-secret-123" },
      });
      const res = await expireReservationsPost(req);
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.releasedCount).toBe(2);
      expect(mockPrisma.inventory.update).toHaveBeenCalledWith({
        where: { variantId: "var_1" },
        data: { reservedQuantity: { decrement: 3 } },
      });
      expect(mockPrisma.inventory.update).toHaveBeenCalledWith({
        where: { variantId: "var_2" },
        data: { reservedQuantity: { decrement: 2 } },
      });
      expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            variantId: "var_1",
            type: StockMovementType.RELEASE,
            quantityDelta: 3,
          }),
        })
      );
    });
  });

  describe("NimbusPostProvider", () => {
    it("maps serviceability & booking responses behind ShippingProvider using encrypted credentials", async () => {
      mockPrisma.integrationCredential.findUnique.mockResolvedValue({
        provider: "NIMBUSPOST",
        isActive: true,
        encryptedPayload: encryptSecret(
          JSON.stringify({
            email: "ops@anamikagarments.in",
            password: "nimbus-secret-password",
            webhookSecret: "nimbus-webhook-secret",
          })
        ),
      });

      const fetchMock = vi
        .fn()
        // 1. Login
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ status: true, data: "jwt-token-abc" }), {
            status: 200,
          })
        )
        // 2. Serviceability
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              status: true,
              data: [
                {
                  id: 14,
                  name: "Delhivery Air",
                  freight_charges: 85,
                  cod_charges: 30,
                  edd: "3 days",
                },
              ],
            }),
            { status: 200 }
          )
        )
        // 3. Book shipment
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              status: true,
              data: {
                shipment_id: 98765,
                awb_number: "AWB123456789",
                courier_name: "Delhivery Air",
                label: "https://cdn.nimbuspost.com/labels/AWB123456789.pdf",
                tracking_url: "https://track.nimbuspost.com/AWB123456789",
              },
            }),
            { status: 200 }
          )
        );

      vi.stubGlobal("fetch", fetchMock);

      const provider: ShippingProvider = new NimbusPostProvider();
      const quotes = await provider.checkServiceability({
        originPincode: "302001",
        destinationPincode: "110001",
        weightGrams: 500,
        cod: false,
        orderAmount: 1499,
      });

      expect(quotes).toHaveLength(1);
      expect(quotes[0]).toMatchObject({
        courierId: "14",
        courierName: "Delhivery Air",
        freightCharge: 85,
        codCharge: 30,
        serviceable: true,
      });

      const booked = await provider.bookShipment({
        orderNumber: "ORD-2026-0001",
        orderAmount: 1499,
        paymentType: "PREPAID",
        weightGrams: 500,
        courierId: "14",
        pickup: {
          warehouseName: "Jaipur Hub",
          name: "Anamika Dispatch",
          phone: "9876500000",
          address: "MI Road",
          city: "Jaipur",
          state: "Rajasthan",
          pincode: "302001",
        },
        consignee: {
          name: "Dr. A. Mehta",
          phone: "9876543210",
          address: "42 Medical Enclave",
          city: "New Delhi",
          state: "Delhi",
          pincode: "110001",
        },
        items: [{ name: "Doctor Lab Coat", sku: "LAB-COAT-M", qty: 1, price: 1499 }],
      });

      expect(booked).toMatchObject({
        providerShipmentId: "98765",
        awb: "AWB123456789",
        courierName: "Delhivery Air",
        labelUrl: "https://cdn.nimbuspost.com/labels/AWB123456789.pdf",
        trackingUrl: "https://track.nimbuspost.com/AWB123456789",
      });
    });
  });

  describe("Notification emails", () => {
    it("records NotificationLog SENT on success and FAILED after retries", async () => {
      mockPrisma.notificationLog.create
        .mockResolvedValueOnce({ id: "nlog_1" })
        .mockResolvedValueOnce({ id: "nlog_2" });
      mockPrisma.notificationLog.update.mockResolvedValue({});

      mockSendMail.mockResolvedValueOnce({ messageId: "msg_1" });

      const sentResult = await sendOrderEmail("ORDER_CONFIRMED", {
        to: "buyer@example.com",
        orderNumber: "ORD-2026-0001",
        grandTotal: 1129,
      });

      expect(sentResult.success).toBe(true);
      expect(mockPrisma.notificationLog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "nlog_1" },
          data: expect.objectContaining({
            status: NotificationStatus.SENT,
          }),
        })
      );

      // Simulate persistent SMTP failure across retries
      mockSendMail.mockRejectedValue(new Error("SMTP connection refused"));

      const failedResult = await sendPasswordResetEmail(
        "buyer@example.com",
        "https://anamikagarments.in/reset-password?token=abc"
      );

      expect(failedResult.success).toBe(false);
      expect(mockSendMail.mock.calls.length).toBeGreaterThanOrEqual(3); // 1 initial + 2 retries
      expect(mockPrisma.notificationLog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "nlog_2" },
          data: expect.objectContaining({
            status: NotificationStatus.FAILED,
            error: expect.stringContaining("SMTP connection refused"),
          }),
        })
      );
    });

    it("routes ADMIN_NEW_ORDER and BULK_ENQUIRY to admin (never payload.email) and fails customer emails missing a recipient", async () => {
      process.env.ADMIN_NOTIFICATION_EMAIL = "admin@anamikagarments.in";
      mockPrisma.notificationLog.create
        .mockResolvedValueOnce({ id: "nlog_admin" })
        .mockResolvedValueOnce({ id: "nlog_bulk" })
        .mockResolvedValueOnce({ id: "nlog_missing" });
      mockPrisma.notificationLog.update.mockResolvedValue({});
      mockSendMail.mockResolvedValue({ messageId: "msg_ok" });

      await sendOrderEmail("ADMIN_NEW_ORDER", {
        email: "customer@example.com",
        orderNumber: "ORD-2026-0099",
        grandTotal: 1999,
      });

      expect(mockSendMail).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          to: "admin@anamikagarments.in",
        })
      );

      await sendOrderEmail("BULK_ENQUIRY", {
        email: "enquirer@hospital.org",
        organisationName: "City Hospital",
      });

      expect(mockSendMail).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          to: "admin@anamikagarments.in",
        })
      );

      const missingRes = await sendOrderEmail("ORDER_CONFIRMED", {
        orderNumber: "ORD-2026-0100",
      });

      expect(missingRes.success).toBe(false);
      expect(mockSendMail).toHaveBeenCalledTimes(2);
      expect(mockPrisma.notificationLog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "nlog_missing" },
          data: expect.objectContaining({
            status: NotificationStatus.FAILED,
            error: "Missing recipient email address",
          }),
        })
      );
    });
  });

  describe("NimbusPost webhook & tracking sync", () => {
    it("fails closed when webhook secret is missing (500) and rejects invalid signature (401)", async () => {
      mockPrisma.integrationCredential.findUnique.mockResolvedValue(null);
      delete process.env.NIMBUSPOST_WEBHOOK_SECRET;

      const reqNoSecret = new Request("http://localhost/api/webhooks/nimbuspost", {
        method: "POST",
        body: JSON.stringify({ awb: "AWB123", status: "DELIVERED" }),
      });
      const resNoSecret = await nimbuspostWebhookPost(reqNoSecret);
      expect(resNoSecret.status).toBe(500);

      process.env.NIMBUSPOST_WEBHOOK_SECRET = "wh_secret_123";
      const reqBadSig = new Request("http://localhost/api/webhooks/nimbuspost", {
        method: "POST",
        headers: { "x-nimbuspost-signature": "invalid-sig" },
        body: JSON.stringify({ awb: "AWB123", status: "DELIVERED" }),
      });
      const resBadSig = await nimbuspostWebhookPost(reqBadSig);
      expect(resBadSig.status).toBe(401);
    });

    it("prevents regression from DELIVERED and steps READY_TO_SHIP -> SHIPPED -> DELIVERED with email", async () => {
      // Case 1: already DELIVERED should not regress to IN_TRANSIT
      mockPrisma.shipment.findFirst.mockResolvedValueOnce({
        id: "ship_done",
        awb: "AWB_DONE",
        courierName: "Delhivery",
        trackingUrl: "https://track.example.com/AWB_DONE",
        status: ShipmentStatus.DELIVERED,
        shippedAt: new Date("2026-05-01T10:00:00Z"),
        deliveredAt: new Date("2026-05-03T10:00:00Z"),
        order: {
          id: "ord_done",
          orderNumber: "ORD-DONE",
          orderStatus: OrderStatus.DELIVERED,
          guestEmail: "buyer@example.com",
          customer: null,
        },
      });
      mockPrisma.shipmentEvent.findFirst.mockResolvedValueOnce({ id: "evt_existing" });

      const noRegress = await applyShipmentTrackingUpdate({
        shipmentId: "ship_done",
        nextStatus: ShipmentStatus.IN_TRANSIT,
        events: [
          {
            status: "IN_TRANSIT",
            normalizedStatus: ShipmentStatus.IN_TRANSIT,
            occurredAt: new Date("2026-05-02T10:00:00Z"),
          },
        ],
      });

      expect(noRegress.updated).toBe(false);
      expect(noRegress.transitionedOrderTo).toBeNull();
      expect(mockPrisma.shipment.update).not.toHaveBeenCalled();
      expect(mockPrisma.order.update).not.toHaveBeenCalled();

      // Case 2: direct jump from BOOKED / READY_TO_SHIP to DELIVERED
      mockPrisma.shipment.findFirst.mockResolvedValueOnce({
        id: "ship_jump",
        awb: "AWB_JUMP",
        courierName: "Delhivery",
        trackingUrl: "https://track.example.com/AWB_JUMP",
        status: ShipmentStatus.BOOKED,
        shippedAt: null,
        deliveredAt: null,
        order: {
          id: "ord_jump",
          orderNumber: "ORD-JUMP",
          orderStatus: OrderStatus.READY_TO_SHIP,
          guestEmail: "buyer@example.com",
          customer: null,
        },
      });
      mockPrisma.shipment.update.mockResolvedValue({});
      mockPrisma.shipmentEvent.findFirst.mockResolvedValueOnce(null);
      mockPrisma.shipmentEvent.create.mockResolvedValue({});
      mockPrisma.order.update.mockResolvedValue({});
      mockPrisma.orderStatusHistory.create.mockResolvedValue({});
      mockPrisma.notificationLog.create.mockResolvedValueOnce({ id: "nlog_deliv" });
      mockPrisma.notificationLog.update.mockResolvedValue({});
      mockSendMail.mockResolvedValueOnce({ messageId: "msg_deliv" });

      const jumped = await applyShipmentTrackingUpdate({
        shipmentId: "ship_jump",
        nextStatus: ShipmentStatus.DELIVERED,
        events: [
          {
            status: "DELIVERED",
            normalizedStatus: ShipmentStatus.DELIVERED,
            occurredAt: new Date("2026-05-05T14:00:00Z"),
          },
        ],
      });

      expect(jumped.updated).toBe(true);
      expect(jumped.transitionedOrderTo).toBe(OrderStatus.DELIVERED);
      expect(mockPrisma.order.update).toHaveBeenNthCalledWith(1, {
        where: { id: "ord_jump" },
        data: { orderStatus: OrderStatus.SHIPPED },
      });
      expect(mockPrisma.order.update).toHaveBeenNthCalledWith(2, {
        where: { id: "ord_jump" },
        data: { orderStatus: OrderStatus.DELIVERED },
      });
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "buyer@example.com",
          subject: expect.stringContaining("ORD-JUMP"),
        })
      );
    });
  });
});
