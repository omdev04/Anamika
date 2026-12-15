import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { hashPassword } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createSession,
  getClientIp,
  getSessionCookieOptions,
} from "@/modules/auth/session";
import { sendWelcomeEmail } from "@/modules/notifications/email";

const REGISTER_RATE_LIMIT = 10;
const REGISTER_WINDOW_MS = 15 * 60 * 1000;

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z
    .string()
    .trim()
    .email("Valid email is required")
    .max(255)
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required")
    .max(20)
    .optional()
    .or(z.literal("")),
});

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(
    `auth:register:${ip}`,
    REGISTER_RATE_LIMIT,
    REGISTER_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration payload" },
      { status: 400 }
    );
  }

  const { name, email, password, phone } = parsed.data;
  const existing = await prisma.customer.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(password);
  let customer: { id: string; email: string; name: string; phone: string | null };
  try {
    customer = await prisma.customer.create({
      data: {
        name,
        email,
        phone: phone ? phone : null,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
      },
    });
  } catch (error) {
    const isUnique =
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") ||
      (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code?: unknown }).code === "P2002");
    if (isUnique) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    throw error;
  }

  const { rawToken, expiresAt } = await createSession(
    { customerId: customer.id },
    {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") ?? undefined,
    }
  );

  void sendWelcomeEmail(customer.email, customer.name).catch(() => undefined);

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
    { status: 201 }
  );

  res.cookies.set({
    ...getSessionCookieOptions(expiresAt, req),
    value: rawToken,
  });
  return res;
}
