import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { PaymentsClient, type PaymentRow } from "./PaymentsClient";

export default async function AdminPaymentsPage() {
  const ctx = await getAdminPageContext("/admin/payments", "payments:read");
  const canRefund = ctx.user ? hasPermission(ctx.user, "payments:refund") : false;

  let payments: PaymentRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const rows = await prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 150,
        include: { order: { select: { orderNumber: true } } },
      });
      payments = rows.map((p) => ({
        id: p.id,
        orderNumber: p.order.orderNumber,
        provider: p.provider,
        providerPaymentId: p.providerPaymentId,
        amount: Number(p.amount),
        status: p.status,
        createdAt: p.createdAt.toISOString(),
      }));
    } catch {
      payments = [];
    }
  }

  return (
    <AdminShell
      title="Payments & Refunds"
      subtitle="Razorpay transactions, COD payment status, and refund auditing"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <PaymentsClient
        initialPayments={payments}
        canRefund={canRefund}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
