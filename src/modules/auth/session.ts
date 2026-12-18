import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  AuthError,
  ForbiddenError,
  extractUserRolesAndPermissions,
  type SessionUser,
} from "./rbac";

export { AuthError, ForbiddenError };

export const SESSION_COOKIE_NAME = "anamika_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SESSION_CACHE_TTL_MS = 15_000; // 15s L1 cache for fast navigation
const MAX_SESSION_CACHE_ENTRIES = 500;

interface CachedSessionEntry {
  user: SessionUser | null;
  expiresAt: number;
}

const globalForSessionCache = globalThis as unknown as {
  __anamikaSessionCache?: Map<string, CachedSessionEntry>;
};
const sessionCache = globalForSessionCache.__anamikaSessionCache ?? new Map<string, CachedSessionEntry>();
globalForSessionCache.__anamikaSessionCache = sessionCache;

function isSessionCacheEnabled(): boolean {
  return !process.env.VITEST && process.env.NODE_ENV !== "test";
}

function getCachedSession(tokenHash: string): SessionUser | null | undefined {
  if (!isSessionCacheEnabled()) return undefined;
  const entry = sessionCache.get(tokenHash);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    sessionCache.delete(tokenHash);
    return undefined;
  }
  return entry.user;
}

function setCachedSession(tokenHash: string, user: SessionUser | null): void {
  if (!isSessionCacheEnabled()) return;
  if (sessionCache.size >= MAX_SESSION_CACHE_ENTRIES) {
    const oldest = sessionCache.keys().next().value;
    if (oldest !== undefined) sessionCache.delete(oldest);
  }
  sessionCache.set(tokenHash, {
    user,
    expiresAt: Date.now() + SESSION_CACHE_TTL_MS,
  });
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }

  const segments = cookieHeader.split(";");
  for (const segment of segments) {
    const eqIndex = segment.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = segment.slice(0, eqIndex).trim();
    if (key !== name) {
      continue;
    }
    const rawValue = segment.slice(eqIndex + 1).trim();
    if (!rawValue) {
      return null;
    }
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  return null;
}

export async function readSessionToken(req?: Request): Promise<string | null> {
  if (req) {
    return extractCookieValue(req.headers.get("cookie"), SESSION_COOKIE_NAME);
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export function shouldUseSecureCookie(req?: Request): boolean {
  const forwardedProto = req?.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto === "https") {
    return true;
  }

  if (req?.url.startsWith("https://")) {
    return true;
  }

  const appUrl = process.env.APP_URL?.trim() ?? "";
  if (appUrl.startsWith("https://")) {
    return true;
  }

  if (process.env.NODE_ENV === "production") {
    const isLocalhost =
      appUrl.startsWith("http://localhost") ||
      appUrl.startsWith("http://127.0.0.1") ||
      (req?.url.startsWith("http://localhost") ?? false) ||
      (req?.url.startsWith("http://127.0.0.1") ?? false);
    return !isLocalhost;
  }

  return false;
}

export function getSessionCookieOptions(expiresAt: Date, req?: Request) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(req),
    path: "/",
    expires: expiresAt,
  };
}

export function getClearSessionCookieOptions(req?: Request) {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

export type SessionPrincipalInput =
  | string
  | {
      userId?: string;
      customerId?: string;
    };

export async function createSession(
  principal: SessionPrincipalInput,
  meta?: { ipAddress?: string; userAgent?: string; ttlMs?: number }
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + (meta?.ttlMs ?? SESSION_TTL_MS));

  const userId = typeof principal === "string" ? principal : principal.userId ?? null;
  const customerId = typeof principal === "string" ? null : principal.customerId ?? null;

  if (!userId && !customerId) {
    throw new Error("createSession requires a userId or customerId");
  }

  await prisma.session.create({
    data: {
      userId,
      customerId,
      tokenHash,
      ipAddress: meta?.ipAddress?.slice(0, 255) ?? null,
      userAgent: meta?.userAgent?.slice(0, 500) ?? null,
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export async function getSessionUser(req?: Request): Promise<SessionUser | null> {
  const rawToken = await readSessionToken(req);
  if (!rawToken) {
    return null;
  }

  const tokenHash = hashToken(rawToken);
  const cached = getCachedSession(tokenHash);
  if (cached !== undefined) {
    return cached;
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          status: true,
          archivedAt: true,
          roles: {
            select: {
              role: {
                select: {
                  code: true,
                  permissions: {
                    select: {
                      permission: {
                        select: {
                          code: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      customer: {
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          archivedAt: true,
        },
      },
    },
  });

  if (!session) {
    setCachedSession(tokenHash, null);
    return null;
  }

  if (session.revokedAt !== null || session.expiresAt.getTime() <= Date.now()) {
    setCachedSession(tokenHash, null);
    return null;
  }

  if (session.user) {
    const u = session.user;
    const isDeactivated =
      (u as { isActive?: boolean }).isActive === false ||
      u.status !== "ACTIVE" ||
      u.archivedAt !== null;

    if (isDeactivated) {
      setCachedSession(tokenHash, null);
      return null;
    }

    const { roles, permissions } = extractUserRolesAndPermissions(u.roles ?? []);

    const sessionUser: SessionUser = {
      id: u.id,
      sessionId: session.id,
      type: "USER",
      email: u.email,
      name: u.name,
      phone: u.phone ?? null,
      roles,
      permissions,
    };
    setCachedSession(tokenHash, sessionUser);
    return sessionUser;
  }

  if (session.customer) {
    const c = session.customer;
    if (c.archivedAt !== null) {
      setCachedSession(tokenHash, null);
      return null;
    }

    const sessionUser: SessionUser = {
      id: c.id,
      sessionId: session.id,
      type: "CUSTOMER",
      email: c.email,
      name: c.name,
      phone: c.phone ?? null,
      roles: [],
      permissions: [],
    };
    setCachedSession(tokenHash, sessionUser);
    return sessionUser;
  }

  setCachedSession(tokenHash, null);
  return null;
}

export async function revokeSession(rawToken: string): Promise<void> {
  if (!rawToken) {
    return;
  }

  const tokenHash = hashToken(rawToken);
  sessionCache.delete(tokenHash);
  await prisma.session.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requireAuth(req?: Request): Promise<SessionUser> {
  const user = await getSessionUser(req);
  if (!user) {
    throw new AuthError("Authentication required");
  }
  return user;
}

export function authErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
  return null;
}
