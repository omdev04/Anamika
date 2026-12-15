import crypto from "node:crypto";
import { ShipmentStatus } from "@prisma/client";
import { decryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import type {
  BookShipmentInput,
  BookShipmentResult,
  CancelShipmentInput,
  CancelShipmentResult,
  ConnectionTestResult,
  FetchLabelInput,
  FetchLabelResult,
  GenerateManifestInput,
  GetTrackingInput,
  ManifestResult,
  NdrActionInput,
  NdrActionResult,
  PickupRequestResult,
  ProviderCapabilities,
  RequestPickupInput,
  ServiceabilityCheckInput,
  ServiceabilityQuote,
  ShippingProviderAdapter,
  TrackingEventDTO,
  TrackingResult,
} from "./provider";

export class NimbusPostConfigError extends Error {
  readonly statusCode = 500;

  constructor(message: string) {
    super(message);
    this.name = "NimbusPostConfigError";
  }
}

export class NimbusPostApiError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "NimbusPostApiError";
    this.statusCode = statusCode;
  }
}

export interface NimbusPostConfig {
  email: string;
  password: string;
  webhookSecret: string;
  baseUrl: string;
}

interface StoredNimbusPostPayload {
  email?: string;
  password?: string;
  webhookSecret?: string;
  baseUrl?: string;
}

const DEFAULT_NIMBUS_BASE_URL = "https://api.nimbuspost.com/v1";

/**
 * Loads decrypted NimbusPost credentials from `integration_credentials`,
 * falling back to environment variables for local development.
 */
export async function getNimbusPostConfig(): Promise<NimbusPostConfig> {
  const credential = await prisma.integrationCredential.findUnique({
    where: { provider: "NIMBUSPOST" },
  });

  if (credential && credential.isActive) {
    const decrypted = decryptSecret(credential.encryptedPayload);
    const parsed = JSON.parse(decrypted) as StoredNimbusPostPayload;
    const email = parsed.email?.trim() || "";
    const password = parsed.password?.trim() || "";
    const webhookSecret =
      parsed.webhookSecret?.trim() ||
      process.env.NIMBUSPOST_WEBHOOK_SECRET?.trim() ||
      "";
    const baseUrl = (
      parsed.baseUrl?.trim() ||
      process.env.NIMBUSPOST_API_BASE_URL?.trim() ||
      DEFAULT_NIMBUS_BASE_URL
    ).replace(/\/+$/, "");

    if (!email || !password) {
      throw new NimbusPostConfigError("NimbusPost credentials are incomplete");
    }

    return { email, password, webhookSecret, baseUrl };
  }

  const envEmail = process.env.NIMBUSPOST_EMAIL?.trim() || "";
  const envPassword = process.env.NIMBUSPOST_PASSWORD?.trim() || "";
  const envWebhookSecret = process.env.NIMBUSPOST_WEBHOOK_SECRET?.trim() || "";
  const envBaseUrl = (
    process.env.NIMBUSPOST_API_BASE_URL?.trim() || DEFAULT_NIMBUS_BASE_URL
  ).replace(/\/+$/, "");

  if (!envEmail || !envPassword) {
    throw new NimbusPostConfigError("NimbusPost credentials are not configured");
  }

  return {
    email: envEmail,
    password: envPassword,
    webhookSecret: envWebhookSecret,
    baseUrl: envBaseUrl,
  };
}

/**
 * Maps raw NimbusPost status strings to our internal `ShipmentStatus` enum.
 */
export function mapNimbusStatusToShipmentStatus(rawStatus: string): ShipmentStatus {
  const normalized = rawStatus.trim().toUpperCase();
  if (!normalized) {
    return ShipmentStatus.PENDING;
  }

  if (
    normalized.includes("RTO") ||
    normalized.includes("RETURN TO ORIGIN") ||
    normalized.includes("UNDELIVERED")
  ) {
    return ShipmentStatus.RTO;
  }
  if (normalized.includes("CANCEL")) {
    return ShipmentStatus.CANCELLED;
  }
  if (normalized === "DELIVERED" || normalized.includes("DLVD")) {
    return ShipmentStatus.DELIVERED;
  }
  if (
    normalized.includes("OUT FOR DELIVERY") ||
    normalized === "OFD" ||
    normalized.includes("OUT_FOR_DELIVERY")
  ) {
    return ShipmentStatus.OUT_FOR_DELIVERY;
  }
  if (
    normalized.includes("IN TRANSIT") ||
    normalized.includes("IN_TRANSIT") ||
    normalized.includes("PICKED") ||
    normalized.includes("SHIPPED") ||
    normalized.includes("DISPATCHED")
  ) {
    return ShipmentStatus.IN_TRANSIT;
  }
  if (normalized.includes("BOOKED") || normalized.includes("MANIFEST")) {
    return ShipmentStatus.BOOKED;
  }

  return ShipmentStatus.IN_TRANSIT;
}

/**
 * Verifies NimbusPost webhook HMAC-SHA256 signature using timing-safe comparison.
 */
export function verifyNimbusPostWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!webhookSecret || !signatureHeader) {
    return false;
  }

  const provided = signatureHeader.trim();
  const expectedHex = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  const expectedBase64 = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("base64");

  for (const expected of [expectedHex, expectedBase64]) {
    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  return false;
}

function parseEstimatedDays(edd: unknown): number | undefined {
  if (typeof edd === "number" && Number.isFinite(edd)) {
    return edd;
  }
  if (typeof edd === "string") {
    const match = edd.match(/\d+/);
    if (match) {
      return Number.parseInt(match[0], 10);
    }
  }
  return undefined;
}

export class NimbusPostProvider implements ShippingProviderAdapter {
  readonly providerType = "NIMBUSPOST";
  readonly name = "NIMBUSPOST";
  readonly capabilities: ProviderCapabilities = {
    testConnection: true,
    rateCheck: true,
    bookShipment: true,
    generateAwb: false,
    fetchLabel: true,
    generateManifest: true,
    requestPickup: true,
    track: true,
    cancel: true,
    ndr: true,
    rto: false,
  };
  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor(private readonly explicitConfig?: NimbusPostConfig) {}

  private async resolveConfig(): Promise<NimbusPostConfig> {
    return this.explicitConfig ?? (await getNimbusPostConfig());
  }

  async testConnection(): Promise<ConnectionTestResult> {
    const start = Date.now();
    const config = await this.resolveConfig();
    await this.authenticate(config, true);
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: "Authenticated with NimbusPost API successfully.",
    };
  }

  private async authenticate(config: NimbusPostConfig, forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    const res = await fetch(`${config.baseUrl}/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: config.email, password: config.password }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      status?: boolean;
      data?: string;
      message?: string;
    };

    if (!res.ok || !json.status || !json.data) {
      throw new NimbusPostApiError(
        json.message || `NimbusPost authentication failed (${res.status})`,
        res.status >= 400 ? res.status : 502
      );
    }

    this.cachedToken = json.data;
    // NimbusPost JWTs are typically valid for 24h; refresh proactively at 12h.
    this.tokenExpiresAt = Date.now() + 12 * 60 * 60 * 1000;
    return this.cachedToken;
  }

  private async request<T>(
    path: string,
    init: { method: "GET" | "POST"; body?: unknown }
  ): Promise<T> {
    const config = await this.resolveConfig();
    let token = await this.authenticate(config);

    const doFetch = async (authToken: string) =>
      fetch(`${config.baseUrl}${path}`, {
        method: init.method,
        signal: AbortSignal.timeout(15000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      });

    let res = await doFetch(token);
    if (res.status === 401) {
      token = await this.authenticate(config, true);
      res = await doFetch(token);
    }

    const json = (await res.json().catch(() => ({}))) as {
      status?: boolean;
      data?: T;
      message?: string;
    };

    if (!res.ok || json.status === false) {
      throw new NimbusPostApiError(
        json.message || `NimbusPost API error on ${path} (${res.status})`,
        res.status >= 400 ? res.status : 502
      );
    }

    return (json.data ?? json) as T;
  }

  async checkServiceability(
    input: ServiceabilityCheckInput
  ): Promise<ServiceabilityQuote[]> {
    const data = await this.request<Array<Record<string, unknown>>>(
      "/courier/serviceability",
      {
        method: "POST",
        body: {
          origin: input.originPincode,
          destination: input.destinationPincode,
          payment_type: "prepaid",
          order_amount: input.orderAmount ?? 0,
          weight: Math.max(1, Math.round(input.weightGrams)),
        },
      }
    );

    if (!Array.isArray(data)) {
      return [];
    }

    return data.map((row) => ({
      courierId: String(row.id ?? row.courier_id ?? ""),
      courierName: String(row.name ?? row.courier_name ?? "Unknown Courier"),
      estimatedDeliveryDays: parseEstimatedDays(row.edd ?? row.estimated_delivery_days),
      freightCharge: Number(row.freight_charges ?? row.total_charges ?? 0),
      codCharge:
        row.cod_charges !== undefined ? Number(row.cod_charges) : undefined,
      serviceable: true,
    }));
  }

  async bookShipment(input: BookShipmentInput): Promise<BookShipmentResult> {
    const data = await this.request<Record<string, unknown>>("/shipments", {
      method: "POST",
      body: {
        order_number: input.orderNumber,
        payment_type: input.paymentType.toLowerCase(),
        order_amount: input.orderAmount,
        package_weight: Math.max(1, Math.round(input.weightGrams)),
        package_length: input.lengthCm ?? 30,
        package_breadth: input.breadthCm ?? 25,
        package_height: input.heightCm ?? 5,
        courier_id: input.courierId ? Number(input.courierId) || input.courierId : undefined,
        pickup: {
          warehouse_name: input.pickup.warehouseName ?? input.pickup.name,
          name: input.pickup.name,
          address: input.pickup.address,
          address_2: input.pickup.address2 ?? "",
          city: input.pickup.city,
          state: input.pickup.state,
          pincode: input.pickup.pincode,
          phone: input.pickup.phone,
        },
        consignee: {
          name: input.consignee.name,
          address: input.consignee.address,
          address_2: input.consignee.address2 ?? "",
          city: input.consignee.city,
          state: input.consignee.state,
          pincode: input.consignee.pincode,
          phone: input.consignee.phone,
        },
        order_items: input.items.map((item) => ({
          name: item.name,
          sku: item.sku,
          qty: item.qty,
          price: item.price,
        })),
      },
    });

    const awb = String(data.awb_number ?? data.awb ?? "");
    const providerShipmentId = String(data.shipment_id ?? data.id ?? "");
    if (!awb) {
      throw new NimbusPostApiError("NimbusPost booking did not return an AWB number");
    }

    return {
      providerShipmentId,
      awb,
      courierName: String(data.courier_name ?? ""),
      labelUrl: data.label ? String(data.label) : undefined,
      trackingUrl: data.tracking_url ? String(data.tracking_url) : undefined,
      raw: data,
    };
  }

  async cancelShipment(input: CancelShipmentInput): Promise<CancelShipmentResult> {
    const data = await this.request<Record<string, unknown>>("/shipments/cancel", {
      method: "POST",
      body: {
        awb: input.awb,
      },
    });

    return {
      cancelled: true,
      message: data?.message ? String(data.message) : "Shipment cancelled",
      raw: data,
    };
  }

  async fetchLabel(input: FetchLabelInput): Promise<FetchLabelResult> {
    const data = await this.request<Record<string, unknown>>("/shipments/label", {
      method: "POST",
      body: {
        awb: input.awb,
      },
    });

    const labelUrl =
      typeof data.label === "string"
        ? data.label
        : typeof data.label_url === "string"
          ? data.label_url
          : undefined;

    return { labelUrl, raw: data };
  }

  async getTracking(input: GetTrackingInput): Promise<TrackingResult> {
    const data = await this.request<Record<string, unknown>>(
      `/shipments/track/${encodeURIComponent(input.awb)}`,
      { method: "GET" }
    );

    const rawStatus = String(data.status ?? data.current_status ?? "PENDING");
    const historyRaw = Array.isArray(data.history)
      ? (data.history as Array<Record<string, unknown>>)
      : [];

    const events: TrackingEventDTO[] = historyRaw.map((entry) => {
      const entryStatus = String(entry.status ?? entry.status_code ?? rawStatus);
      const occurredRaw = entry.event_time ?? entry.date ?? entry.created_at;
      const occurredAt = occurredRaw ? new Date(String(occurredRaw)) : new Date();
      return {
        status: entryStatus,
        normalizedStatus: mapNimbusStatusToShipmentStatus(entryStatus),
        location: entry.location ? String(entry.location) : undefined,
        description: entry.message
          ? String(entry.message)
          : entry.description
            ? String(entry.description)
            : undefined,
        occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
      };
    });

    return {
      awb: input.awb,
      currentStatus: mapNimbusStatusToShipmentStatus(rawStatus),
      rawStatus,
      trackingUrl: data.tracking_url ? String(data.tracking_url) : undefined,
      events,
      raw: data,
    };
  }

  async generateManifest(input: GenerateManifestInput): Promise<ManifestResult> {
    const data = await this.request<Record<string, unknown>>("/shipments/manifest", {
      method: "POST",
      body: { awbs: input.awbs },
    });
    return {
      manifestUrl: data.manifest_url ? String(data.manifest_url) : undefined,
      manifestId: data.manifest_id ? String(data.manifest_id) : undefined,
      message: "Manifest generated via NimbusPost",
      raw: data,
    };
  }

  async requestPickup(input: RequestPickupInput): Promise<PickupRequestResult> {
    const data = await this.request<Record<string, unknown>>("/shipments/pickup", {
      method: "POST",
      body: {
        awbs: input.awbs,
        ...(input.pickupDate ? { pickup_date: input.pickupDate } : {}),
      },
    });
    return {
      scheduled: true,
      pickupRequestId: data.pickup_id ? String(data.pickup_id) : undefined,
      message: "Pickup requested via NimbusPost",
      raw: data,
    };
  }

  async handleNdr(input: NdrActionInput): Promise<NdrActionResult> {
    const data = await this.request<Record<string, unknown>>("/ndr/action", {
      method: "POST",
      body: [
        {
          awb: input.awb,
          action: input.action === "RTO" ? "rto" : input.action === "UPDATE_ADDRESS" ? "change_address" : "re-attempt",
          ...(input.reattemptDate ? { next_attempt_date: input.reattemptDate } : {}),
          ...(input.updatedPhone ? { phone: input.updatedPhone } : {}),
          ...(input.updatedAddress ? { address: input.updatedAddress } : {}),
          ...(input.notes ? { comments: input.notes } : {}),
        },
      ],
    });
    return {
      accepted: true,
      message: `NDR ${input.action} submitted to NimbusPost`,
      raw: data,
    };
  }
}
