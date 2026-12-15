import crypto from "node:crypto";
import { OrderStatus, PaymentMethod, PaymentStatus, ShipmentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendOrderEmail } from "@/modules/notifications/email";
import { createAdapterFromRecord, type StoredProviderRecord } from "./adapters/registry";
import {
  normalizeShippingStatus,
  ShippingProviderConfigError,
  UnsupportedCapabilityError,
  type ServiceabilityQuote,
  type ShippingProviderAdapter,
} from "./provider";

export class ShippingEngineError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ShippingEngineError";
    this.statusCode = statusCode;
  }
}

export function computeTrackingEventHash(params: {
  status: string;
  location?: string | null;
  occurredAt: Date;
}): string {
  const raw = `${params.status.trim().toUpperCase()}|${(params.location ?? "").trim()}|${params.occurredAt.toISOString()}`;
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export interface RateComparisonInput {
  originPincode: string;
  destinationPincode: string;
  weightGrams: number;
  lengthCm?: number;
  breadthCm?: number;
  heightCm?: number;
  orderAmount?: number;
}

export interface RateComparisonResult {
  quotes: ServiceabilityQuote[];
  recommendedQuote: ServiceabilityQuote | null;
  providerErrors: Array<{
    providerConfigId: string;
    providerName: string;
    providerType: string;
    error: string;
  }>;
}

/**
 * Queries all enabled, rate-capable shipping providers in parallel.
 * Partial provider failures are isolated and reported in `providerErrors`.
 * Never creates a shipment during rate calculation.
 */
export async function compareShippingRates(
  input: RateComparisonInput
): Promise<RateComparisonResult> {
  const configs = await prisma.shippingProviderConfig.findMany({
    where: { isEnabled: true },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  if (configs.length === 0) {
    throw new ShippingEngineError(
      "No enabled shipping providers configured. Add a shipping provider in Admin -> Shipping.",
      400
    );
  }

  const results = await Promise.allSettled(
    configs.map(async (cfg) => {
      const adapter = createAdapterFromRecord(cfg as StoredProviderRecord);
      if (!adapter.capabilities.rateCheck) {
        throw new UnsupportedCapabilityError(cfg.name, "rateCheck");
      }
      const quotes = await adapter.checkServiceability(input);
      return {
        cfg,
        quotes: quotes
          .filter((q) => q.serviceable)
          .map((q) => ({
            ...q,
            providerConfigId: cfg.id,
            providerType: cfg.providerType,
            providerName: cfg.name,
          })),
      };
    })
  );

  const allQuotes: ServiceabilityQuote[] = [];
  const providerErrors: RateComparisonResult["providerErrors"] = [];

  results.forEach((res, idx) => {
    const cfg = configs[idx]!;
    if (res.status === "fulfilled") {
      allQuotes.push(...res.value.quotes);
    } else {
      providerErrors.push({
        providerConfigId: cfg.id,
        providerName: cfg.name,
        providerType: cfg.providerType,
        error: res.reason instanceof Error ? res.reason.message : String(res.reason),
      });
    }
  });

  allQuotes.sort((a, b) => {
    if (a.freightCharge !== b.freightCharge) {
      return a.freightCharge - b.freightCharge;
    }
    return (a.estimatedDeliveryDays ?? 99) - (b.estimatedDeliveryDays ?? 99);
  });

  return {
    quotes: allQuotes,
    recommendedQuote: allQuotes[0] ?? null,
    providerErrors,
  };
}

export interface BookOrderShipmentInput {
  orderId: string;
  providerConfigId?: string;
  pickupAddressId?: string;
  courierId?: string;
  courierName?: string;
  freightCharge?: number;
  weightGrams?: number;
  lengthCm?: number;
  breadthCm?: number;
  heightCm?: number;
  actorId?: string;
}

/**
 * Books a prepaid shipment for an order with explicit admin confirmation.
 * Enforces Razorpay PAID verification and prevents duplicate active shipments.
 */
export async function bookOrderShipment(input: BookOrderShipmentInput) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: {
      items: true,
      customer: { select: { email: true, name: true, phone: true } },
      shipments: {
        where: { status: { notIn: [ShipmentStatus.CANCELLED, ShipmentStatus.RTO] } },
        select: { id: true, awb: true, status: true },
      },
    },
  });

  if (!order) {
    throw new ShippingEngineError("Order not found.", 404);
  }
  if (order.paymentMethod !== PaymentMethod.RAZORPAY) {
    throw new ShippingEngineError(
      "Universal shipping engine supports prepaid Razorpay orders only. COD is excluded.",
      400
    );
  }
  if (order.paymentStatus !== PaymentStatus.PAID) {
    throw new ShippingEngineError(
      "Razorpay payment must be verified PAID before creating a shipment.",
      400
    );
  }
  if (order.shipments.length > 0) {
    throw new ShippingEngineError(
      `An active shipment (${order.shipments[0]!.awb || order.shipments[0]!.id}) already exists for this order.`,
      409
    );
  }

  const pickup = input.pickupAddressId
    ? await prisma.pickupAddress.findUnique({ where: { id: input.pickupAddressId } })
    : await prisma.pickupAddress.findFirst({ orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });

  if (!pickup) {
    throw new ShippingEngineError("No pickup warehouse address configured.", 400);
  }

  const providerConfig = input.providerConfigId
    ? await prisma.shippingProviderConfig.findUnique({ where: { id: input.providerConfigId } })
    : await prisma.shippingProviderConfig.findFirst({
        where: { isEnabled: true },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      });

  if (!providerConfig || !providerConfig.isEnabled) {
    throw new ShippingEngineError("Selected shipping provider is missing or disabled.", 400);
  }

  const adapter = createAdapterFromRecord(providerConfig as StoredProviderRecord);
  if (!adapter.capabilities.bookShipment) {
    throw new UnsupportedCapabilityError(providerConfig.name, "bookShipment");
  }

  let shippingAddr: Record<string, string> = {};
  try {
    shippingAddr = JSON.parse(order.shippingAddressJson) as Record<string, string>;
  } catch {
    shippingAddr = {};
  }

  const weightGrams = Math.max(100, input.weightGrams || order.items.length * 350);
  const booked = await adapter.bookShipment({
    orderNumber: order.orderNumber,
    orderAmount: Number(order.grandTotal),
    paymentType: "PREPAID",
    weightGrams,
    lengthCm: input.lengthCm ?? 28,
    breadthCm: input.breadthCm ?? 22,
    heightCm: input.heightCm ?? 6,
    courierId: input.courierId,
    pickup: {
      warehouseName: pickup.label,
      name: pickup.contactName,
      phone: pickup.phone,
      address: pickup.addressLine1,
      address2: pickup.addressLine2 ?? undefined,
      city: pickup.city,
      state: pickup.state,
      pincode: pickup.pincode,
    },
    consignee: {
      name: shippingAddr.name || order.customer?.name || "Customer",
      phone: shippingAddr.phone || order.guestPhone || order.customer?.phone || "9834448250",
      email: order.guestEmail || order.customer?.email || undefined,
      address: shippingAddr.addressLine1 || shippingAddr.address || "",
      address2: shippingAddr.addressLine2 || undefined,
      city: shippingAddr.city || "",
      state: shippingAddr.state || "",
      pincode: shippingAddr.pincode || "",
    },
    items: order.items.map((it) => ({
      name: it.productName,
      sku: it.sku,
      qty: it.quantity,
      price: Number(it.unitPrice),
    })),
  });

  const now = new Date();
  const eventHash = computeTrackingEventHash({
    status: "BOOKED",
    location: pickup.city,
    occurredAt: now,
  });

  const createdShipment = await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.create({
      data: {
        orderId: order.id,
        pickupAddressId: pickup.id,
        providerConfigId: providerConfig.id,
        provider: providerConfig.providerType,
        providerShipmentId: booked.providerShipmentId,
        awb: booked.awb,
        courierName: input.courierName || booked.courierName,
        trackingUrl: booked.trackingUrl ?? null,
        labelUrl: booked.labelUrl ?? null,
        freightCharge:
          typeof input.freightCharge === "number"
            ? input.freightCharge
            : booked.freightCharge ?? null,
        weightGrams,
        status: ShipmentStatus.BOOKED,
        shippedAt: now,
      },
    });

    await tx.shipmentEvent.create({
      data: {
        shipmentId: shipment.id,
        eventHash,
        status: "BOOKED",
        location: pickup.city,
        description: `Booked with ${providerConfig.name} (${shipment.courierName || providerConfig.providerType})`,
        occurredAt: now,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        orderStatus: OrderStatus.SHIPPED,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.orderStatus,
        toStatus: OrderStatus.SHIPPED,
        note: `Shipment booked via ${providerConfig.name} (AWB: ${booked.awb})`,
        changedById: input.actorId ?? null,
      },
    });

    return shipment;
  });

  const recipient = order.customer?.email || order.guestEmail;
  if (recipient) {
    void sendOrderEmail("ORDER_SHIPPED", {
      to: recipient,
      orderNumber: order.orderNumber,
      awb: booked.awb,
      courierName: createdShipment.courierName || providerConfig.name,
      trackingUrl: createdShipment.trackingUrl || "",
    }).catch(() => undefined);
  }

  return createdShipment;
}

export type ShipmentLifecycleAction =
  | "FETCH_LABEL"
  | "GENERATE_MANIFEST"
  | "REQUEST_PICKUP"
  | "SYNC_TRACKING"
  | "CANCEL"
  | "NDR"
  | "RTO";

async function resolveAdapterForShipment(shipmentId: string) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: {
      providerConfig: true,
      order: { include: { customer: { select: { email: true } } } },
    },
  });

  if (!shipment) {
    throw new ShippingEngineError("Shipment not found.", 404);
  }
  if (!shipment.providerConfig) {
    throw new ShippingProviderConfigError(
      `Shipment ${shipment.id} is not linked to an active ShippingProviderConfig.`
    );
  }

  const adapter: ShippingProviderAdapter = createAdapterFromRecord(
    shipment.providerConfig as StoredProviderRecord
  );
  return { shipment, adapter };
}

export async function executeShipmentLifecycleAction(params: {
  shipmentId: string;
  action: ShipmentLifecycleAction;
  ndrAction?: "REATTEMPT" | "UPDATE_ADDRESS" | "RTO";
  notes?: string;
  pickupDate?: string;
}) {
  const { shipment, adapter } = await resolveAdapterForShipment(params.shipmentId);
  const awb = shipment.awb || "";

  switch (params.action) {
    case "FETCH_LABEL": {
      if (!adapter.capabilities.fetchLabel) {
        throw new UnsupportedCapabilityError(adapter.name, "fetchLabel");
      }
      const res = await adapter.fetchLabel({
        awb,
        providerShipmentId: shipment.providerShipmentId ?? undefined,
      });
      if (res.labelUrl) {
        await prisma.shipment.update({
          where: { id: shipment.id },
          data: { labelUrl: res.labelUrl },
        });
      }
      return { labelUrl: res.labelUrl ?? shipment.labelUrl };
    }

    case "GENERATE_MANIFEST": {
      if (!adapter.capabilities.generateManifest || !adapter.generateManifest) {
        throw new UnsupportedCapabilityError(adapter.name, "generateManifest");
      }
      const res = await adapter.generateManifest({
        awbs: awb ? [awb] : [],
        providerShipmentIds: shipment.providerShipmentId ? [shipment.providerShipmentId] : undefined,
      });
      if (res.manifestUrl) {
        await prisma.shipment.update({
          where: { id: shipment.id },
          data: { manifestUrl: res.manifestUrl },
        });
      }
      return res;
    }

    case "REQUEST_PICKUP": {
      if (!adapter.capabilities.requestPickup || !adapter.requestPickup) {
        throw new UnsupportedCapabilityError(adapter.name, "requestPickup");
      }
      const res = await adapter.requestPickup({
        awbs: awb ? [awb] : [],
        providerShipmentIds: shipment.providerShipmentId ? [shipment.providerShipmentId] : undefined,
        pickupDate: params.pickupDate,
      });
      if (res.pickupRequestId) {
        await prisma.shipment.update({
          where: { id: shipment.id },
          data: { pickupRequestId: res.pickupRequestId },
        });
      }
      return res;
    }

    case "SYNC_TRACKING": {
      if (!adapter.capabilities.track) {
        throw new UnsupportedCapabilityError(adapter.name, "track");
      }
      const track = await adapter.getTracking({
        awb,
        providerShipmentId: shipment.providerShipmentId ?? undefined,
      });
      for (const ev of track.events) {
        const eventHash = computeTrackingEventHash({
          status: ev.status,
          location: ev.location,
          occurredAt: ev.occurredAt,
        });
        await prisma.shipmentEvent
          .upsert({
            where: { shipmentId_eventHash: { shipmentId: shipment.id, eventHash } },
            create: {
              shipmentId: shipment.id,
              eventHash,
              status: ev.status,
              location: ev.location ?? null,
              description: ev.description ?? null,
              occurredAt: ev.occurredAt,
            },
            update: {},
          })
          .catch(() => undefined);
      }

      const updated = await prisma.shipment.update({
        where: { id: shipment.id },
        data: {
          status: track.currentStatus,
          ...(track.trackingUrl ? { trackingUrl: track.trackingUrl } : {}),
          ...(track.currentStatus === ShipmentStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
        },
      });
      return { shipment: updated, tracking: track };
    }

    case "CANCEL": {
      if (!adapter.capabilities.cancel) {
        throw new UnsupportedCapabilityError(adapter.name, "cancel");
      }
      const res = await adapter.cancelShipment({
        awb,
        providerShipmentId: shipment.providerShipmentId ?? undefined,
      });
      const updated = await prisma.shipment.update({
        where: { id: shipment.id },
        data: { status: ShipmentStatus.CANCELLED },
      });
      return { cancelled: res.cancelled, shipment: updated, message: res.message };
    }

    case "NDR": {
      if (!adapter.capabilities.ndr || !adapter.handleNdr) {
        throw new UnsupportedCapabilityError(adapter.name, "ndr");
      }
      const res = await adapter.handleNdr({
        awb,
        providerShipmentId: shipment.providerShipmentId ?? undefined,
        action: params.ndrAction ?? "REATTEMPT",
        notes: params.notes,
      });
      await prisma.shipment.update({
        where: { id: shipment.id },
        data: { ndrStatus: params.ndrAction ?? "REATTEMPT" },
      });
      return res;
    }

    case "RTO": {
      if (adapter.capabilities.rto && adapter.initiateRto) {
        const res = await adapter.initiateRto({
          awb,
          providerShipmentId: shipment.providerShipmentId ?? undefined,
          reason: params.notes,
        });
        await prisma.shipment.update({
          where: { id: shipment.id },
          data: { status: ShipmentStatus.RTO, rtoInitiatedAt: new Date() },
        });
        return res;
      }
      if (adapter.capabilities.ndr && adapter.handleNdr) {
        const res = await adapter.handleNdr({
          awb,
          providerShipmentId: shipment.providerShipmentId ?? undefined,
          action: "RTO",
          notes: params.notes,
        });
        await prisma.shipment.update({
          where: { id: shipment.id },
          data: { status: ShipmentStatus.RTO, rtoInitiatedAt: new Date() },
        });
        return res;
      }
      throw new UnsupportedCapabilityError(adapter.name, "rto");
    }
  }
}

/**
 * Processes an incoming provider-agnostic shipping webhook with duplicate event prevention.
 */
export async function processUniversalShippingWebhook(params: {
  providerConfigId: string;
  awb: string;
  rawStatus: string;
  location?: string;
  description?: string;
  occurredAt?: Date;
}) {
  const shipment = await prisma.shipment.findFirst({
    where: {
      awb: params.awb,
      ...(params.providerConfigId ? { providerConfigId: params.providerConfigId } : {}),
    },
    include: { order: { include: { customer: { select: { email: true } } } } },
  });

  if (!shipment) {
    return { matched: false, duplicate: false };
  }

  const occurredAt = params.occurredAt ?? new Date();
  const normalized = normalizeShippingStatus(params.rawStatus);
  const eventHash = computeTrackingEventHash({
    status: params.rawStatus,
    location: params.location,
    occurredAt,
  });

  const existing = await prisma.shipmentEvent.findUnique({
    where: { shipmentId_eventHash: { shipmentId: shipment.id, eventHash } },
  });
  if (existing) {
    return { matched: true, duplicate: true, status: shipment.status };
  }

  await prisma.$transaction(async (tx) => {
    await tx.shipmentEvent.create({
      data: {
        shipmentId: shipment.id,
        eventHash,
        status: params.rawStatus,
        location: params.location ?? null,
        description: params.description ?? null,
        occurredAt,
      },
    });

    await tx.shipment.update({
      where: { id: shipment.id },
      data: {
        status: normalized,
        ...(normalized === ShipmentStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
      },
    });

    if (normalized === ShipmentStatus.DELIVERED) {
      await tx.order.update({
        where: { id: shipment.orderId },
        data: { orderStatus: OrderStatus.DELIVERED },
      });
    }
  });

  return { matched: true, duplicate: false, status: normalized };
}
