import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { CategoriesClient, type CategoryRow } from "./CategoriesClient";

export default async function AdminCategoriesPage() {
  const ctx = await getAdminPageContext("/admin/categories", "catalogue:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "catalogue:write") : false;

  let initialRows: CategoryRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [categories, professions] = await Promise.all([
        prisma.category.findMany({
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: { _count: { select: { products: true } } },
        }),
        prisma.profession.findMany({
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          include: { _count: { select: { products: true } } },
        }),
      ]);
      initialRows = [
        ...categories.map((c) => ({
          id: c.id,
          kind: "CATEGORY" as const,
          name: c.name,
          slug: c.slug,
          imageUrl: c.imageUrl ?? null,
          status: c.status,
          productCount: c._count.products,
          archivedAt: c.archivedAt?.toISOString() ?? null,
        })),
        ...professions.map((p) => ({
          id: p.id,
          kind: "PROFESSION" as const,
          name: p.name,
          slug: p.slug,
          imageUrl: p.imageUrl ?? null,
          status: p.status,
          productCount: p._count.products,
          archivedAt: null,
        })),
      ];
    } catch {
      initialRows = [];
    }
  }

  return (
    <AdminShell
      title="Categories & Professions"
      subtitle="Organise medical apparel collections and profession landing groups"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <CategoriesClient initialRows={initialRows} canWrite={canWrite} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
