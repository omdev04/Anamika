import { OrderStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const ordersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.nativeEnum(OrderStatus).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const url = new URL(req.url);
    const parsed = ordersQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid orders query" },
        { status: 400 }
      );
    }

    const { search, status, page, pageSize } = parsed.data;
    const skip = (page - 1) * pageSize;

    const where: Prisma.OrderWhereInput = {
      ...(status ? { orderStatus: status } : {}),
      ...(search
        ? {
            OR: [
              { orderNumber: { contains: search } },
              { guestEmail: { contains: search } },
              { guestPhone: { contains: search } },
              { customer: { name: { contains: search } } },
              { customer: { email: { contains: search } } },
            ],
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        include: {
          customer: { select: { id: true, name: true, email: true } },
          items: {
            include: { customisation: true },
          },
          shipments: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          invoice: { select: { id: true, invoiceNumber: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    return NextResponse.json({
      items: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customer?.name ?? o.guestEmail ?? "Guest",
        customerEmail: o.customer?.email ?? o.guestEmail ?? "",
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod,
        grandTotal: Number(o.grandTotal),
        itemCount: o.items.length,
        hasCustomisation: o.items.some((i) => i.isCustomised),
        awb: o.shipments[0]?.awb ?? null,
        invoiceNumber: o.invoice?.invoiceNumber ?? null,
        createdAt: o.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
