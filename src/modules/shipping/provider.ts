import type { ShipmentStatus } from "@prisma/client";

export interface ServiceabilityCheckInput {
  originPincode: string;
  destinationPincode: string;
  weightGrams: number;
  cod?: boolean;
  orderAmount?: number;
}

export interface ServiceabilityQuote {
  courierId: string;
  courierName: string;
  estimatedDeliveryDays?: number;
  freightCharge: number;
  codCharge?: number;
  serviceable: boolean;
}

export interface ShippingPartyAddress {
  warehouseName?: string;
  name: string;
  phone: string;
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
  paymentType: "PREPAID" | "COD";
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
  raw?: unknown;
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

export interface GetTrackingInput {
  awb: string;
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

/**
 * Provider-independent shipping contract so NimbusPost can be swapped or
 * complemented with other aggregators without rewriting order/cron logic.
 */
export interface ShippingProvider {
  readonly name: string;
  checkServiceability(input: ServiceabilityCheckInput): Promise<ServiceabilityQuote[]>;
  bookShipment(input: BookShipmentInput): Promise<BookShipmentResult>;
  cancelShipment(input: CancelShipmentInput): Promise<CancelShipmentResult>;
  fetchLabel(input: FetchLabelInput): Promise<FetchLabelResult>;
  getTracking(input: GetTrackingInput): Promise<TrackingResult>;
}
