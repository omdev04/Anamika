import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long"),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .refine((val) => !val || val.replace(/\D/g, "").length >= 10, {
      message: "Please enter a valid 10-digit phone number",
    }),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .max(32)
    .optional()
    .nullable()
    .refine((val) => !val || GSTIN_REGEX.test(val), {
      message: "Please enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)",
    }),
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

    const customer = await prisma.customer.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        gstin: true,
        createdAt: true,
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json(
      { profile: customer },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to load customer profile" },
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

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile payload" },
        { status: 400 }
      );
    }

    const updated = await prisma.customer.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone ? parsed.data.phone : null,
        gstin: parsed.data.gstin ? parsed.data.gstin : null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        gstin: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      { profile: updated, message: "Profile updated successfully." },
      { status: 200 }
    );
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to update profile" },
      { status: 500 }
    );
  }
}

export { PATCH as PUT };
