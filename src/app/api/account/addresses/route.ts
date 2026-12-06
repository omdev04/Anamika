import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const addressBodySchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  phone: z
    .string()
    .trim()
    .min(10, "Valid 10-digit phone number is required")
    .max(20)
    .refine((val) => val.replace(/\D/g, "").length >= 10, {
      message: "Valid 10-digit phone number is required",
    }),
  addressLine1: z.string().trim().min(3, "Address line 1 is required").max(255),
  addressLine2: z.string().trim().max(255).optional().nullable(),
  landmark: z.string().trim().max(150).optional().nullable(),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z.string().trim().min(2, "State is required").max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Valid 6-digit pincode is required"),
  country: z.string().trim().max(80).optional().default("India"),
  isDefault: z.boolean().optional().default(false),
});

const patchAddressSchema = addressBodySchema.partial().extend({
  id: z.string().trim().min(1, "Address id is required"),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    const addresses = await prisma.customerAddress.findMany({
      where: { customerId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(
      { addresses },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to load saved addresses" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = addressBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid address payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const address = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.customerAddress.count({
        where: { customerId: user.id },
      });
      const shouldBeDefault = data.isDefault || existingCount === 0;

      if (shouldBeDefault) {
        await tx.customerAddress.updateMany({
          where: { customerId: user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.customerAddress.create({
        data: {
          customerId: user.id,
          fullName: data.fullName,
          phone: data.phone,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2 || null,
          landmark: data.landmark || null,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          country: data.country || "India",
          isDefault: shouldBeDefault,
        },
      });
    });

    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to save address" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = patchAddressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid address payload" },
        { status: 400 }
      );
    }

    const { id, ...fields } = parsed.data;
    const existing = await prisma.customerAddress.findFirst({
      where: { id, customerId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }

    const address = await prisma.$transaction(async (tx) => {
      if (fields.isDefault) {
        await tx.customerAddress.updateMany({
          where: { customerId: user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.customerAddress.update({
        where: { id: existing.id },
        data: {
          ...(fields.fullName !== undefined ? { fullName: fields.fullName } : {}),
          ...(fields.phone !== undefined ? { phone: fields.phone } : {}),
          ...(fields.addressLine1 !== undefined
            ? { addressLine1: fields.addressLine1 }
            : {}),
          ...(fields.addressLine2 !== undefined
            ? { addressLine2: fields.addressLine2 || null }
            : {}),
          ...(fields.landmark !== undefined
            ? { landmark: fields.landmark || null }
            : {}),
          ...(fields.city !== undefined ? { city: fields.city } : {}),
          ...(fields.state !== undefined ? { state: fields.state } : {}),
          ...(fields.pincode !== undefined ? { pincode: fields.pincode } : {}),
          ...(fields.country !== undefined ? { country: fields.country } : {}),
          ...(fields.isDefault !== undefined ? { isDefault: fields.isDefault } : {}),
        },
      });
    });

    return NextResponse.json({ address }, { status: 200 });
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to update address" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    const url = new URL(req.url);
    let addressId = url.searchParams.get("id")?.trim() || "";
    if (!addressId) {
      try {
        const body = (await req.json()) as { id?: string };
        addressId = body.id?.trim() || "";
      } catch {
        addressId = "";
      }
    }

    if (!addressId) {
      return NextResponse.json(
        { error: "Address id is required" },
        { status: 400 }
      );
    }

    const deleted = await prisma.customerAddress.deleteMany({
      where: { id: addressId, customerId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to delete address" },
      { status: 500 }
    );
  }
}
