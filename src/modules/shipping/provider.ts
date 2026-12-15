import type { ShipmentStatus } from "@prisma/client";

export interface ProviderCapabilities {
  testConnection: boolean;
  rateCheck: boolean;
  bookShipment: boolean;
  generateAwb: boolean;
  fetchLabel: boolean;
  generateManifest: boolean;
  requestPickup: boolean;
  track: boolean;
  cancel: boolean;
  ndr: boolean;
  rto: boolean;
}

export class ShippingProviderConfigError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "ShippingProviderConfigError";
  }
}

export class ShippingProviderApiError extends Error {
  readonly statusCode: number;
  readonly providerName: string;

  constructor(providerName: string, message: string, statusCode = 502) {
    super(message);
    this.name = "ShippingProviderApiError";
    this.providerName = providerName;
    this.statusCode = statusCode;
  }
}

export class UnsupportedCapabilityError extends Error {
  readonly statusCode = 400;

  constructor(providerName: string, capability: keyof ProviderCapabilities) {
    super(`Provider "${providerName}" does not support "${capability}"`);
    this.name = "UnsupportedCapabilityError";
  }
}

export interface ConnectionTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
  raw?: unknown;
}

export interface ServiceabilityCheckInput {
  originPincode: string;
  destinationPincode: string;
  weightGrams: number;
  lengthCm?: number;
  breadthCm?: number;
  heightCm?: number;
  orderAmount?: number;
}

export interface ServiceabilityQuote {
  providerConfigId?: string;
  providerType?: string;
  providerName?: string;
  courierId: string;
  courierName: string;
  estimatedDeliveryDays?: number;
  freightCharge: number;
  serviceable: boolean;
}

export interface ShippingPartyAddress {
  warehouseName?: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  address2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface BookShipmentItem {
  name: string;
  sku: string;
  qty: number;
  price: number;
}

export interface BookShipmentInput {
  orderNumber: string;
  orderAmount: number;
  paymentType: "PREPAID";
  weightGrams: number;
  lengthCm?: number;
  breadthCm?: number;
  heightCm?: number;
  courierId?: string;
  pickup: ShippingPartyAddress;
  consignee: ShippingPartyAddress;
  items: BookShipmentItem[];
}

export interface BookShipmentResult {
  providerShipmentId: string;
  awb: string;
  courierName: string;
  trackingUrl?: string;
  labelUrl?: string;
  freightCharge?: number;
  raw?: unknown;
}

export interface GenerateAwbInput {
  providerShipmentId: string;
  courierId?: string;
}

export interface CancelShipmentInput {
  awb: string;
  providerShipmentId?: string;
}

export interface CancelShipmentResult {
  cancelled: boolean;
  message?: string;
  raw?: unknown;
}

export interface FetchLabelInput {
  awb: string;
  providerShipmentId?: string;
}

export interface FetchLabelResult {
  labelUrl?: string;
  pdfBuffer?: Buffer;
  raw?: unknown;
}

export interface GenerateManifestInput {
  awbs: string[];
  providerShipmentIds?: string[];
}

export interface ManifestResult {
  manifestUrl?: string;
  manifestId?: string;
  message?: string;
  raw?: unknown;
}

export interface RequestPickupInput {
  awbs: string[];
  providerShipmentIds?: string[];
  pickupDate?: string;
}

export interface PickupRequestResult {
  scheduled: boolean;
  pickupRequestId?: string;
  message?: string;
  raw?: unknown;
}

export interface GetTrackingInput {
  awb: string;
  providerShipmentId?: string;
}

export interface TrackingEventDTO {
  status: string;
  normalizedStatus: ShipmentStatus;
  location?: string;
  description?: string;
  occurredAt: Date;
}

export interface TrackingResult {
  awb: string;
  currentStatus: ShipmentStatus;
  rawStatus: string;
  trackingUrl?: string;
  events: TrackingEventDTO[];
  raw?: unknown;
}

export interface NdrActionInput {
  awb: string;
  providerShipmentId?: string;
  action: "REATTEMPT" | "UPDATE_ADDRESS" | "RTO";
  notes?: string;
  reattemptDate?: string;
  updatedPhone?: string;
  updatedAddress?: string;
}

export interface NdrActionResult {
  accepted: boolean;
  message: string;
  raw?: unknown;
}

export interface RtoActionInput {
  awb: string;
  providerShipmentId?: string;
  reason?: string;
}

export interface RtoActionResult {
  initiated: boolean;
  message: string;
  raw?: unknown;
}

/**
 * Standardized provider-independent shipping adapter contract.
 * Every shipping provider adapter normalizes auth, requests, responses, errors,
 * and tracking statuses into this common interface.
 */
export interface ShippingProviderAdapter {
  readonly providerType: string;
  readonly name: string;
  readonly capabilities: ProviderCapabilities;
  testConnection(): Promise<ConnectionTestResult>;
  checkServiceability(input: ServiceabilityCheckInput): Promise<ServiceabilityQuote[]>;
  bookShipment(input: BookShipmentInput): Promise<BookShipmentResult>;
  generateAwb?(input: GenerateAwbInput): Promise<BookShipmentResult>;
  cancelShipment(input: CancelShipmentInput): Promise<CancelShipmentResult>;
  fetchLabel(input: FetchLabelInput): Promise<FetchLabelResult>;
  generateManifest?(input: GenerateManifestInput): Promise<ManifestResult>;
  requestPickup?(input: RequestPickupInput): Promise<PickupRequestResult>;
  getTracking(input: GetTrackingInput): Promise<TrackingResult>;
  handleNdr?(input: NdrActionInput): Promise<NdrActionResult>;
  initiateRto?(input: RtoActionInput): Promise<RtoActionResult>;
}

/** Backward-compatible alias */
export type ShippingProvider = ShippingProviderAdapter;

/**
 * Normalizes any provider raw status string into internal `ShipmentStatus`.
 */
export function normalizeShippingStatus(rawStatus: string): ShipmentStatus {
  const normalized = rawStatus.trim().toUpperCase();
  if (!normalized) return "PENDING";
  if (
    normalized.includes("RTO") ||
    normalized.includes("RETURN TO ORIGIN") ||
    normalized.includes("UNDELIVERED")
  ) {
    return "RTO";
  }
  if (normalized.includes("CANCEL")) return "CANCELLED";
  if (normalized === "DELIVERED" || normalized.includes("DELIVERED")) return "DELIVERED";
  if (normalized.includes("OUT FOR DELIVERY") || normalized === "OFD") return "OUT_FOR_DELIVERY";
  if (
    normalized.includes("IN TRANSIT") ||
    normalized.includes("IN_TRANSIT") ||
    normalized.includes("SHIPPED") ||
    normalized.includes("DISPATCHED") ||
    normalized.includes("PICKED UP") ||
    normalized.includes("REACHED")
  ) {
    return "IN_TRANSIT";
  }
  if (normalized.includes("BOOKED") || normalized.includes("MANIFEST") || normalized.includes("AWB")) {
    return "BOOKED";
  }
  return "PENDING";
}
