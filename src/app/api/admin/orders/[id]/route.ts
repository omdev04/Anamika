import { OrderStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/modules/audit/service";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";
import {
  ALLOWED_ORDER_TRANSITIONS,
  OrderNotFoundError,
  OrderStateTransitionError,
  transitionOrderStatus,
} from "@/modules/orders/state-machine";

const transitionSchema = z.object({
  nextStatus: z.nativeEnum(OrderStatus),
  note: z.string().trim().max(500).optional(),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        items: { include: { customisation: true } },
        statusHistory: {
          orderBy: { createdAt: "asc" },
          include: { changedBy: { select: { id: true, name: true, email: true } } },
        },
        payments: { include: { refunds: true } },
        shipments: { include: { events: { orderBy: { occurredAt: "desc" } } } },
        invoice: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({
      order: {
        ...order,
        subtotal: Number(order.subtotal),
        discountTotal: Number(order.discountTotal),
        shippingTotal: Number(order.shippingTotal),
        taxTotal: Number(order.taxTotal),
        grandTotal: Number(order.grandTotal),
        allowedTransitions: ALLOWED_ORDER_TRANSITIONS[order.orderStatus] ?? [],
      },
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = transitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status transition payload" },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const updated = await transitionOrderStatus(id, parsed.data.nextStatus, {
      actorId: user.id,
      note: parsed.data.note,
    });

    await recordAuditLog({
      actorId: user.id,
      action: "ORDER_STATUS_TRANSITION",
      entityType: "Order",
      entityId: updated.id,
      payload: {
        orderNumber: updated.orderNumber,
        nextStatus: parsed.data.nextStatus,
        note: parsed.data.note ?? null,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof OrderNotFoundError || error instanceof OrderStateTransitionError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}
