import { AttributeType } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AttributeConflictError,
  AttributeNotFoundError,
  AttributeValidationError,
  archiveAttributeValue,
  createAttribute,
  createAttributeValue,
  listAttributes,
} from "@/modules/attributes/service";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const createAttributeSchema = z.object({
  name: z.string().trim().min(1, "Attribute name is required").max(120),
  slug: z.string().trim().max(120).optional(),
  type: z.nativeEnum(AttributeType).optional(),
  sortOrder: z.number().int().optional(),
});

const createAttributeValueSchema = z.object({
  attributeId: z.string().trim().min(1, "attributeId is required"),
  value: z.string().trim().min(1, "Attribute value is required").max(120),
  slug: z.string().trim().max(120).optional(),
  hexCode: z.string().trim().max(16).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

function handleAttributeError(error: unknown): NextResponse | null {
  const authRes = authErrorResponse(error);
  if (authRes) return authRes;
  if (
    error instanceof AttributeValidationError ||
    error instanceof AttributeNotFoundError ||
    error instanceof AttributeConflictError
  ) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  return null;
}

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "products:read");

    const url = new URL(req.url);
    const includeArchived = url.searchParams.get("includeArchived") === "true";
    const attributes = await listAttributes(includeArchived);
    return NextResponse.json({ attributes });
  } catch (error) {
    const handled = handleAttributeError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "attributes:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    if (typeof body === "object" && body !== null && "attributeId" in body) {
      const parsed = createAttributeValueSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid attribute value payload" },
          { status: 400 }
        );
      }

      const value = await createAttributeValue(parsed.data);
      return NextResponse.json({ value }, { status: 201 });
    }

    const parsed = createAttributeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid attribute payload" },
        { status: 400 }
      );
    }

    const attribute = await createAttribute(parsed.data);
    return NextResponse.json({ attribute }, { status: 201 });
  } catch (error) {
    const handled = handleAttributeError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "attributes:write");

    const url = new URL(req.url);
    const id = url.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Attribute value id query parameter is required" }, { status: 400 });
    }

    const value = await archiveAttributeValue(id);
    return NextResponse.json({ value });
  } catch (error) {
    const handled = handleAttributeError(error);
    if (handled) return handled;
    throw error;
  }
}
