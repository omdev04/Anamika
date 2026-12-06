import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { UsersClient, type StaffUserRow } from "./UsersClient";

export default async function AdminUsersPage() {
  const ctx = await getAdminPageContext("/admin/users", "rbac:manage");
  const canWrite = ctx.user ? hasPermission(ctx.user, "users:write") : false;

  let users: StaffUserRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const rows = await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          archivedAt: true,
          roles: {
            select: { role: { select: { code: true } } },
          },
        },
      });
      users = rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.status,
        archivedAt: u.archivedAt?.toISOString() ?? null,
        roles: u.roles.map((r) => r.role.code),
      }));
    } catch {
      users = [];
    }
  }

  return (
    <AdminShell
      title="Users & RBAC"
      subtitle="Manage staff accounts across the 6 RBAC roles with safe soft-archiving"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <UsersClient initialUsers={users} canWrite={canWrite} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
