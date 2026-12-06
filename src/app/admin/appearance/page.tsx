import { AdminShell } from "@/components/admin/AdminShell";
import { AppearanceEditor } from "@/components/admin/AppearanceEditor";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { hasPermission } from "@/modules/auth/rbac";
import {
  createDefaultBrandingWorkspace,
  getAdminBrandingWorkspace,
} from "@/modules/branding/admin-service";

export default async function AdminAppearancePage() {
  const ctx = await getAdminPageContext("/admin/appearance", "branding:read");
  let workspace = createDefaultBrandingWorkspace();
  if (!ctx.dbOffline && ctx.authorized) {
    workspace = await getAdminBrandingWorkspace();
  }
  const canWrite = ctx.user ? hasPermission(ctx.user, "branding:write") : false;

  return (
    <AdminShell
      title="Appearance & Branding"
      subtitle="Section 20 theme tokens, logo/favicon assets, WCAG contrast check, and live publish"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <AppearanceEditor
        initialWorkspace={workspace}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
