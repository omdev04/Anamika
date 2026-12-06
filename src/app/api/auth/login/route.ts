import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { extractUserRolesAndPermissions } from "@/modules/auth/rbac";
import {
  createSession,
  getClientIp,
  getSessionCookieOptions,
} from "@/modules/auth/session";

const LOGIN_RATE_LIMIT = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Valid email is required")
    .max(255)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required").max(256),
  scope: z.enum(["admin", "customer", "auto"]).optional().default("auto"),
});

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(`auth:login:${ip}`, LOGIN_RATE_LIMIT, LOGIN_WINDOW_MS);

  if (!rateLimit.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid login payload" },
      { status: 400 }
    );
  }

  const { email, password, scope } = parsed.data;
  const userAgent = req.headers.get("user-agent") ?? undefined;

  if (scope === "admin" || scope === "auto") {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        passwordHash: true,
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
                      select: { code: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (user) {
      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
      }

      if (user.status !== "ACTIVE" || user.archivedAt !== null) {
        return NextResponse.json(
          { error: "Account is inactive or suspended" },
          { status: 403 }
        );
      }

      const { roles, permissions } = extractUserRolesAndPermissions(user.roles ?? []);
      const { rawToken, expiresAt } = await createSession(
        { userId: user.id },
        { ipAddress: ip, userAgent }
      );

      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      const res = NextResponse.json(
        {
          user: {
            id: user.id,
            type: "USER" as const,
            email: user.email,
            name: user.name,
            phone: user.phone ?? null,
            roles,
            permissions,
          },
        },
        { status: 200 }
      );

      res.cookies.set({
        ...getSessionCookieOptions(expiresAt, req),
        value: rawToken,
      });
      return res;
    }

    if (scope === "admin") {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
  }

  const customer = await prisma.customer.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      passwordHash: true,
      archivedAt: true,
    },
  });

  if (!customer || !customer.passwordHash) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const validCustomerPassword = await verifyPassword(password, customer.passwordHash);
  if (!validCustomerPassword) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  if (customer.archivedAt !== null) {
    return NextResponse.json({ error: "Account is archived" }, { status: 403 });
  }

  const { rawToken, expiresAt } = await createSession(
    { customerId: customer.id },
    { ipAddress: ip, userAgent }
  );

  const res = NextResponse.json(
    {
      user: {
        id: customer.id,
        type: "CUSTOMER" as const,
        email: customer.email,
        name: customer.name,
        phone: customer.phone ?? null,
        roles: [],
        permissions: [],
      },
    },
    { status: 200 }
  );

  res.cookies.set({
    ...getSessionCookieOptions(expiresAt, req),
    value: rawToken,
  });
  return res;
}
