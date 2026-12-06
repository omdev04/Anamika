import { ShipmentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const createPickupSchema = z.object({
  action: z.literal("CREATE_PICKUP"),
  label: z.string().trim().min(1).max(120),
  contactName: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(8).max(20),
  addressLine1: z.string().trim().min(3).max(255),
  addressLine2: z.string().trim().max(255).nullable().optional(),
  city: z.string().trim().min(1).max(120),
  state: z.string().trim().min(1).max(120),
  pincode: z.string().trim().min(4).max(16),
  isDefault: z.boolean().optional().default(false),
});

const createShipmentSchema = z.object({
  action: z.literal("CREATE_SHIPMENT"),
  orderId: z.string().trim().min(1),
  pickupAddressId: z.string().trim().optional(),
  courierName: z.string().trim().min(1).max(120),
  awb: z.string().trim().min(2).max(120),
  trackingUrl: z.string().trim().max(500).nullable().optional(),
});

const shippingActionSchema = z.discriminatedUnion("action", [
  createPickupSchema,
  createShipmentSchema,
]);

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const [shipments, pickupAddresses] = await Promise.all([
      prisma.shipment.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          order: { select: { id: true, orderNumber: true, orderStatus: true } },
          pickupAddress: { select: { id: true, label: true, city: true } },
        },
      }),
      prisma.pickupAddress.findMany({
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      }),
    ]);

    return NextResponse.json({
      shipments: shipments.map((s) => ({
        id: s.id,
        orderId: s.orderId,
        orderNumber: s.order.orderNumber,
        provider: s.provider,
        awb: s.awb,
        courierName: s.courierName,
        status: s.status,
        trackingUrl: s.trackingUrl,
        shippedAt: s.shippedAt?.toISOString() ?? null,
        deliveredAt: s.deliveredAt?.toISOString() ?? null,
        createdAt: s.createdAt.toISOString(),
      })),
      pickupAddresses,
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "shipping:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = shippingActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid shipping payload" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.action === "CREATE_PICKUP") {
      const pickup = await prisma.$transaction(async (tx) => {
        if (input.isDefault) {
          await tx.pickupAddress.updateMany({ data: { isDefault: false } });
        }
        return tx.pickupAddress.create({
          data: {
            label: input.label,
            contactName: input.contactName,
            phone: input.phone,
            addressLine1: input.addressLine1,
            addressLine2: input.addressLine2 ?? null,
            city: input.city,
            state: input.state,
            pincode: input.pincode,
            isDefault: input.isDefault,
          },
        });
      });
      return NextResponse.json({ pickup }, { status: 201 });
    }

    const shipment = await prisma.shipment.create({
      data: {
        orderId: input.orderId,
        pickupAddressId: input.pickupAddressId || null,
        provider: "NIMBUSPOST",
        courierName: input.courierName,
        awb: input.awb,
        trackingUrl: input.trackingUrl ?? null,
        status: ShipmentStatus.BOOKED,
        shippedAt: new Date(),
      },
    });
    return NextResponse.json({ shipment }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
