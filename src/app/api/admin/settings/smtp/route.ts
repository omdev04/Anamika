import { NextResponse } from "next/server";
import { z } from "zod";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/modules/audit/service";
import { requirePermission, requireRole } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";
import { SMTP_SETTING_KEY, sendTestSmtpEmail } from "@/modules/notifications/email";

const smtpUpdateSchema = z.object({
  host: z.string().trim().min(1, "SMTP host is required").max(255),
  port: z.coerce.number().int().min(1).max(65535).default(587),
  secure: z.boolean().optional().default(false),
  user: z.string().trim().min(1, "SMTP username / email is required").max(255),
  pass: z.string().trim().max(500).optional(),
  fromName: z.string().trim().max(120).optional().default("Anamika Garments"),
  fromEmail: z.string().trim().email("Valid From Email is required").max(255),
  replyTo: z.string().trim().email("Valid Reply-To Email is required").max(255).optional(),
  adminNotificationEmail: z.string().trim().email("Valid Admin Alert Email is required").max(255),
  isActive: z.boolean().optional().default(true),
});

const testEmailSchema = z.object({
  to: z.string().trim().email("Valid recipient email is required").max(255),
});

function isMaskedPlaceholder(value?: string): boolean {
  return !value || value.startsWith("****");
}

function readExistingSmtpConfig(valueJson?: string | null): Record<string, unknown> {
  if (!valueJson) return {};
  try {
    const outer = JSON.parse(valueJson) as { encryptedPayload?: string; isActive?: boolean };
    if (!outer.encryptedPayload) return {};
    return JSON.parse(decryptSecret(outer.encryptedPayload)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "settings:read");

    const row = await prisma.storeSetting.findUnique({ where: { key: SMTP_SETTING_KEY } });
    const outer = row?.valueJson ? (JSON.parse(row.valueJson) as { isActive?: boolean }) : {};
    const dec = readExistingSmtpConfig(row?.valueJson);

    return NextResponse.json({
      configured: Boolean(dec.host && dec.user && dec.pass),
      isActive: outer.isActive !== false,
      updatedAt: row?.updatedAt.toISOString() ?? null,
      fields: {
        host: String(dec.host ?? ""),
        port: String(dec.port ?? 587),
        secure: Boolean(dec.secure ?? false),
        user: String(dec.user ?? ""),
        pass: dec.pass ? maskSecret(String(dec.pass)) : "",
        fromName: String(dec.fromName ?? "Anamika Garments"),
        fromEmail: String(dec.fromEmail ?? "anamika.cloth@gmail.com"),
        replyTo: String(dec.replyTo ?? dec.adminNotificationEmail ?? "anamika.cloth@gmail.com"),
        adminNotificationEmail: String(dec.adminNotificationEmail ?? "anamika.cloth@gmail.com"),
      },
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function PUT(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "settings:write");
    requireRole(user, ["OWNER"]);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = smtpUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid SMTP configuration" },
        { status: 400 }
      );
    }

    const existingRow = await prisma.storeSetting.findUnique({ where: { key: SMTP_SETTING_KEY } });
    const existingDec = readExistingSmtpConfig(existingRow?.valueJson);

    const resolvedPass = isMaskedPlaceholder(parsed.data.pass)
      ? String(existingDec.pass ?? "")
      : parsed.data.pass!;

    if (!resolvedPass) {
      return NextResponse.json(
        { error: "SMTP password / app password is required" },
        { status: 400 }
      );
    }

    const payloadToEncrypt = {
      host: parsed.data.host,
      port: parsed.data.port,
      secure: parsed.data.secure,
      user: parsed.data.user,
      pass: resolvedPass,
      fromName: parsed.data.fromName,
      fromEmail: parsed.data.fromEmail,
      replyTo: parsed.data.replyTo || parsed.data.adminNotificationEmail,
      adminNotificationEmail: parsed.data.adminNotificationEmail,
    };

    const encryptedPayload = encryptSecret(JSON.stringify(payloadToEncrypt));
    await prisma.storeSetting.upsert({
      where: { key: SMTP_SETTING_KEY },
      create: {
        key: SMTP_SETTING_KEY,
        description: "Encrypted SMTP server configuration for transactional emails",
        valueJson: JSON.stringify({ encryptedPayload, isActive: parsed.data.isActive }),
      },
      update: {
        valueJson: JSON.stringify({ encryptedPayload, isActive: parsed.data.isActive }),
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "UPDATE_SMTP_SETTINGS",
      entityType: "StoreSetting",
      entityId: SMTP_SETTING_KEY,
      payload: { host: parsed.data.host, port: parsed.data.port, fromEmail: parsed.data.fromEmail },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      saved: true,
      configured: true,
      isActive: parsed.data.isActive,
      fields: {
        host: parsed.data.host,
        port: String(parsed.data.port),
        secure: parsed.data.secure,
        user: parsed.data.user,
        pass: maskSecret(resolvedPass),
        fromName: parsed.data.fromName,
        fromEmail: parsed.data.fromEmail,
        replyTo: parsed.data.replyTo || parsed.data.adminNotificationEmail,
        adminNotificationEmail: parsed.data.adminNotificationEmail,
      },
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "settings:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = testEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Valid recipient email is required" },
        { status: 400 }
      );
    }

    const result = await sendTestSmtpEmail(parsed.data.to);
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
