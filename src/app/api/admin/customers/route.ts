import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const url = new URL(req.url);
    const search = url.searchParams.get("search")?.trim() ?? "";

    const where: Prisma.CustomerWhereInput = {
      archivedAt: null,
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { email: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };

    const customers = await prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        gstin: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
    });

    return NextResponse.json({
      customers: customers.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
