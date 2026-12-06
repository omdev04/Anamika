import { PaymentStatus, RefundStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/modules/audit/service";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";

const createRefundSchema = z.object({
  paymentId: z.string().trim().min(1),
  amount: z.coerce.number().positive("Refund amount must be positive"),
  reason: z.string().trim().min(2, "Refund reason is required").max(500),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "payments:read");

    const [payments, webhooks] = await Promise.all([
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          order: { select: { id: true, orderNumber: true, grandTotal: true } },
          refunds: { orderBy: { createdAt: "desc" } },
        },
      }),
      prisma.paymentWebhookEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return NextResponse.json({
      payments: payments.map((p) => ({
        id: p.id,
        orderId: p.orderId,
        orderNumber: p.order.orderNumber,
        provider: p.provider,
        providerOrderId: p.providerOrderId,
        providerPaymentId: p.providerPaymentId,
        amount: Number(p.amount),
        status: p.status,
        capturedAt: p.capturedAt?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
        refunds: p.refunds.map((r) => ({
          id: r.id,
          amount: Number(r.amount),
          reason: r.reason,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
      })),
      webhooks: webhooks.map((w) => ({
        id: w.id,
        provider: w.provider,
        providerEventId: w.providerEventId,
        eventType: w.eventType,
        processedAt: w.processedAt?.toISOString() ?? null,
        createdAt: w.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "payments:refund");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = createRefundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid refund payload" },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { id: parsed.data.paymentId },
      include: { refunds: true },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    if (
      payment.status !== PaymentStatus.PAID &&
      payment.status !== PaymentStatus.PARTIALLY_REFUNDED
    ) {
      return NextResponse.json(
        { error: `Cannot refund a payment with status ${payment.status}` },
        { status: 400 }
      );
    }

    const alreadyRefunded = payment.refunds
      .filter((r) => r.status !== RefundStatus.FAILED)
      .reduce((sum, r) => sum + Number(r.amount), 0);

    if (alreadyRefunded + parsed.data.amount > Number(payment.amount)) {
      return NextResponse.json(
        { error: "Refund amount exceeds remaining captured payment balance" },
        { status: 400 }
      );
    }

    const refund = await prisma.$transaction(async (tx) => {
      const created = await tx.refund.create({
        data: {
          paymentId: payment.id,
          amount: parsed.data.amount,
          reason: parsed.data.reason,
          status: RefundStatus.PROCESSED,
        },
      });

      const isFullRefund = alreadyRefunded + parsed.data.amount >= Number(payment.amount);
      const nextStatus = isFullRefund
        ? PaymentStatus.REFUNDED
        : PaymentStatus.PARTIALLY_REFUNDED;

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: nextStatus },
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: nextStatus },
      });

      return created;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "ISSUE_REFUND",
      entityType: "Payment",
      entityId: payment.id,
      payload: {
        refundId: refund.id,
        amount: parsed.data.amount,
        reason: parsed.data.reason,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ refund }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
