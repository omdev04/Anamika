import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import { parseOpenApiSpecToMapping } from "@/modules/shipping/adapters/custom";
import { compareShippingRates, ShippingEngineError } from "@/modules/shipping/engine";

const rateCheckSchema = z.object({
  originPincode: z.string().trim().min(4).max(12),
  destinationPincode: z.string().trim().min(4).max(12),
  weightGrams: z.coerce.number().int().min(50).max(100000),
  lengthCm: z.coerce.number().min(1).optional(),
  breadthCm: z.coerce.number().min(1).optional(),
  heightCm: z.coerce.number().min(1).optional(),
  orderAmount: z.coerce.number().min(0).optional(),
});

const openApiImportSchema = z.object({
  specJson: z.string().min(2),
});

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const body = await req.json().catch(() => null);
    const parsed = rateCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid rate comparison payload" },
        { status: 400 }
      );
    }

    const result = await compareShippingRates(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof ShippingEngineError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}

export async function PUT(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "shipping:write");

    const body = await req.json().catch(() => null);
    const parsed = openApiImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "OpenAPI JSON spec is required" }, { status: 400 });
    }

    const extracted = parseOpenApiSpecToMapping(parsed.data.specJson);
    return NextResponse.json(extracted);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid OpenAPI JSON specification" },
      { status: 400 }
    );
  }
}
