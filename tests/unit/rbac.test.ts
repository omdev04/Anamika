import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    session: {
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    customer: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    passwordResetToken: {
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

import { hashPassword } from "@/lib/crypto";
import { resetRateLimitStore } from "@/lib/rate-limit";
import {
  AuthError,
  ForbiddenError,
  ROLE_PERMISSIONS,
  requirePermission,
  requireRole,
  type PermissionCode,
  type RoleCode,
  type SessionUser,
} from "@/modules/auth/rbac";
import {
  SESSION_COOKIE_NAME,
  authErrorResponse,
  createSession,
  getSessionUser,
  requireAuth,
  revokeSession,
} from "@/modules/auth/session";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as resetPasswordPost } from "@/app/api/auth/reset-password/route";
import { GET as meGet } from "@/app/api/auth/me/route";

function sha256Hex(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function makeSessionUser(roles: RoleCode[], permissions?: PermissionCode[]): SessionUser {
  const effectivePermissions =
    permissions ?? Array.from(new Set(roles.flatMap((role) => ROLE_PERMISSIONS[role])));
  return {
    id: "user_1",
    sessionId: "sess_1",
    type: "USER",
    email: "staff@anamikagarments.in",
    name: "Staff User",
    phone: null,
    roles,
    permissions: effectivePermissions,
  };
}

describe("RBAC matrix & guards", () => {
  it("grants READ_ONLY_ANALYST dashboard:read and reports:read while denying write permissions", () => {
    const analyst = makeSessionUser(["READ_ONLY_ANALYST"]);

    expect(() => requirePermission(analyst, "dashboard:read")).not.toThrow();
    expect(() => requirePermission(analyst, "reports:read")).not.toThrow();

    expect(() => requirePermission(analyst, "products:write")).toThrow(ForbiddenError);
    expect(() => requirePermission(analyst, "branding:write")).toThrow(ForbiddenError);
    expect(() => requirePermission(analyst, "credentials:write")).toThrow(ForbiddenError);
  });

  it("grants BRANDING_MANAGER branding:write while denying credentials:write and orders:write", () => {
    const brandingManager = makeSessionUser(["BRANDING_MANAGER"]);

    expect(() => requirePermission(brandingManager, "branding:write")).not.toThrow();
    expect(() => requirePermission(brandingManager, "credentials:write")).toThrow(ForbiddenError);
    expect(() => requirePermission(brandingManager, "orders:write")).toThrow(ForbiddenError);
  });

  it("grants OWNER all permissions including credentials:write and users:write", () => {
    const owner = makeSessionUser(["OWNER"]);

    expect(ROLE_PERMISSIONS.OWNER).toContain("credentials:write");
    expect(ROLE_PERMISSIONS.OWNER).toContain("users:write");
    expect(ROLE_PERMISSIONS.OWNER).toContain("products:write");
    expect(ROLE_PERMISSIONS.OWNER).toContain("branding:write");

    for (const perm of ROLE_PERMISSIONS.OWNER) {
      expect(() => requirePermission(owner, perm)).not.toThrow();
    }
  });

  it("enforces requireRole across the 6 system roles and rejects customer sessions", () => {
    const operator = makeSessionUser(["ORDER_OPERATOR"]);
    expect(() => requireRole(operator, ["OWNER", "ORDER_OPERATOR"])).not.toThrow();
    expect(() => requireRole(operator, ["OWNER", "BRANDING_MANAGER"])).toThrow(ForbiddenError);

    const customer: SessionUser = {
      id: "cust_1",
      sessionId: "sess_c1",
      type: "CUSTOMER",
      email: "doctor@hospital.in",
      name: "Dr. Rao",
      phone: null,
      roles: [],
      permissions: [],
    };
    expect(() => requireRole(customer, ["READ_ONLY_ANALYST"])).toThrow(ForbiddenError);
    expect(() => requirePermission(customer, "dashboard:read")).toThrow(ForbiddenError);
  });
});

describe("Session lifecycle & getSessionUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  it("returns null for missing cookie, expired session, or revoked session", async () => {
    // 1. Missing cookie
    const reqNoCookie = new Request("http://localhost:3000/api/auth/me");
    await expect(getSessionUser(reqNoCookie)).resolves.toBeNull();
    expect(mockPrisma.session.findUnique).not.toHaveBeenCalled();

    // 2. Expired session
    const rawExpired = "expired-token-value";
    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: "sess_exp",
      tokenHash: sha256Hex(rawExpired),
      revokedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
      user: {
        id: "user_1",
        email: "owner@anamikagarments.in",
        name: "Owner",
        phone: null,
        status: "ACTIVE",
        archivedAt: null,
        roles: [{ role: { code: "OWNER", permissions: [] } }],
      },
      customer: null,
    });
    const reqExpired = new Request("http://localhost:3000/api/auth/me", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${rawExpired}` },
    });
    await expect(getSessionUser(reqExpired)).resolves.toBeNull();

    // 3. Revoked session
    const rawRevoked = "revoked-token-value";
    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: "sess_rev",
      tokenHash: sha256Hex(rawRevoked),
      revokedAt: new Date(Date.now() - 1_000),
      expiresAt: new Date(Date.now() + 60 * 60_000),
      user: {
        id: "user_1",
        email: "owner@anamikagarments.in",
        name: "Owner",
        phone: null,
        status: "ACTIVE",
        archivedAt: null,
        roles: [{ role: { code: "OWNER", permissions: [] } }],
      },
      customer: null,
    });
    const reqRevoked = new Request("http://localhost:3000/api/auth/me", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${rawRevoked}` },
    });
    await expect(getSessionUser(reqRevoked)).resolves.toBeNull();
    await expect(requireAuth(reqRevoked)).rejects.toBeInstanceOf(AuthError);
  });

  it("returns null for inactive or archived user sessions", async () => {
    const rawToken = "inactive-user-token";
    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: "sess_inact",
      tokenHash: sha256Hex(rawToken),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60 * 60_000),
      user: {
        id: "user_2",
        email: "former@anamikagarments.in",
        name: "Former Staff",
        phone: null,
        status: "INACTIVE",
        archivedAt: null,
        roles: [{ role: { code: "ORDER_OPERATOR", permissions: [] } }],
      },
      customer: null,
    });

    const req = new Request("http://localhost:3000/api/auth/me", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${rawToken}` },
    });
    await expect(getSessionUser(req)).resolves.toBeNull();
  });

  it("creates hashed DB sessions, resolves active users, and revokes sessions", async () => {
    mockPrisma.session.create.mockResolvedValueOnce({ id: "sess_new" });
    const created = await createSession("user_1", {
      ipAddress: "127.0.0.1",
      userAgent: "Vitest",
    });

    expect(created.rawToken).toMatch(/^[0-9a-f]{64}$/);
    expect(created.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(mockPrisma.session.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user_1",
          tokenHash: sha256Hex(created.rawToken),
          ipAddress: "127.0.0.1",
          userAgent: "Vitest",
        }),
      })
    );

    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: "sess_new",
      tokenHash: sha256Hex(created.rawToken),
      revokedAt: null,
      expiresAt: created.expiresAt,
      user: {
        id: "user_1",
        email: "owner@anamikagarments.in",
        name: "Anamika Owner",
        phone: null,
        status: "ACTIVE",
        archivedAt: null,
        roles: [{ role: { code: "OWNER", permissions: [] } }],
      },
      customer: null,
    });

    const req = new Request("http://localhost:3000/api/auth/me", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${created.rawToken}` },
    });
    const sessionUser = await requireAuth(req);
    expect(sessionUser.id).toBe("user_1");
    expect(sessionUser.roles).toEqual(["OWNER"]);
    expect(sessionUser.permissions).toContain("credentials:write");

    mockPrisma.session.updateMany.mockResolvedValueOnce({ count: 1 });
    await revokeSession(created.rawToken);
    expect(mockPrisma.session.updateMany).toHaveBeenCalledWith({
      where: { tokenHash: sha256Hex(created.rawToken), revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });
});

describe("Auth API routes & rate limiting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs in valid user, sets HttpOnly SameSite=Lax cookie, and enforces login rate limit (429)", async () => {
    const passwordHash = await hashPassword("ValidPass!2026");
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "user_owner",
      email: "owner@anamikagarments.in",
      name: "Owner",
      phone: null,
      passwordHash,
      status: "ACTIVE",
      archivedAt: null,
      roles: [{ role: { code: "OWNER", permissions: [] } }],
    });
    mockPrisma.user.update.mockResolvedValue({});
    mockPrisma.session.create.mockResolvedValue({ id: "sess_1" });

    const okRes = await loginPost(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.1.1.1" },
        body: JSON.stringify({ email: "owner@anamikagarments.in", password: "ValidPass!2026" }),
      })
    );
    expect(okRes.status).toBe(200);
    const setCookie = okRes.headers.get("set-cookie") || "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");

    // Exhaust remaining 9 of 10 allowed attempts from another IP with invalid password
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.customer.findUnique.mockResolvedValue(null);

    for (let i = 0; i < 10; i++) {
      const r = await loginPost(
        new Request("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "10.2.2.2" },
          body: JSON.stringify({ email: "unknown@example.com", password: "wrong" }),
        })
      );
      expect(r.status).toBe(401);
    }

    const rateLimited = await loginPost(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.2.2.2" },
        body: JSON.stringify({ email: "unknown@example.com", password: "wrong" }),
      })
    );
    expect(rateLimited.status).toBe(429);
  });

  it("registers a customer, returns /api/auth/me, and logs out", async () => {
    mockPrisma.customer.findUnique.mockResolvedValueOnce(null);
    mockPrisma.customer.create.mockResolvedValueOnce({
      id: "cust_1",
      email: "dr.mehta@clinic.in",
      name: "Dr. Mehta",
      phone: "9876543210",
    });
    mockPrisma.session.create.mockResolvedValueOnce({ id: "sess_c1" });

    const regRes = await registerPost(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.3.3.3" },
        body: JSON.stringify({
          name: "Dr. Mehta",
          email: "dr.mehta@clinic.in",
          password: "SecurePassword123",
          phone: "9876543210",
        }),
      })
    );
    expect(regRes.status).toBe(201);
    const cookieHeader = regRes.headers.get("set-cookie") || "";
    const tokenMatch = cookieHeader.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
    expect(tokenMatch).not.toBeNull();
    const rawToken = tokenMatch![1];

    // /api/auth/me unauthenticated -> 401
    const unauthMe = await meGet(new Request("http://localhost:3000/api/auth/me"));
    expect(unauthMe.status).toBe(401);

    // /api/auth/me authenticated -> 200
    mockPrisma.session.findUnique.mockResolvedValueOnce({
      id: "sess_c1",
      tokenHash: sha256Hex(rawToken),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60 * 60_000),
      user: null,
      customer: {
        id: "cust_1",
        email: "dr.mehta@clinic.in",
        name: "Dr. Mehta",
        phone: "9876543210",
        archivedAt: null,
      },
    });
    const authMe = await meGet(
      new Request("http://localhost:3000/api/auth/me", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${rawToken}` },
      })
    );
    expect(authMe.status).toBe(200);
    const meJson = await authMe.json();
    expect(meJson.user.id).toBe("cust_1");
    expect(meJson.user.type).toBe("CUSTOMER");

    // /api/auth/logout -> revokes session & clears cookie
    mockPrisma.session.updateMany.mockResolvedValueOnce({ count: 1 });
    const logoutRes = await logoutPost(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${rawToken}` },
      })
    );
    expect(logoutRes.status).toBe(200);
    expect(mockPrisma.session.updateMany).toHaveBeenCalledWith({
      where: { tokenHash: sha256Hex(rawToken), revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it("rate-limits /api/auth/reset-password after 5 attempts (429)", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.customer.findUnique.mockResolvedValue(null);

    for (let i = 0; i < 5; i++) {
      const res = await resetPasswordPost(
        new Request("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "10.4.4.4" },
          body: JSON.stringify({ email: "nobody@anamikagarments.in" }),
        })
      );
      expect(res.status).toBe(200);
    }

    const blocked = await resetPasswordPost(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.4.4.4" },
        body: JSON.stringify({ email: "nobody@anamikagarments.in" }),
      })
    );
    expect(blocked.status).toBe(429);
  });

  it("completes password reset with valid token and rejects expired tokens", async () => {
    const validToken = "a".repeat(32);
    mockPrisma.passwordResetToken.findUnique.mockResolvedValueOnce({
      id: "prt_1",
      userId: "user_1",
      customerId: null,
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    });

    const txMock = {
      passwordResetToken: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      user: { update: vi.fn().mockResolvedValue({}) },
      customer: { update: vi.fn() },
      session: { updateMany: vi.fn().mockResolvedValue({ count: 2 }) },
    };
    mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: typeof txMock) => Promise<unknown>) =>
      cb(txMock)
    );

    const okRes = await resetPasswordPost(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.5.5.5" },
        body: JSON.stringify({ token: validToken, newPassword: "NewStrongPassword!2026" }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(txMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_1" },
        data: { passwordHash: expect.stringMatching(/^scrypt:/) },
      })
    );
    expect(txMock.session.updateMany).toHaveBeenCalledWith({
      where: { userId: "user_1", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });

    // Expired token -> 400
    mockPrisma.passwordResetToken.findUnique.mockResolvedValueOnce({
      id: "prt_exp",
      userId: "user_1",
      customerId: null,
      expiresAt: new Date(Date.now() - 1_000),
      usedAt: null,
    });
    const expiredRes = await resetPasswordPost(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.5.5.5" },
        body: JSON.stringify({ token: validToken, newPassword: "NewStrongPassword!2026" }),
      })
    );
    expect(expiredRes.status).toBe(400);
  });

  it("rejects duplicate customer registration (409) and maps auth errors via authErrorResponse", async () => {
    mockPrisma.customer.findUnique.mockResolvedValueOnce({ id: "existing_cust" });
    const dupRes = await registerPost(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.6.6.6" },
        body: JSON.stringify({
          name: "Dr. Duplicate",
          email: "dup@clinic.in",
          password: "SecurePassword123",
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    expect(authErrorResponse(new AuthError("Nope"))?.status).toBe(401);
    expect(authErrorResponse(new ForbiddenError("Denied"))?.status).toBe(403);
    expect(authErrorResponse(new Error("Other"))).toBeNull();
  });
});
