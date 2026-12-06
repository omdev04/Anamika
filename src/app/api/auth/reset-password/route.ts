import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, hashToken } from "@/modules/auth/session";
import { sendPasswordResetEmail } from "@/modules/notifications/email";

const RESET_RATE_LIMIT = 5;
const RESET_WINDOW_MS = 15 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const requestResetSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Valid email is required")
    .max(255)
    .transform((v) => v.toLowerCase()),
});

const confirmResetSchema = z.object({
  token: z.string().trim().min(16, "Invalid reset token").max(256),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  const rateLimit = checkRateLimit(
    `auth:reset-password:${ip}`,
    RESET_RATE_LIMIT,
    RESET_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rateLimit.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: "Too many password reset requests. Please try again later." },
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

  const rawRecord =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};

  // Mode 2: Confirm password reset with token + newPassword (or password)
  if ("token" in rawRecord) {
    const normalized = {
      token: rawRecord.token,
      newPassword: rawRecord.newPassword ?? rawRecord.password,
    };
    const parsedConfirm = confirmResetSchema.safeParse(normalized);
    if (!parsedConfirm.success) {
      return NextResponse.json(
        { error: parsedConfirm.error.issues[0]?.message ?? "Invalid reset request" },
        { status: 400 }
      );
    }

    const tokenHash = hashToken(parsedConfirm.data.token);
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        customerId: true,
        expiresAt: true,
        usedAt: true,
      },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt.getTime() <= Date.now() ||
      (!resetRecord.userId && !resetRecord.customerId)
    ) {
      return NextResponse.json(
        { error: "Invalid or expired password reset token" },
        { status: 400 }
      );
    }

    const newPasswordHash = await hashPassword(parsedConfirm.data.newPassword);
    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const claim = await tx.passwordResetToken.updateMany({
        where: { id: resetRecord.id, usedAt: null },
        data: { usedAt: now },
      });

      if (claim.count !== 1) {
        return false;
      }

      if (resetRecord.userId) {
        await tx.user.update({
          where: { id: resetRecord.userId },
          data: { passwordHash: newPasswordHash },
        });
        await tx.session.updateMany({
          where: { userId: resetRecord.userId, revokedAt: null },
          data: { revokedAt: now },
        });
      } else if (resetRecord.customerId) {
        await tx.customer.update({
          where: { id: resetRecord.customerId },
          data: { passwordHash: newPasswordHash },
        });
        await tx.session.updateMany({
          where: { customerId: resetRecord.customerId, revokedAt: null },
          data: { revokedAt: now },
        });
      }

      return true;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Invalid or expired password reset token" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, message: "Password has been reset successfully." },
      { status: 200 }
    );
  }

  // Mode 1: Request password reset token by email
  const parsedRequest = requestResetSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: parsedRequest.error.issues[0]?.message ?? "Valid email is required" },
      { status: 400 }
    );
  }

  const { email } = parsedRequest.data;
  let resetTokenToSend: string | null = null;

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, status: true, archivedAt: true },
  });

  if (user && user.status === "ACTIVE" && user.archivedAt === null) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });
    resetTokenToSend = rawToken;
  } else {
    const customer = await prisma.customer.findUnique({
      where: { email },
      select: { id: true, archivedAt: true },
    });
    if (customer && customer.archivedAt === null) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      await prisma.passwordResetToken.create({
        data: {
          customerId: customer.id,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        },
      });
      resetTokenToSend = rawToken;
    }
  }

  if (resetTokenToSend) {
    const appBaseUrl = (
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.APP_URL?.trim() ||
      new URL(req.url).origin
    ).replace(/\/+$/, "");
    const resetUrl = `${appBaseUrl}/reset-password?token=${encodeURIComponent(resetTokenToSend)}`;
    try {
      await sendPasswordResetEmail(email, resetUrl);
    } catch {
      // Delivery failures are logged in notification_logs; keep response uniform
    }
  }

  return NextResponse.json(
    {
      ok: true,
      message: "If an account exists for this email, a password reset link has been sent.",
    },
    { status: 200 }
  );
}
