import Link from "next/link";
import { ArrowRight, Boxes, Building2, Package, ShoppingBag } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";

export default async function AdminDashboardPage() {
  const ctx = await getAdminPageContext("/admin", "dashboard:read");

  let metrics = {
    totalOrders: 0,
    pendingFulfillment: 0,
    publishedProducts: 0,
    lowStockCount: 0,
    openEnquiries: 0,
    grossRevenue: 0,
  };
  let recentOrders: Array<{
    id: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    grandTotal: number;
    createdAt: string;
  }> = [];

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [aggRows, latestOrders] = await Promise.all([
        prisma.$queryRaw<
          Array<{
            totalOrders: bigint | number;
            pendingFulfillment: bigint | number;
            publishedProducts: bigint | number;
            lowStockCount: bigint | number;
            openEnquiries: bigint | number;
            grossRevenue: string | number | null;
          }>
        >`
          SELECT
            (SELECT COUNT(*) FROM \`orders\`) AS totalOrders,
            (SELECT COUNT(*) FROM \`orders\` WHERE \`orderStatus\` IN ('CONFIRMED', 'PROCESSING', 'READY_TO_SHIP')) AS pendingFulfillment,
            (SELECT COUNT(*) FROM \`products\` WHERE \`status\` = 'PUBLISHED' AND \`archivedAt\` IS NULL) AS publishedProducts,
            (
              SELECT COUNT(*)
              FROM \`inventory\` i
              INNER JOIN \`product_variants\` v ON v.\`id\` = i.\`variantId\`
              WHERE v.\`archivedAt\` IS NULL
                AND (i.\`quantityOnHand\` - i.\`reservedQuantity\`) <= i.\`lowStockThreshold\`
            ) AS lowStockCount,
            (SELECT COUNT(*) FROM \`bulk_enquiries\` WHERE \`status\` IN ('NEW', 'IN_REVIEW')) AS openEnquiries,
            (
              SELECT COALESCE(SUM(\`grandTotal\`), 0)
              FROM \`orders\`
              WHERE \`orderStatus\` != 'CANCELLED'
                AND \`paymentStatus\` IN ('PAID', 'PARTIALLY_REFUNDED')
            ) AS grossRevenue
        `,
        prisma.order.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            orderNumber: true,
            orderStatus: true,
            paymentStatus: true,
            grandTotal: true,
            createdAt: true,
          },
        }),
      ]);

      const agg = aggRows[0];
      metrics = {
        totalOrders: Number(agg?.totalOrders ?? 0),
        pendingFulfillment: Number(agg?.pendingFulfillment ?? 0),
        publishedProducts: Number(agg?.publishedProducts ?? 0),
        lowStockCount: Number(agg?.lowStockCount ?? 0),
        openEnquiries: Number(agg?.openEnquiries ?? 0),
        grossRevenue: Number(agg?.grossRevenue ?? 0),
      };
      recentOrders = latestOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        grandTotal: Number(o.grandTotal),
        createdAt: o.createdAt.toISOString(),
      }));
    } catch {
      // Keep default empty metrics on transient DB failure
    }
  }

  const cards = [
    {
      label: "Total Orders",
      value: String(metrics.totalOrders),
      sub: `${metrics.pendingFulfillment} awaiting dispatch`,
      href: "/admin/orders",
      icon: ShoppingBag,
    },
    {
      label: "Gross Revenue",
      value: `INR ${metrics.grossRevenue.toLocaleString("en-IN")}`,
      sub: "Paid & partially refunded orders",
      href: "/admin/reports",
      icon: Package,
    },
    {
      label: "Published Products",
      value: String(metrics.publishedProducts),
      sub: `${metrics.lowStockCount} low-stock variants`,
      href: "/admin/inventory",
      icon: Boxes,
    },
    {
      label: "Open Bulk Enquiries",
      value: String(metrics.openEnquiries),
      sub: "Institutional B2B leads",
      href: "/admin/bulk-enquiries",
      icon: Building2,
    },
  ];

  return (
    <AdminShell
      title="Operations Overview"
      subtitle="Live store metrics, fulfillment alerts, and quick module access"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="group rounded-2xl border border-brand-border bg-white p-5 shadow-xs transition hover:border-brand-secondary"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    {card.label}
                  </p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-mint text-brand-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 font-heading text-2xl font-bold text-brand-primary">
                  {card.value}
                </p>
                <p className="mt-1 flex items-center justify-between text-xs text-brand-muted">
                  <span>{card.sub}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </p>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-brand-border bg-white p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-brand-primary">Recent Orders</h2>
              <Link
                href="/admin/orders"
                className="inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-secondary hover:underline"
              >
                View all orders
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <p className="mt-4 text-sm text-brand-muted">No orders recorded yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-brand-border">
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                  >
                    <div>
                      <p className="font-mono font-semibold text-brand-primary">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-brand-muted">
                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-brand-primary">
                        INR {order.grandTotal.toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-brand-muted">
                        {order.orderStatus} • {order.paymentStatus}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-brand-border bg-white p-5 lg:col-span-5">
            <h2 className="font-heading text-base font-bold text-brand-primary">Quick Actions</h2>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              <Link
                href="/admin/products"
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-brand-border px-4 text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                <span>Manage Products & Variants</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin/appearance"
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-brand-border px-4 text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                <span>Appearance & Branding Editor</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin/reports"
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-brand-border px-4 text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                <span>Download Sales & GST CSV</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin/settings"
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-brand-border px-4 text-sm font-semibold text-brand-primary hover:bg-brand-mint"
              >
                <span>Razorpay & NimbusPost Keys</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
