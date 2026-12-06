import { NextResponse } from "next/server";
import { z } from "zod";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/modules/audit/service";
import { requirePermission, requireRole } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";

const razorpayUpdateSchema = z.object({
  provider: z.literal("RAZORPAY"),
  keyId: z.string().trim().min(1, "Razorpay Key ID is required").max(200),
  keySecret: z.string().trim().max(200).optional(),
  webhookSecret: z.string().trim().max(200).optional(),
  isActive: z.boolean().optional().default(true),
});

const nimbuspostUpdateSchema = z.object({
  provider: z.literal("NIMBUSPOST"),
  email: z.string().trim().email("Valid NimbusPost email is required").max(200),
  password: z.string().trim().max(200).optional(),
  webhookSecret: z.string().trim().max(200).optional(),
  baseUrl: z.string().trim().url().max(300).optional(),
  isActive: z.boolean().optional().default(true),
});

const updateCredentialsSchema = z.discriminatedUnion("provider", [
  razorpayUpdateSchema,
  nimbuspostUpdateSchema,
]);

function isMaskedPlaceholder(value?: string): boolean {
  return !value || value.startsWith("****");
}

function safeDecryptJson(encryptedPayload: string): Record<string, string> {
  try {
    const raw = decryptSecret(encryptedPayload);
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
    return {};
  } catch {
    return {};
  }
}

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "settings:read");

    const rows = await prisma.integrationCredential.findMany({
      orderBy: { provider: "asc" },
    });

    const map: Record<
      string,
      {
        configured: boolean;
        isActive: boolean;
        updatedAt: string | null;
        fields: Record<string, string>;
      }
    > = {
      RAZORPAY: {
        configured: false,
        isActive: false,
        updatedAt: null,
        fields: { keyId: "", keySecret: "", webhookSecret: "" },
      },
      NIMBUSPOST: {
        configured: false,
        isActive: false,
        updatedAt: null,
        fields: { email: "", password: "", webhookSecret: "", baseUrl: "" },
      },
    };

    for (const row of rows) {
      const decrypted = safeDecryptJson(row.encryptedPayload);
      if (row.provider === "RAZORPAY") {
        map.RAZORPAY = {
          configured: Boolean(decrypted.keyId && decrypted.keySecret),
          isActive: row.isActive,
          updatedAt: row.updatedAt.toISOString(),
          fields: {
            keyId: maskSecret(decrypted.keyId ?? ""),
            keySecret: maskSecret(decrypted.keySecret ?? ""),
            webhookSecret: maskSecret(decrypted.webhookSecret ?? ""),
          },
        };
      } else if (row.provider === "NIMBUSPOST") {
        map.NIMBUSPOST = {
          configured: Boolean(decrypted.email && decrypted.password),
          isActive: row.isActive,
          updatedAt: row.updatedAt.toISOString(),
          fields: {
            email: decrypted.email ?? "",
            password: maskSecret(decrypted.password ?? ""),
            webhookSecret: maskSecret(decrypted.webhookSecret ?? ""),
            baseUrl: decrypted.baseUrl ?? "",
          },
        };
      }
    }

    return NextResponse.json({ credentials: map });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function PUT(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requireRole(user, ["OWNER"]);
    requirePermission(user, "credentials:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = updateCredentialsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const existing = await prisma.integrationCredential.findUnique({
      where: { provider: input.provider },
    });
    const existingDecrypted = existing ? safeDecryptJson(existing.encryptedPayload) : {};

    let nextPayload: Record<string, string>;
    let updatedFields: string[] = [];

    if (input.provider === "RAZORPAY") {
      const keyId = isMaskedPlaceholder(input.keyId)
        ? existingDecrypted.keyId ?? ""
        : input.keyId;
      const keySecret = isMaskedPlaceholder(input.keySecret)
        ? existingDecrypted.keySecret ?? ""
        : (input.keySecret ?? "");
      const webhookSecret = isMaskedPlaceholder(input.webhookSecret)
        ? existingDecrypted.webhookSecret ?? ""
        : (input.webhookSecret ?? "");

      if (!keyId || !keySecret) {
        return NextResponse.json(
          { error: "Razorpay keyId and keySecret are required" },
          { status: 400 }
        );
      }

      nextPayload = { keyId, keySecret, webhookSecret };
      updatedFields = ["keyId", "keySecret", ...(webhookSecret ? ["webhookSecret"] : [])];
    } else {
      const password = isMaskedPlaceholder(input.password)
        ? existingDecrypted.password ?? ""
        : (input.password ?? "");
      const webhookSecret = isMaskedPlaceholder(input.webhookSecret)
        ? existingDecrypted.webhookSecret ?? ""
        : (input.webhookSecret ?? "");

      if (!input.email || !password) {
        return NextResponse.json(
          { error: "NimbusPost email and password are required" },
          { status: 400 }
        );
      }

      nextPayload = {
        email: input.email,
        password,
        webhookSecret,
        ...(input.baseUrl ? { baseUrl: input.baseUrl } : {}),
      };
      updatedFields = ["email", "password", ...(webhookSecret ? ["webhookSecret"] : [])];
    }

    const encryptedPayload = encryptSecret(JSON.stringify(nextPayload));

    const saved = await prisma.integrationCredential.upsert({
      where: { provider: input.provider },
      create: {
        provider: input.provider,
        encryptedPayload,
        isActive: input.isActive,
      },
      update: {
        encryptedPayload,
        isActive: input.isActive,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "UPDATE_CREDENTIALS",
      entityType: "IntegrationCredential",
      entityId: input.provider,
      payload: {
        provider: input.provider,
        isActive: saved.isActive,
        updatedFields,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      provider: saved.provider,
      isActive: saved.isActive,
      updatedAt: saved.updatedAt.toISOString(),
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
