import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { listAdminProducts } from "@/modules/catalogue/service";
import { ProductsClient, type AdminProductRow, type TaxonomyOption } from "./ProductsClient";

export default async function AdminProductsPage() {
  const ctx = await getAdminPageContext("/admin/products", "products:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "products:write") : false;

  let initialProducts: AdminProductRow[] = [];
  let categories: TaxonomyOption[] = [];
  let professions: TaxonomyOption[] = [];

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [res, catRows, profRows] = await Promise.all([
        listAdminProducts({ includeArchived: true, page: 1, pageSize: 50 }),
        prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
        prisma.profession.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
      ]);
      categories = catRows;
      professions = profRows;
      initialProducts = res.items.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription ?? null,
        description: p.description ?? null,
        fabricDetails: p.fabricDetails ?? null,
        careInstructions: p.careInstructions ?? null,
        hsnCode: p.hsnCode ?? null,
        basePrice: Number(p.basePrice),
        compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
        gstRate: Number(p.gstRate),
        status: p.status,
        variantCount: p._count.variants,
        isCustomisable: p.isCustomisable,
        codAllowed: p.codAllowed,
        isFeatured: p.isFeatured,
        archivedAt: p.archivedAt?.toISOString() ?? null,
      }));
    } catch {
      initialProducts = [];
    }
  }

  return (
    <AdminShell
      title="Products & Variants"
      subtitle="Catalogue management, pricing, HSN/GST tax metadata, and safe soft-archiving"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <ProductsClient
        initialProducts={initialProducts}
        categories={categories}
        professions={professions}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
