import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { hasPermission } from "@/modules/auth/rbac";
import { listAdminProducts } from "@/modules/catalogue/service";
import { ProductsClient, type AdminProductRow } from "./ProductsClient";

export default async function AdminProductsPage() {
  const ctx = await getAdminPageContext("/admin/products", "products:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "products:write") : false;

  let initialProducts: AdminProductRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const res = await listAdminProducts({ includeArchived: true, page: 1, pageSize: 50 });
      initialProducts = res.items.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        basePrice: Number(p.basePrice),
        status: p.status,
        variantCount: p._count.variants,
        isCustomisable: p.isCustomisable,
        codAllowed: p.codAllowed,
        archivedAt: p.archivedAt?.toISOString() ?? null,
      }));
    } catch {
      initialProducts = [];
    }
  }

  return (
    <AdminShell
      title="Products & Variants"
      subtitle="Catalogue management, HSN/GST metadata, and safe soft-archiving"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <ProductsClient
        initialProducts={initialProducts}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
