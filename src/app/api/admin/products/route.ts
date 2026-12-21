import { PublishStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import {
  CatalogueConflictError,
  CatalogueValidationError,
  createProduct,
  listAdminProducts,
} from "@/modules/catalogue/service";

const listQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.nativeEnum(PublishStatus).optional(),
  includeArchived: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(255),
  slug: z.string().trim().max(255).optional(),
  shortDescription: z.string().trim().max(500).nullable().optional(),
  description: z.string().nullable().optional(),
  fabricDetails: z.string().nullable().optional(),
  careInstructions: z.string().nullable().optional(),
  hsnCode: z.string().trim().max(32).nullable().optional(),
  gstRate: z.coerce.number().min(0).max(100).optional(),
  basePrice: z.coerce.number().min(0, "basePrice must be non-negative"),
  compareAtPrice: z.coerce.number().min(0).nullable().optional(),
  isCustomisable: z.boolean().optional(),
  codAllowed: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  status: z.nativeEnum(PublishStatus).optional(),
  initialStock: z.coerce.number().int().min(0).optional(),
  metaTitle: z.string().trim().max(255).nullable().optional(),
  metaDescription: z.string().trim().max(500).nullable().optional(),
  categoryIds: z.array(z.string().min(1)).optional(),
  professionIds: z.array(z.string().min(1)).optional(),
  attributeIds: z.array(z.string().min(1)).optional(),
  attributeValueIds: z.array(z.string().min(1)).optional(),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(500),
        altText: z.string().trim().max(255).nullable().optional(),
        sortOrder: z.number().int().optional(),
        isPrimary: z.boolean().optional(),
      })
    )
    .optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:read");

    const url = new URL(req.url);
    const parsed = listQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid query parameters" },
        { status: 400 }
      );
    }

    const result = await listAdminProducts({
      search: parsed.data.search,
      status: parsed.data.status,
      includeArchived: parsed.data.includeArchived === "true",
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });

    return NextResponse.json(result);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product payload" },
        { status: 400 }
      );
    }

    const product = await createProduct(parsed.data);
    invalidateCacheTags(["catalogue"]);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof CatalogueValidationError || error instanceof CatalogueConflictError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}
