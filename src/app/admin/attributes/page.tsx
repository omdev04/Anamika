import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { listAttributes } from "@/modules/attributes/service";
import { hasPermission } from "@/modules/auth/rbac";
import { AttributesClient, type AttributeItem } from "./AttributesClient";

export default async function AdminAttributesPage() {
  const ctx = await getAdminPageContext("/admin/attributes", "products:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "attributes:write") : false;

  let initialAttributes: AttributeItem[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const attrs = await listAttributes(false);
      initialAttributes = attrs.map((a) => ({
        id: a.id,
        name: a.name,
        slug: a.slug,
        type: a.type,
        values: a.values.map((v) => ({
          id: v.id,
          value: v.value,
          slug: v.slug,
          hexCode: v.hexCode,
          archivedAt: v.archivedAt?.toISOString() ?? null,
        })),
      }));
    } catch {
      initialAttributes = [];
    }
  }

  return (
    <AdminShell
      title="Attributes & Swatches"
      subtitle="Manage sizes, colour swatches, and fabric attributes for variant generation"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <AttributesClient
        initialAttributes={initialAttributes}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
