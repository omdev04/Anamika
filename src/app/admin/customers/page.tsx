import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { CustomersClient, type CustomerRow } from "./CustomersClient";

export default async function AdminCustomersPage() {
  const ctx = await getAdminPageContext("/admin/customers", "orders:read");

  let rows: CustomerRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const customers = await prisma.customer.findMany({
        where: { archivedAt: null },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          gstin: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
      });
      rows = customers.map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        gstin: c.gstin,
        orderCount: c._count.orders,
        createdAt: c.createdAt.toISOString(),
      }));
    } catch {
      rows = [];
    }
  }

  return (
    <AdminShell
      title="Customers Directory"
      subtitle="Registered medical professionals and institutional buyers"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <CustomersClient rows={rows} />
    </AdminShell>
  );
}
