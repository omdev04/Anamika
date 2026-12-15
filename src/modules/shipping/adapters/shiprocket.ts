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
  type GenerateAwbInput,
  type GenerateManifestInput,
  type GetTrackingInput,
  type ManifestResult,
  type NdrActionInput,
  type NdrActionResult,
  type PickupRequestResult,
  type ProviderCapabilities,
  type RequestPickupInput,
  type ServiceabilityCheckInput,
  type ServiceabilityQuote,
  type ShippingProviderAdapter,
  type TrackingEventDTO,
  type TrackingResult,
} from "../provider";

export interface ShiprocketConfig {
  email: string;
  password: string;
  baseUrl?: string;
}

const DEFAULT_SHIPROCKET_BASE_URL = "https://apiv2.shiprocket.in/v1/external";

/**
 * Shiprocket API v2 Adapter (Prepaid only).
 * Implements official Shiprocket endpoints for auth, serviceability, adhoc order creation,
 * AWB assignment, label generation, manifests, pickup, tracking, cancellation, and NDR.
 */
export class ShiprocketAdapter implements ShippingProviderAdapter {
  readonly providerType = "SHIPROCKET";
  readonly name: string;
  readonly capabilities: ProviderCapabilities = {
    testConnection: true,
    rateCheck: true,
    bookShipment: true,
    generateAwb: true,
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

  constructor(
    private readonly config: ShiprocketConfig,
    name = "SHIPROCKET"
  ) {
    this.name = name;
    if (!config.email?.trim() || !config.password?.trim()) {
      throw new ShippingProviderConfigError("Shiprocket email and password are required.");
    }
  }

  private get baseUrl(): string {
    return (this.config.baseUrl?.trim() || DEFAULT_SHIPROCKET_BASE_URL).replace(/\/+$/, "");
  }

  private async authenticate(forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    const res = await fetch(`${this.baseUrl}/auth/login`, {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: this.config.email.trim(),
        password: this.config.password.trim(),
      }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      token?: string;
      message?: string;
    };

    if (!res.ok || !json.token) {
      throw new ShippingProviderApiError(
        this.name,
        json.message || `Shiprocket authentication failed (${res.status})`,
        res.status || 401
      );
    }

    this.cachedToken = json.token;
    // Shiprocket tokens remain valid ~10 days; refresh safely every 12h
    this.tokenExpiresAt = Date.now() + 12 * 60 * 60 * 1000;
    return json.token;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    let token = await this.authenticate();

    let res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      signal: init.signal ?? AbortSignal.timeout(15000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.headers ?? {}),
      },
    });

    if (res.status === 401) {
      token = await this.authenticate(true);
      res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: init.signal ?? AbortSignal.timeout(15000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(init.headers ?? {}),
        },
      });
    }

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new ShippingProviderApiError(
        this.name,
        String(json.message ?? `Shiprocket API error (${res.status})`),
        res.status
      );
    }

    return json as T;
  }

  async testConnection(): Promise<ConnectionTestResult> {
    const start = Date.now();
    await this.authenticate(true);
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: "Authenticated with Shiprocket API v2 successfully.",
    };
  }

  async checkServiceability(input: ServiceabilityCheckInput): Promise<ServiceabilityQuote[]> {
    const weightKg = Math.max(0.1, Number((input.weightGrams / 1000).toFixed(3)));
    const params = new URLSearchParams({
      pickup_postcode: input.originPincode,
      delivery_postcode: input.destinationPincode,
      weight: String(weightKg),
      cod: "0", // Strictly prepaid only
      ...(input.lengthCm ? { length: String(input.lengthCm) } : {}),
      ...(input.breadthCm ? { breadth: String(input.breadthCm) } : {}),
      ...(input.heightCm ? { height: String(input.heightCm) } : {}),
    });

    const json = await this.request<{
      data?: { available_courier_companies?: Array<Record<string, unknown>> };
    }>(`/courier/serviceability/?${params.toString()}`, { method: "GET" });

    const list = json.data?.available_courier_companies ?? [];
    return list.map((item) => ({
      providerType: this.providerType,
      providerName: this.name,
      courierId: String(item.courier_company_id ?? ""),
      courierName: String(item.courier_name ?? "Shiprocket Courier"),
      estimatedDeliveryDays: item.estimated_delivery_days
        ? Number.parseInt(String(item.estimated_delivery_days), 10)
        : undefined,
      freightCharge: Number(item.rate ?? item.freight_charge ?? 0),
      serviceable: true,
    }));
  }

  async bookShipment(input: BookShipmentInput): Promise<BookShipmentResult> {
    if (input.paymentType !== "PREPAID") {
      throw new ShippingProviderConfigError("Shiprocket adapter supports PREPAID orders only.");
    }

    const weightKg = Math.max(0.1, Number((input.weightGrams / 1000).toFixed(3)));
    const orderRes = await this.request<{
      order_id?: number | string;
      shipment_id?: number | string;
    }>("/orders/create/adhoc", {
      method: "POST",
      body: JSON.stringify({
        order_id: input.orderNumber,
        order_date: new Date().toISOString().slice(0, 16).replace("T", " "),
        pickup_location: input.pickup.warehouseName || "Primary",
        billing_customer_name: input.consignee.name,
        billing_last_name: "",
        billing_address: input.consignee.address,
        billing_address_2: input.consignee.address2 || "",
        billing_city: input.consignee.city,
        billing_pincode: input.consignee.pincode,
        billing_state: input.consignee.state,
        billing_country: "India",
        billing_email: input.consignee.email || "anamika.cloth@gmail.com",
        billing_phone: input.consignee.phone,
        shipping_is_billing: true,
        order_items: input.items.map((item) => ({
          name: item.name,
          sku: item.sku,
          units: item.qty,
          selling_price: item.price,
        })),
        payment_method: "Prepaid",
        sub_total: input.orderAmount,
        length: input.lengthCm ?? 28,
        breadth: input.breadthCm ?? 22,
        height: input.heightCm ?? 6,
        weight: weightKg,
      }),
    });

    const shipmentId = String(orderRes.shipment_id ?? "");
    if (!shipmentId) {
      throw new ShippingProviderApiError(this.name, "Shiprocket did not return a shipment_id");
    }

    return this.generateAwb({
      providerShipmentId: shipmentId,
      courierId: input.courierId,
    });
  }

  async generateAwb(input: GenerateAwbInput): Promise<BookShipmentResult> {
    const awbRes = await this.request<{
      response?: {
        data?: {
          awb_code?: string;
          courier_name?: string;
          shipment_id?: string | number;
        };
      };
    }>("/courier/assign/awb", {
      method: "POST",
      body: JSON.stringify({
        shipment_id: input.providerShipmentId,
        ...(input.courierId ? { courier_id: Number(input.courierId) || input.courierId } : {}),
      }),
    });

    const data = awbRes.response?.data;
    const awb = String(data?.awb_code ?? "");
    if (!awb) {
      throw new ShippingProviderApiError(this.name, "Shiprocket AWB assignment did not return an AWB");
    }

    return {
      providerShipmentId: String(data?.shipment_id ?? input.providerShipmentId),
      awb,
      courierName: String(data?.courier_name ?? "Shiprocket"),
      trackingUrl: `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`,
      raw: awbRes,
    };
  }

  async fetchLabel(input: FetchLabelInput): Promise<FetchLabelResult> {
    if (!input.providerShipmentId) {
      throw new ShippingProviderConfigError("Shiprocket label fetch requires providerShipmentId.");
    }
    const res = await this.request<{ label_url?: string }>("/courier/generate/label", {
      method: "POST",
      body: JSON.stringify({ shipment_id: [input.providerShipmentId] }),
    });
    return { labelUrl: res.label_url, raw: res };
  }

  async generateManifest(input: GenerateManifestInput): Promise<ManifestResult> {
    if (!input.providerShipmentIds?.length) {
      throw new ShippingProviderConfigError("Shiprocket manifest requires providerShipmentIds.");
    }
    const res = await this.request<{ manifest_url?: string }>("/manifests/generate", {
      method: "POST",
      body: JSON.stringify({ shipment_id: input.providerShipmentIds }),
    });
    return {
      manifestUrl: res.manifest_url,
      message: "Manifest generated via Shiprocket",
      raw: res,
    };
  }

  async requestPickup(input: RequestPickupInput): Promise<PickupRequestResult> {
    if (!input.providerShipmentIds?.length) {
      throw new ShippingProviderConfigError("Shiprocket pickup requires providerShipmentIds.");
    }
    const res = await this.request<{
      response?: { pickup_scheduled_date?: string; pickup_token_number?: string };
    }>("/courier/generate/pickup", {
      method: "POST",
      body: JSON.stringify({
        shipment_id: input.providerShipmentIds,
        ...(input.pickupDate ? { pickup_date: [input.pickupDate] } : {}),
      }),
    });
    return {
      scheduled: true,
      pickupRequestId: res.response?.pickup_token_number,
      message: "Pickup scheduled via Shiprocket",
      raw: res,
    };
  }

  async cancelShipment(input: CancelShipmentInput): Promise<CancelShipmentResult> {
    const res = await this.request<{ message?: string }>("/orders/cancel", {
      method: "POST",
      body: JSON.stringify({ ids: [input.providerShipmentId || input.awb] }),
    });
    return {
      cancelled: true,
      message: res.message || "Cancelled via Shiprocket",
      raw: res,
    };
  }

  async getTracking(input: GetTrackingInput): Promise<TrackingResult> {
    const res = await this.request<{
      tracking_data?: {
        shipment_track?: Array<Record<string, unknown>>;
        shipment_track_activities?: Array<Record<string, unknown>>;
        track_url?: string;
      };
    }>(`/courier/track/awb/${encodeURIComponent(input.awb)}`, { method: "GET" });

    const track = res.tracking_data?.shipment_track?.[0];
    const activities = res.tracking_data?.shipment_track_activities ?? [];
    const rawStatus = String(track?.current_status ?? "PENDING");

    const events: TrackingEventDTO[] = activities.map((act) => {
      const actStatus = String(act["sr-status-label"] ?? act.activity ?? rawStatus);
      const occurredAt = act.date ? new Date(String(act.date)) : new Date();
      return {
        status: actStatus,
        normalizedStatus: normalizeShippingStatus(actStatus),
        location: act.location ? String(act.location) : undefined,
        description: act.activity ? String(act.activity) : undefined,
        occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
      };
    });

    return {
      awb: input.awb,
      currentStatus: normalizeShippingStatus(rawStatus),
      rawStatus,
      trackingUrl: res.tracking_data?.track_url,
      events,
      raw: res,
    };
  }

  async handleNdr(input: NdrActionInput): Promise<NdrActionResult> {
    const res = await this.request<{ message?: string }>(
      `/ndr/${encodeURIComponent(input.awb)}/action`,
      {
        method: "POST",
        body: JSON.stringify({
          action: input.action === "RTO" ? "return" : "re-attempt",
          comments: input.notes || input.action,
        }),
      }
    );
    return {
      accepted: true,
      message: res.message || `NDR ${input.action} sent to Shiprocket`,
      raw: res,
    };
  }

  async initiateRto(): Promise<never> {
    throw new UnsupportedCapabilityError(this.name, "rto");
  }
}
