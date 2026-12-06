import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { OrdersClient, type AdminOrderRow } from "./OrdersClient";

export default async function AdminOrdersPage() {
  const ctx = await getAdminPageContext("/admin/orders", "orders:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "orders:write") : false;

  let initialOrders: AdminOrderRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const rows = await prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          customer: { select: { name: true, email: true } },
          items: { select: { isCustomised: true } },
        },
      });
      initialOrders = rows.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customer?.name ?? o.guestEmail ?? "Guest",
        customerEmail: o.customer?.email ?? o.guestEmail ?? "",
        orderStatus: o.orderStatus,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        grandTotal: Number(o.grandTotal),
        itemCount: o.items.length,
        hasCustomisation: o.items.some((i) => i.isCustomised),
        createdAt: o.createdAt.toISOString(),
      }));
    } catch {
      initialOrders = [];
    }
  }

  return (
    <AdminShell
      title="Orders & Fulfillment"
      subtitle="Review orders, customisation snapshots, and advance fulfillment states"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <OrdersClient initialOrders={initialOrders} canWrite={canWrite} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
