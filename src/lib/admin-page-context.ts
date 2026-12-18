import { redirect } from "next/navigation";
import { hasPermission, type PermissionCode, type SessionUser } from "@/modules/auth/rbac";
import { getSessionUser } from "@/modules/auth/session";
import { getPublishedThemeAndBranding, type StoreBrandingData } from "@/modules/branding/service";

export interface AdminPageContext {
  user: SessionUser | null;
  dbOffline: boolean;
  authorized: boolean;
  branding: StoreBrandingData;
}

/**
 * Resolves the authenticated admin user and branding context for /admin/* server pages.
 * - If DB is online and the visitor is unauthenticated (or a customer), redirects to /admin/login.
 * - If DB is unavailable (build time / offline test environment), gracefully sets dbOffline=true
 *   so the responsive admin shell renders without crashing.
 */
export async function getAdminPageContext(
  currentPath: string,
  requiredPermission?: PermissionCode
): Promise<AdminPageContext> {
  if (!process.env.DATABASE_URL) {
    const { branding } = await getPublishedThemeAndBranding();
    return {
      user: null,
      dbOffline: true,
      authorized: false,
      branding,
    };
  }

  const [{ branding }, sessionResult] = await Promise.all([
    getPublishedThemeAndBranding(),
    getSessionUser()
      .then((resolved) => ({ user: resolved, dbOffline: false }))
      .catch(() => ({ user: null as SessionUser | null, dbOffline: true })),
  ]);

  const { user, dbOffline } = sessionResult;

  if (dbOffline) {
    return {
      user: null,
      dbOffline: true,
      authorized: false,
      branding,
    };
  }

  if (!user || user.type !== "USER") {
    const safeNext = currentPath.startsWith("/admin") ? currentPath : "/admin";
    redirect(`/admin/login?next=${encodeURIComponent(safeNext)}`);
  }

  const authorized = requiredPermission ? hasPermission(user, requiredPermission) : true;

  return {
    user,
    dbOffline: false,
    authorized,
    branding,
  };
}
