import { PaymentStatus, RefundStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/modules/audit/service";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";
import { getRazorpayConfig, RazorpayConfigError } from "@/modules/payments/razorpay";

class RefundValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "RefundValidationError";
    this.statusCode = statusCode;
  }
}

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

    const prePayment = await prisma.payment.findUnique({
      where: { id: parsed.data.paymentId },
      select: {
        id: true,
        orderId: true,
        provider: true,
        providerPaymentId: true,
        status: true,
      },
    });

    if (!prePayment) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    if (
      prePayment.status !== PaymentStatus.PAID &&
      prePayment.status !== PaymentStatus.PARTIALLY_REFUNDED
    ) {
      return NextResponse.json(
        { error: `Cannot refund a payment with status ${prePayment.status}` },
        { status: 400 }
      );
    }

    let rzpConfig: Awaited<ReturnType<typeof getRazorpayConfig>> | null = null;
    if (prePayment.provider === "RAZORPAY" && prePayment.providerPaymentId) {
      try {
        rzpConfig = await getRazorpayConfig();
      } catch (err) {
        if (!(err instanceof RazorpayConfigError)) {
          throw err;
        }
      }
    }

    const shouldInvokeRazorpay = Boolean(
      rzpConfig && prePayment.provider === "RAZORPAY" && prePayment.providerPaymentId
    );

    const txResult = await prisma.$transaction(async (tx) => {
      // Acquire row lock on payment so concurrent refunds serialize cleanly
      await tx.payment.update({
        where: { id: prePayment.id },
        data: { updatedAt: new Date() },
      });

      const lockedPayment = await tx.payment.findUnique({
        where: { id: prePayment.id },
        include: { refunds: true },
      });

      if (!lockedPayment) {
        throw new RefundValidationError("Payment record not found", 404);
      }

      if (
        lockedPayment.status !== PaymentStatus.PAID &&
        lockedPayment.status !== PaymentStatus.PARTIALLY_REFUNDED
      ) {
        throw new RefundValidationError(
          `Cannot refund a payment with status ${lockedPayment.status}`,
          400
        );
      }

      const alreadyRefunded = lockedPayment.refunds
        .filter((r) => r.status !== RefundStatus.FAILED)
        .reduce((sum, r) => sum + Number(r.amount), 0);

      if (alreadyRefunded + parsed.data.amount > Number(lockedPayment.amount) + 0.001) {
        throw new RefundValidationError(
          "Refund amount exceeds remaining captured payment balance",
          400
        );
      }

      const created = await tx.refund.create({
        data: {
          paymentId: lockedPayment.id,
          amount: parsed.data.amount,
          reason: parsed.data.reason,
          status: shouldInvokeRazorpay ? RefundStatus.PENDING : RefundStatus.PROCESSED,
        },
      });

      if (!shouldInvokeRazorpay) {
        const isFullRefund =
          alreadyRefunded + parsed.data.amount >= Number(lockedPayment.amount) - 0.001;
        const nextStatus = isFullRefund
          ? PaymentStatus.REFUNDED
          : PaymentStatus.PARTIALLY_REFUNDED;

        await tx.payment.update({
          where: { id: lockedPayment.id },
          data: { status: nextStatus },
        });

        await tx.order.update({
          where: { id: lockedPayment.orderId },
          data: { paymentStatus: nextStatus },
        });
      }

      return {
        refund: created,
        orderId: lockedPayment.orderId,
        paymentAmount: Number(lockedPayment.amount),
        providerPaymentId: lockedPayment.providerPaymentId,
        totalRefundedAfter: alreadyRefunded + parsed.data.amount,
      };
    });

    let finalRefund = txResult.refund;

    if (shouldInvokeRazorpay && rzpConfig && txResult.providerPaymentId) {
      try {
        const client = new Razorpay({
          key_id: rzpConfig.keyId,
          key_secret: rzpConfig.keySecret,
        });
        const rzpRefund = await client.payments.refund(txResult.providerPaymentId, {
          amount: Math.round(parsed.data.amount * 100),
          notes: {
            reason: parsed.data.reason,
            refundId: txResult.refund.id,
          },
        });

        finalRefund = await prisma.$transaction(async (tx) => {
          const processed = await tx.refund.update({
            where: { id: txResult.refund.id },
            data: {
              status: RefundStatus.PROCESSED,
              providerRefundId: rzpRefund.id ?? null,
            },
          });

          const isFullRefund =
            txResult.totalRefundedAfter >= txResult.paymentAmount - 0.001;
          const nextStatus = isFullRefund
            ? PaymentStatus.REFUNDED
            : PaymentStatus.PARTIALLY_REFUNDED;

          await tx.payment.update({
            where: { id: prePayment.id },
            data: { status: nextStatus },
          });

          await tx.order.update({
            where: { id: txResult.orderId },
            data: { paymentStatus: nextStatus },
          });

          return processed;
        });
      } catch (rzpErr) {
        await prisma.refund
          .update({
            where: { id: txResult.refund.id },
            data: { status: RefundStatus.FAILED },
          })
          .catch(() => undefined);

        const message =
          rzpErr instanceof Error && rzpErr.message
            ? `Razorpay refund failed: ${rzpErr.message}`
            : "Razorpay refund request failed";
        return NextResponse.json({ error: message }, { status: 502 });
      }
    }

    await recordAuditLog({
      actorId: user.id,
      action: "ISSUE_REFUND",
      entityType: "Payment",
      entityId: prePayment.id,
      payload: {
        refundId: finalRefund.id,
        providerRefundId: finalRefund.providerRefundId ?? null,
        amount: parsed.data.amount,
        reason: parsed.data.reason,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ refund: finalRefund }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof RefundValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}
