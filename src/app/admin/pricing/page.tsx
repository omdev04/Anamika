import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { PricingClient, type CouponRow, type PriceRuleRow } from "./PricingClient";

export default async function AdminPricingPage() {
  const ctx = await getAdminPageContext("/admin/pricing", "catalogue:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "catalogue:write") : false;

  let coupons: CouponRow[] = [];
  let rules: PriceRuleRow[] = [];

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [cRows, rRows] = await Promise.all([
        prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
        prisma.priceRule.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
      ]);
      coupons = cRows.map((c) => ({
        id: c.id,
        code: c.code,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        usedCount: c.usedCount,
        status: c.status,
      }));
      rules = rRows.map((r) => ({
        id: r.id,
        name: r.name,
        minQuantity: r.minQuantity,
        discountType: r.discountType,
        discountValue: Number(r.discountValue),
        isActive: r.isActive,
      }));
    } catch {
      coupons = [];
      rules = [];
    }
  }

  return (
    <AdminShell
      title="Pricing & Coupons"
      subtitle="Manage promo codes and institutional quantity discount rules"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <PricingClient
        initialCoupons={coupons}
        initialRules={rules}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
