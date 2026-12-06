import { StockMovementType } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import {
  InsufficientStockError,
  InventoryNotFoundError,
  InventoryValidationError,
  adjustInventory,
  listInventory,
} from "@/modules/inventory/service";

const listInventorySchema = z.object({
  search: z.string().trim().max(120).optional(),
  lowStockOnly: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

const adjustInventorySchema = z.object({
  variantId: z.string().trim().min(1, "variantId is required"),
  quantityDelta: z.number().int("quantityDelta must be an integer"),
  type: z.nativeEnum(StockMovementType),
  reason: z.string().trim().max(500).optional(),
  referenceType: z.string().trim().max(64).optional(),
  referenceId: z.string().trim().max(64).optional(),
});

function handleInventoryError(error: unknown): NextResponse | null {
  const authRes = authErrorResponse(error);
  if (authRes) return authRes;
  if (
    error instanceof InventoryValidationError ||
    error instanceof InventoryNotFoundError ||
    error instanceof InsufficientStockError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  return null;
}

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "inventory:read");

    const url = new URL(req.url);
    const parsed = listInventorySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inventory query parameters" },
        { status: 400 }
      );
    }

    const result = await listInventory({
      search: parsed.data.search,
      lowStockOnly: parsed.data.lowStockOnly === "true",
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });

    return NextResponse.json(result);
  } catch (error) {
    const handled = handleInventoryError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "inventory:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = adjustInventorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inventory adjustment payload" },
        { status: 400 }
      );
    }

    const result = await adjustInventory({
      ...parsed.data,
      actorId: user.id,
    });

    return NextResponse.json(result);
  } catch (error) {
    const handled = handleInventoryError(error);
    if (handled) return handled;
    throw error;
  }
}
