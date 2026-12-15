import {
  normalizeShippingStatus,
  ShippingProviderApiError,
  ShippingProviderConfigError,
  UnsupportedCapabilityError,
  type BookShipmentInput,
  type BookShipmentResult,
  type CancelShipmentInput,
  type CancelShipmentResult,
  type ConnectionTestResult,
  type FetchLabelInput,
  type FetchLabelResult,
  type GenerateManifestInput,
  type GetTrackingInput,
  type ManifestResult,
  type NdrActionInput,
  type NdrActionResult,
  type PickupRequestResult,
  type ProviderCapabilities,
  type RequestPickupInput,
  type RtoActionInput,
  type RtoActionResult,
  type ServiceabilityCheckInput,
  type ServiceabilityQuote,
  type ShippingProviderAdapter,
  type TrackingResult,
} from "../provider";

export interface CustomEndpointDef {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
}

export interface CustomProviderMapping {
  endpoints?: {
    testConnection?: CustomEndpointDef;
    rateCheck?: CustomEndpointDef;
    bookShipment?: CustomEndpointDef;
    fetchLabel?: CustomEndpointDef;
    generateManifest?: CustomEndpointDef;
    requestPickup?: CustomEndpointDef;
    track?: CustomEndpointDef;
    cancel?: CustomEndpointDef;
    ndr?: CustomEndpointDef;
    rto?: CustomEndpointDef;
  };
  fields?: {
    rateListPath?: string;
    courierIdPath?: string;
    courierNamePath?: string;
    freightPath?: string;
    eddPath?: string;
    awbPath?: string;
    shipmentIdPath?: string;
    trackingUrlPath?: string;
    labelUrlPath?: string;
    manifestUrlPath?: string;
    pickupIdPath?: string;
    statusPath?: string;
  };
}

export interface CustomAdapterConfig {
  providerType: string;
  name: string;
  baseUrl: string;
  authType: "BEARER" | "API_KEY_HEADER" | "BASIC" | "TOKEN_LOGIN" | "CUSTOM";
  credentials: {
    token?: string;
    apiKey?: string;
    apiKeyHeader?: string;
    username?: string;
    password?: string;
  };
  mapping?: CustomProviderMapping;
}

function getByDotPath(obj: unknown, path?: string): unknown {
  if (!obj || !path) return undefined;
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

/**
 * Parses an OpenAPI 3.x JSON specification into candidate custom endpoint mappings.
 */
export function parseOpenApiSpecToMapping(rawSpecJson: string): {
  baseUrl?: string;
  mapping: CustomProviderMapping;
} {
  const spec = JSON.parse(rawSpecJson) as {
    servers?: Array<{ url?: string }>;
    paths?: Record<string, Record<string, unknown>>;
  };
  const baseUrl = spec.servers?.[0]?.url?.replace(/\/+$/, "");
  const endpoints: NonNullable<CustomProviderMapping["endpoints"]> = {};

  for (const [routePath, methods] of Object.entries(spec.paths ?? {})) {
    const lower = routePath.toLowerCase();
    const httpMethods = Object.keys(methods).map((m) => m.toUpperCase());
    const preferredMethod = (httpMethods.includes("POST") ? "POST" : httpMethods[0] || "GET") as
      | "GET"
      | "POST"
      | "PUT"
      | "DELETE";

    if (lower.includes("rate") || lower.includes("serviceability")) {
      endpoints.rateCheck = { method: preferredMethod, path: routePath };
    } else if (lower.includes("track")) {
      endpoints.track = { method: httpMethods.includes("GET") ? "GET" : preferredMethod, path: routePath };
    } else if (lower.includes("label")) {
      endpoints.fetchLabel = { method: preferredMethod, path: routePath };
    } else if (lower.includes("manifest")) {
      endpoints.generateManifest = { method: preferredMethod, path: routePath };
    } else if (lower.includes("pickup")) {
      endpoints.requestPickup = { method: preferredMethod, path: routePath };
    } else if (lower.includes("cancel")) {
      endpoints.cancel = { method: preferredMethod, path: routePath };
    } else if (lower.includes("ndr")) {
      endpoints.ndr = { method: preferredMethod, path: routePath };
    } else if (lower.includes("rto")) {
      endpoints.rto = { method: preferredMethod, path: routePath };
    } else if (lower.includes("shipment") || lower.includes("order")) {
      endpoints.bookShipment = { method: "POST", path: routePath };
    }
  }

  return { baseUrl, mapping: { endpoints } };
}

/**
 * Universal configurable adapter for Delhivery, DTDC, Blue Dart, Xpressbees,
 * or any Custom / OpenAPI-imported REST shipping provider (Prepaid only).
 */
export class CustomRestShippingAdapter implements ShippingProviderAdapter {
  readonly providerType: string;
  readonly name: string;
  readonly capabilities: ProviderCapabilities;

  constructor(private readonly config: CustomAdapterConfig) {
    this.providerType = config.providerType;
    this.name = config.name;
    if (!config.baseUrl?.trim()) {
      throw new ShippingProviderConfigError(`Base URL is required for ${config.name}.`);
    }
    const ep = config.mapping?.endpoints ?? {};
    this.capabilities = {
      testConnection: Boolean(ep.testConnection || ep.rateCheck || config.baseUrl),
      rateCheck: Boolean(ep.rateCheck),
      bookShipment: Boolean(ep.bookShipment),
      generateAwb: false,
      fetchLabel: Boolean(ep.fetchLabel),
      generateManifest: Boolean(ep.generateManifest),
      requestPickup: Boolean(ep.requestPickup),
      track: Boolean(ep.track),
      cancel: Boolean(ep.cancel),
      ndr: Boolean(ep.ndr),
      rto: Boolean(ep.rto),
    };
  }

  private get baseUrl(): string {
    return this.config.baseUrl.trim().replace(/\/+$/, "");
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const creds = this.config.credentials;

    if (this.config.authType === "BEARER" && creds.token) {
      headers.Authorization = `Bearer ${creds.token}`;
    } else if (this.config.authType === "API_KEY_HEADER" && creds.apiKey) {
      headers[creds.apiKeyHeader?.trim() || "x-api-key"] = creds.apiKey;
    } else if (this.config.authType === "BASIC" && creds.username) {
      const encoded = Buffer.from(`${creds.username}:${creds.password ?? ""}`).toString("base64");
      headers.Authorization = `Basic ${encoded}`;
    } else if (creds.token) {
      headers.Authorization = `Token ${creds.token}`;
    }

    return headers;
  }

  private async callEndpoint<T>(
    cap: keyof ProviderCapabilities,
    def: CustomEndpointDef | undefined,
    bodyPayload?: Record<string, unknown>,
    pathVars?: Record<string, string>
  ): Promise<T> {
    if (!def?.path) {
      throw new UnsupportedCapabilityError(this.name, cap);
    }

    let resolvedPath = def.path;
    for (const [k, v] of Object.entries(pathVars ?? {})) {
      resolvedPath = resolvedPath.replace(`{${k}}`, encodeURIComponent(v));
    }

    const method = def.method || "POST";
    const url = `${this.baseUrl}${resolvedPath.startsWith("/") ? "" : "/"}${resolvedPath}`;

    const res = await fetch(url, {
      method,
      signal: AbortSignal.timeout(15000),
      headers: this.buildHeaders(),
      ...(method !== "GET" && bodyPayload ? { body: JSON.stringify(bodyPayload) } : {}),
    });

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new ShippingProviderApiError(
        this.name,
        String(json.message ?? json.error ?? `${this.name} API error (${res.status})`),
        res.status
      );
    }
    return json as T;
  }

  async testConnection(): Promise<ConnectionTestResult> {
    const start = Date.now();
    const ep = this.config.mapping?.endpoints?.testConnection;
    if (ep?.path) {
      await this.callEndpoint("testConnection", ep);
    } else {
      const res = await fetch(this.baseUrl, {
        method: "HEAD",
        signal: AbortSignal.timeout(10000),
        headers: this.buildHeaders(),
      }).catch((err) => {
        throw new ShippingProviderApiError(this.name, err instanceof Error ? err.message : "Unreachable");
      });
      if (res.status >= 500) {
        throw new ShippingProviderApiError(this.name, `Endpoint returned ${res.status}`, res.status);
      }
    }
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: `Connected to ${this.name} endpoint successfully.`,
    };
  }

  async checkServiceability(input: ServiceabilityCheckInput): Promise<ServiceabilityQuote[]> {
    const ep = this.config.mapping?.endpoints?.rateCheck;
    if (!ep) throw new UnsupportedCapabilityError(this.name, "rateCheck");

    const fields = this.config.mapping?.fields;
    const json = await this.callEndpoint<unknown>("rateCheck", ep, {
      origin_pincode: input.originPincode,
      destination_pincode: input.destinationPincode,
      weight_grams: input.weightGrams,
      payment_type: "prepaid",
    });

    const rawList = (fields?.rateListPath ? getByDotPath(json, fields.rateListPath) : json) as unknown;
    const items = Array.isArray(rawList) ? (rawList as Array<Record<string, unknown>>) : [];

    return items.map((item, idx) => ({
      providerType: this.providerType,
      providerName: this.name,
      courierId: String(getByDotPath(item, fields?.courierIdPath || "id") ?? `${this.providerType}-${idx + 1}`),
      courierName: String(getByDotPath(item, fields?.courierNamePath || "name") ?? this.name),
      freightCharge: Number(getByDotPath(item, fields?.freightPath || "rate") ?? 0),
      estimatedDeliveryDays: Number(getByDotPath(item, fields?.eddPath || "edd")) || undefined,
      serviceable: true,
    }));
  }

  async bookShipment(input: BookShipmentInput): Promise<BookShipmentResult> {
    if (input.paymentType !== "PREPAID") {
      throw new ShippingProviderConfigError("Only PREPAID orders are supported.");
    }
    const ep = this.config.mapping?.endpoints?.bookShipment;
    const fields = this.config.mapping?.fields;
    const json = await this.callEndpoint<Record<string, unknown>>("bookShipment", ep, {
      order_number: input.orderNumber,
      order_amount: input.orderAmount,
      payment_type: "prepaid",
      weight_grams: input.weightGrams,
      courier_id: input.courierId,
      pickup: input.pickup,
      consignee: input.consignee,
      items: input.items,
    });

    const awb = String(getByDotPath(json, fields?.awbPath || "awb") ?? "");
    if (!awb) {
      throw new ShippingProviderApiError(this.name, `${this.name} response missing AWB`);
    }
    return {
      providerShipmentId: String(getByDotPath(json, fields?.shipmentIdPath || "shipment_id") ?? awb),
      awb,
      courierName: String(getByDotPath(json, fields?.courierNamePath || "courier_name") ?? this.name),
      trackingUrl: getByDotPath(json, fields?.trackingUrlPath || "tracking_url") as string | undefined,
      labelUrl: getByDotPath(json, fields?.labelUrlPath || "label_url") as string | undefined,
      raw: json,
    };
  }

  async fetchLabel(input: FetchLabelInput): Promise<FetchLabelResult> {
    const ep = this.config.mapping?.endpoints?.fetchLabel;
    const fields = this.config.mapping?.fields;
    const json = await this.callEndpoint<Record<string, unknown>>(
      "fetchLabel",
      ep,
      { awb: input.awb, shipment_id: input.providerShipmentId },
      { awb: input.awb }
    );
    return {
      labelUrl: getByDotPath(json, fields?.labelUrlPath || "label_url") as string | undefined,
      raw: json,
    };
  }

  async generateManifest(input: GenerateManifestInput): Promise<ManifestResult> {
    const ep = this.config.mapping?.endpoints?.generateManifest;
    const fields = this.config.mapping?.fields;
    const json = await this.callEndpoint<Record<string, unknown>>("generateManifest", ep, {
      awbs: input.awbs,
    });
    return {
      manifestUrl: getByDotPath(json, fields?.manifestUrlPath || "manifest_url") as string | undefined,
      message: `Manifest generated via ${this.name}`,
      raw: json,
    };
  }

  async requestPickup(input: RequestPickupInput): Promise<PickupRequestResult> {
    const ep = this.config.mapping?.endpoints?.requestPickup;
    const fields = this.config.mapping?.fields;
    const json = await this.callEndpoint<Record<string, unknown>>("requestPickup", ep, {
      awbs: input.awbs,
      pickup_date: input.pickupDate,
    });
    return {
      scheduled: true,
      pickupRequestId: getByDotPath(json, fields?.pickupIdPath || "pickup_id") as string | undefined,
      message: `Pickup requested via ${this.name}`,
      raw: json,
    };
  }

  async cancelShipment(input: CancelShipmentInput): Promise<CancelShipmentResult> {
    const ep = this.config.mapping?.endpoints?.cancel;
    const json = await this.callEndpoint<Record<string, unknown>>(
      "cancel",
      ep,
      { awb: input.awb, shipment_id: input.providerShipmentId },
      { awb: input.awb }
    );
    return { cancelled: true, message: `Cancelled via ${this.name}`, raw: json };
  }

  async getTracking(input: GetTrackingInput): Promise<TrackingResult> {
    const ep = this.config.mapping?.endpoints?.track;
    const fields = this.config.mapping?.fields;
    const json = await this.callEndpoint<Record<string, unknown>>(
      "track",
      ep,
      { awb: input.awb },
      { awb: input.awb }
    );
    const rawStatus = String(getByDotPath(json, fields?.statusPath || "status") ?? "IN_TRANSIT");
    const normalized = normalizeShippingStatus(rawStatus);
    return {
      awb: input.awb,
      currentStatus: normalized,
      rawStatus,
      trackingUrl: getByDotPath(json, fields?.trackingUrlPath || "tracking_url") as string | undefined,
      events: [
        {
          status: rawStatus,
          normalizedStatus: normalized,
          occurredAt: new Date(),
        },
      ],
      raw: json,
    };
  }

  async handleNdr(input: NdrActionInput): Promise<NdrActionResult> {
    const ep = this.config.mapping?.endpoints?.ndr;
    const json = await this.callEndpoint<Record<string, unknown>>("ndr", ep, { ...input });
    return { accepted: true, message: `NDR ${input.action} processed via ${this.name}`, raw: json };
  }

  async initiateRto(input: RtoActionInput): Promise<RtoActionResult> {
    const ep = this.config.mapping?.endpoints?.rto;
    const json = await this.callEndpoint<Record<string, unknown>>("rto", ep, { ...input });
    return { initiated: true, message: `RTO initiated via ${this.name}`, raw: json };
  }
}
