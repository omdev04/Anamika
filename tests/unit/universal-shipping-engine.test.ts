import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrderStatus, PaymentMethod, PaymentStatus, ShipmentStatus } from "@prisma/client";
import { encryptSecret } from "@/lib/crypto";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    shippingProviderConfig: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    pickupAddress: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    shipment: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    shipmentEvent: {
      create: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/modules/notifications/email", () => ({
  sendOrderEmail: vi.fn(async () => ({ success: true, logId: "log-1" })),
}));

import {
  bookOrderShipment,
  compareShippingRates,
  processUniversalShippingWebhook,
  ShippingEngineError,
} from "@/modules/shipping/engine";
import {
  CustomRestShippingAdapter,
  parseOpenApiSpecToMapping,
} from "@/modules/shipping/adapters/custom";
import { UnsupportedCapabilityError } from "@/modules/shipping/provider";

describe("Universal Multi-Provider Shipping Engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CREDENTIALS_ENCRYPTION_KEY", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => unknown) =>
      cb(mockPrisma)
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("compares rates across multiple providers and isolates partial provider failures", async () => {
    const nimbusCreds = encryptSecret(JSON.stringify({ email: "n@test.in", password: "pass" }));
    const shiprocketCreds = encryptSecret(JSON.stringify({ email: "s@test.in", password: "pass" }));

    mockPrisma.shippingProviderConfig.findMany.mockResolvedValue([
      {
        id: "prov-nimbus",
        name: "NimbusPost Prod",
        providerType: "NIMBUSPOST",
        environment: "PRODUCTION",
        baseUrl: "https://api.nimbuspost.com/v1",
        authType: "TOKEN_LOGIN",
        encryptedCredentials: nimbusCreds,
        customMappingJson: null,
        webhookSecret: null,
        isEnabled: true,
        isDefault: true,
      },
      {
        id: "prov-shiprocket",
        name: "Shiprocket Prod",
        providerType: "SHIPROCKET",
        environment: "PRODUCTION",
        baseUrl: "https://apiv2.shiprocket.in/v1/external",
        authType: "TOKEN_LOGIN",
        encryptedCredentials: shiprocketCreds,
        customMappingJson: null,
        webhookSecret: null,
        isEnabled: true,
        isDefault: false,
      },
    ]);

    const fetchMock = vi.fn(async (url: string) => {
      // NimbusPost fails auth
      if (url.includes("nimbuspost.com")) {
        return new Response(JSON.stringify({ status: false, message: "Nimbus timeout" }), {
          status: 401,
        });
      }
      // Shiprocket succeeds
      if (url.includes("shiprocket.in/v1/external/auth/login")) {
        return new Response(JSON.stringify({ token: "sr-token" }), { status: 200 });
      }
      if (url.includes("shiprocket.in/v1/external/courier/serviceability")) {
        return new Response(
          JSON.stringify({
            data: {
              available_courier_companies: [
                { courier_company_id: 21, courier_name: "Delhivery Surface", rate: 64, estimated_delivery_days: "4" },
                { courier_company_id: 22, courier_name: "Bluedart Air", rate: 110, estimated_delivery_days: "2" },
              ],
            },
          }),
          { status: 200 }
        );
      }
      return new Response("{}", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const res = await compareShippingRates({
      originPincode: "425405",
      destinationPincode: "400001",
      weightGrams: 500,
    });

    expect(res.quotes).toHaveLength(2);
    expect(res.recommendedQuote?.courierName).toBe("Delhivery Surface");
    expect(res.recommendedQuote?.freightCharge).toBe(64);
    expect(res.providerErrors).toHaveLength(1);
    expect(res.providerErrors[0]?.providerName).toBe("NimbusPost Prod");
  });

  it("enforces prepaid Razorpay PAID verification and prevents duplicate active shipments", async () => {
    mockPrisma.order.findUnique.mockResolvedValueOnce({
      id: "ord-1",
      orderNumber: "AG-TEST-1",
      paymentMethod: PaymentMethod.COD,
      paymentStatus: PaymentStatus.PENDING,
      shipments: [],
      items: [],
    });

    await expect(bookOrderShipment({ orderId: "ord-1" })).rejects.toThrow(ShippingEngineError);

    mockPrisma.order.findUnique.mockResolvedValueOnce({
      id: "ord-2",
      orderNumber: "AG-TEST-2",
      paymentMethod: PaymentMethod.RAZORPAY,
      paymentStatus: PaymentStatus.PAID,
      shipments: [{ id: "ship-existing", awb: "AWB123", status: ShipmentStatus.BOOKED }],
      items: [],
    });

    await expect(bookOrderShipment({ orderId: "ord-2" })).rejects.toThrow(
      /active shipment.*already exists/i
    );
  });

  it("parses OpenAPI 3.x JSON into custom adapter endpoints and rejects unsupported capabilities", async () => {
    const spec = JSON.stringify({
      openapi: "3.0.0",
      servers: [{ url: "https://api.customcarrier.in/v1" }],
      paths: {
        "/rates/check": { post: {} },
        "/shipments/create": { post: {} },
        "/tracking/{awb}": { get: {} },
      },
    });

    const parsed = parseOpenApiSpecToMapping(spec);
    expect(parsed.baseUrl).toBe("https://api.customcarrier.in/v1");
    expect(parsed.mapping.endpoints?.rateCheck?.path).toBe("/rates/check");
    expect(parsed.mapping.endpoints?.track?.method).toBe("GET");

    const adapter = new CustomRestShippingAdapter({
      providerType: "CUSTOM",
      name: "Custom Carrier",
      baseUrl: parsed.baseUrl!,
      authType: "BEARER",
      credentials: { token: "tok" },
      mapping: parsed.mapping,
    });

    expect(adapter.capabilities.rateCheck).toBe(true);
    expect(adapter.capabilities.rto).toBe(false);
    await expect(adapter.initiateRto({ awb: "AWB1" })).rejects.toThrow(UnsupportedCapabilityError);
  });

  it("prevents duplicate webhook events using eventHash", async () => {
    mockPrisma.shipment.findFirst.mockResolvedValue({
      id: "ship-1",
      orderId: "ord-1",
      status: ShipmentStatus.IN_TRANSIT,
      order: { customer: { email: "doc@hospital.in" } },
    });
    mockPrisma.shipmentEvent.findUnique.mockResolvedValueOnce({ id: "existing-ev" });

    const dup = await processUniversalShippingWebhook({
      providerConfigId: "prov-1",
      awb: "AWB999",
      rawStatus: "IN_TRANSIT",
      location: "Pune",
      occurredAt: new Date("2026-12-15T10:00:00Z"),
    });

    expect(dup.matched).toBe(true);
    expect(dup.duplicate).toBe(true);
    expect(mockPrisma.shipmentEvent.create).not.toHaveBeenCalled();

    mockPrisma.shipmentEvent.findUnique.mockResolvedValueOnce(null);
    const fresh = await processUniversalShippingWebhook({
      providerConfigId: "prov-1",
      awb: "AWB999",
      rawStatus: "DELIVERED",
      location: "Mumbai",
      occurredAt: new Date("2026-12-15T12:00:00Z"),
    });

    expect(fresh.duplicate).toBe(false);
    expect(fresh.status).toBe(ShipmentStatus.DELIVERED);
    expect(mockPrisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord-1" },
        data: expect.objectContaining({ orderStatus: OrderStatus.DELIVERED }),
      })
    );
  });
});
