import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import {
  bookOrderShipment,
  executeShipmentLifecycleAction,
  ShippingEngineError,
} from "@/modules/shipping/engine";
import {
  ShippingProviderApiError,
  ShippingProviderConfigError,
  UnsupportedCapabilityError,
} from "@/modules/shipping/provider";

const bookSchema = z.object({
  orderId: z.string().trim().min(1),
  providerConfigId: z.string().trim().optional(),
  pickupAddressId: z.string().trim().optional(),
  courierId: z.string().trim().optional(),
  courierName: z.string().trim().optional(),
  freightCharge: z.coerce.number().min(0).optional(),
  weightGrams: z.coerce.number().int().min(50).optional(),
  lengthCm: z.coerce.number().min(1).optional(),
  breadthCm: z.coerce.number().min(1).optional(),
  heightCm: z.coerce.number().min(1).optional(),
});

const lifecycleSchema = z.object({
  shipmentId: z.string().trim().min(1),
  action: z.enum([
    "FETCH_LABEL",
    "GENERATE_MANIFEST",
    "REQUEST_PICKUP",
    "SYNC_TRACKING",
    "CANCEL",
    "NDR",
    "RTO",
  ]),
  ndrAction: z.enum(["REATTEMPT", "UPDATE_ADDRESS", "RTO"]).optional(),
  notes: z.string().trim().max(500).optional(),
  pickupDate: z.string().trim().max(40).optional(),
});

function mapEngineError(error: unknown): NextResponse | null {
  const authRes = authErrorResponse(error);
  if (authRes) return authRes;
  if (
    error instanceof ShippingEngineError ||
    error instanceof ShippingProviderConfigError ||
    error instanceof ShippingProviderApiError ||
    error instanceof UnsupportedCapabilityError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  return null;
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "shipping:write");

    const body = await req.json().catch(() => null);
    const parsed = bookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid shipment booking payload" },
        { status: 400 }
      );
    }

    const shipment = await bookOrderShipment({
      ...parsed.data,
      actorId: user.id,
    });
    return NextResponse.json({ shipment }, { status: 201 });
  } catch (error) {
    const mapped = mapEngineError(error);
    if (mapped) return mapped;
    throw error;
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "shipping:write");

    const body = await req.json().catch(() => null);
    const parsed = lifecycleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid shipment action payload" },
        { status: 400 }
      );
    }

    const result = await executeShipmentLifecycleAction(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    const mapped = mapEngineError(error);
    if (mapped) return mapped;
    throw error;
  }
}
