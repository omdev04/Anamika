export const ALL_ROLES = [
  "OWNER",
  "STORE_MANAGER",
  "ORDER_OPERATOR",
  "CATALOGUE_MANAGER",
  "BRANDING_MANAGER",
  "READ_ONLY_ANALYST",
] as const;

export type RoleCode = (typeof ALL_ROLES)[number];

export const ALL_PERMISSIONS = [
  "dashboard:read",
  "catalogue:read",
  "catalogue:write",
  "products:read",
  "products:write",
  "attributes:write",
  "inventory:read",
  "inventory:write",
  "orders:read",
  "orders:write",
  "shipping:write",
  "payments:read",
  "payments:refund",
  "enquiries:read",
  "enquiries:write",
  "cms:write",
  "branding:read",
  "branding:write",
  "settings:read",
  "settings:write",
  "credentials:write",
  "rbac:manage",
  "users:write",
  "reports:read",
] as const;

export type PermissionCode = (typeof ALL_PERMISSIONS)[number];

export type PrincipalType = "USER" | "CUSTOMER";

export interface SessionUser {
  id: string;
  sessionId: string;
  type: PrincipalType;
  email: string;
  name: string;
  phone: string | null;
  roles: RoleCode[];
  permissions: PermissionCode[];
}

export class AuthError extends Error {
  readonly statusCode = 401;

  constructor(message = "Authentication required") {
    super(message);
    this.name = "AuthError";
  }
}

export class ForbiddenError extends Error {
  readonly statusCode = 403;

  constructor(message = "Forbidden: insufficient permissions") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export const ROLE_PERMISSIONS: Record<RoleCode, PermissionCode[]> = {
  OWNER: [...ALL_PERMISSIONS],
  STORE_MANAGER: [
    "dashboard:read",
    "catalogue:read",
    "catalogue:write",
    "products:read",
    "products:write",
    "attributes:write",
    "inventory:read",
    "inventory:write",
    "orders:read",
    "orders:write",
    "shipping:write",
    "payments:read",
    "enquiries:read",
    "enquiries:write",
    "cms:write",
    "branding:read",
    "reports:read",
  ],
  ORDER_OPERATOR: [
    "dashboard:read",
    "orders:read",
    "orders:write",
    "shipping:write",
    "inventory:read",
  ],
  CATALOGUE_MANAGER: [
    "dashboard:read",
    "catalogue:read",
    "catalogue:write",
    "products:read",
    "products:write",
    "attributes:write",
    "inventory:read",
    "inventory:write",
  ],
  BRANDING_MANAGER: [
    "dashboard:read",
    "branding:read",
    "branding:write",
    "cms:write",
  ],
  READ_ONLY_ANALYST: [
    "dashboard:read",
    "catalogue:read",
    "products:read",
    "inventory:read",
    "orders:read",
    "payments:read",
    "enquiries:read",
    "branding:read",
    "reports:read",
  ],
};

const PERMISSION_ALIASES: Partial<Record<PermissionCode, PermissionCode[]>> = {
  "catalogue:read": ["products:read"],
  "products:read": ["catalogue:read"],
  "catalogue:write": ["products:write", "attributes:write"],
  "products:write": ["catalogue:write"],
  "attributes:write": ["catalogue:write"],
  "settings:write": ["credentials:write"],
  "credentials:write": ["settings:write"],
  "rbac:manage": ["users:write"],
  "users:write": ["rbac:manage"],
};

const ROLE_SET = new Set<string>(ALL_ROLES);
const PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

export function isRoleCode(value: string): value is RoleCode {
  return ROLE_SET.has(value);
}

export function isPermissionCode(value: string): value is PermissionCode {
  return PERMISSION_SET.has(value);
}

/**
 * Resolves effective permissions from assigned roles and database role_permissions.
 */
export function resolvePermissions(
  roles: RoleCode[],
  dbPermissions: string[] = []
): PermissionCode[] {
  const granted = new Set<PermissionCode>();

  for (const role of roles) {
    for (const perm of ROLE_PERMISSIONS[role] ?? []) {
      granted.add(perm);
    }
  }

  for (const rawPerm of dbPermissions) {
    if (isPermissionCode(rawPerm)) {
      granted.add(rawPerm);
      for (const alias of PERMISSION_ALIASES[rawPerm] ?? []) {
        granted.add(alias);
      }
    }
  }

  return Array.from(granted);
}

export interface UserRoleJoinRecord {
  role?: {
    code?: string | null;
    permissions?: Array<{
      permission?: {
        code?: string | null;
      } | null;
    }>;
  } | null;
}

export function extractUserRolesAndPermissions(
  userRoles: UserRoleJoinRecord[] = []
): { roles: RoleCode[]; permissions: PermissionCode[] } {
  const roles: RoleCode[] = [];
  const dbPermCodes: string[] = [];

  for (const userRole of userRoles) {
    const roleCode = userRole.role?.code;
    if (roleCode && isRoleCode(roleCode) && !roles.includes(roleCode)) {
      roles.push(roleCode);
    }
    for (const rp of userRole.role?.permissions ?? []) {
      if (rp.permission?.code) {
        dbPermCodes.push(rp.permission.code);
      }
    }
  }

  return {
    roles,
    permissions: resolvePermissions(roles, dbPermCodes),
  };
}

export function hasPermission(user: SessionUser, permission: PermissionCode): boolean {
  if (user.type !== "USER") {
    return false;
  }

  if (user.permissions.includes(permission)) {
    return true;
  }

  const aliases = PERMISSION_ALIASES[permission] ?? [];
  return aliases.some((alias) => user.permissions.includes(alias));
}

export function requireRole(user: SessionUser, allowedRoles: RoleCode[]): void {
  if (user.type !== "USER" || !user.roles.some((role) => allowedRoles.includes(role))) {
    throw new ForbiddenError("Insufficient role permissions");
  }
}

export function requirePermission(user: SessionUser, permission: PermissionCode): void {
  if (!hasPermission(user, permission)) {
    throw new ForbiddenError(`Missing required permission: ${permission}`);
  }
}
