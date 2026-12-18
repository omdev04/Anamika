import { PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import {
  CatalogueConflictError,
  CatalogueNotFoundError,
  CatalogueValidationError,
  archiveProduct,
  generateVariantMatrix,
  getAdminProductById,
  updateProduct,
} from "@/modules/catalogue/service";

const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  slug: z.string().trim().max(255).optional(),
  shortDescription: z.string().trim().max(500).nullable().optional(),
  description: z.string().nullable().optional(),
  fabricDetails: z.string().nullable().optional(),
  careInstructions: z.string().nullable().optional(),
  hsnCode: z.string().trim().max(32).nullable().optional(),
  gstRate: z.coerce.number().min(0).max(100).optional(),
  basePrice: z.coerce.number().min(0).optional(),
  compareAtPrice: z.coerce.number().min(0).nullable().optional(),
  isCustomisable: z.boolean().optional(),
  codAllowed: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  status: z.nativeEnum(PublishStatus).optional(),
  metaTitle: z.string().trim().max(255).nullable().optional(),
  metaDescription: z.string().trim().max(500).nullable().optional(),
});

const generateVariantsSchema = z.object({
  attributeValueGroups: z
    .array(z.array(z.string().trim().min(1)).min(1))
    .min(1, "attributeValueGroups must have at least one group"),
});

function handleCatalogueError(error: unknown): NextResponse | null {
  const authRes = authErrorResponse(error);
  if (authRes) return authRes;
  if (
    error instanceof CatalogueValidationError ||
    error instanceof CatalogueNotFoundError ||
    error instanceof CatalogueConflictError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  return null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:read");

    const { id } = await context.params;
    const product = await getAdminProductById(id);
    return NextResponse.json({ product });
  } catch (error) {
    const handled = handleCatalogueError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product update payload" },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const product = await updateProduct(id, parsed.data);
    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ product });
  } catch (error) {
    const handled = handleCatalogueError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = generateVariantsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid variant matrix payload" },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const result = await generateVariantMatrix(id, parsed.data.attributeValueGroups);
    invalidateCacheTags(["catalogue"]);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const handled = handleCatalogueError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");

    const { id } = await context.params;
    const product = await archiveProduct(id);
    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ product });
  } catch (error) {
    const handled = handleCatalogueError(error);
    if (handled) return handled;
    throw error;
  }
}
