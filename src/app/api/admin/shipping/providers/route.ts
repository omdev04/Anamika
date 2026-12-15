import { ShippingAuthType, ShippingEnvironment, ShippingProviderType } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/modules/audit/service";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";
import { createAdapterFromRecord, type StoredProviderRecord } from "@/modules/shipping/adapters/registry";

const providerPayloadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  providerType: z.nativeEnum(ShippingProviderType),
  environment: z.nativeEnum(ShippingEnvironment).default(ShippingEnvironment.PRODUCTION),
  baseUrl: z.string().trim().max(500).nullable().optional(),
  authType: z.nativeEnum(ShippingAuthType).default(ShippingAuthType.TOKEN_LOGIN),
  credentials: z.record(z.string(), z.string()),
  customMappingJson: z.string().nullable().optional(),
  webhookSecret: z.string().trim().max(255).nullable().optional(),
  isEnabled: z.boolean().optional().default(true),
  isDefault: z.boolean().optional().default(false),
});

const patchProviderSchema = z.object({
  id: z.string().trim().min(1),
  action: z.enum(["TOGGLE_ENABLED", "SET_DEFAULT", "TEST_CONNECTION"]).optional(),
  isEnabled: z.boolean().optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const providers = await prisma.shippingProviderConfig.findMany({
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      providers: providers.map((p) => ({
        id: p.id,
        name: p.name,
        providerType: p.providerType,
        environment: p.environment,
        baseUrl: p.baseUrl,
        authType: p.authType,
        capabilitiesJson: p.capabilitiesJson,
        isEnabled: p.isEnabled,
        isDefault: p.isDefault,
        webhookSecretMasked: p.webhookSecret ? maskSecret(p.webhookSecret) : null,
        lastTestedAt: p.lastTestedAt?.toISOString() ?? null,
        lastTestStatus: p.lastTestStatus,
        lastTestMessage: p.lastTestMessage,
        createdAt: p.createdAt.toISOString(),
      })),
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
    requirePermission(user, "shipping:write");

    const body = await req.json().catch(() => null);
    const parsed = providerPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid provider payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const encryptedCredentials = encryptSecret(JSON.stringify(d.credentials));

    if (d.isDefault) {
      await prisma.shippingProviderConfig.updateMany({ data: { isDefault: false } });
    }

    const created = await prisma.shippingProviderConfig.create({
      data: {
        name: d.name,
        providerType: d.providerType,
        environment: d.environment,
        baseUrl: d.baseUrl || null,
        authType: d.authType,
        encryptedCredentials,
        customMappingJson: d.customMappingJson || null,
        webhookSecret: d.webhookSecret || null,
        isEnabled: d.isEnabled,
        isDefault: d.isDefault,
      },
    });

    // Probe capabilities without failing creation
    try {
      const adapter = createAdapterFromRecord(created as StoredProviderRecord);
      await prisma.shippingProviderConfig.update({
        where: { id: created.id },
        data: { capabilitiesJson: JSON.stringify(adapter.capabilities) },
      });
    } catch {
      // Keep created record even if credentials need testing later
    }

    await recordAuditLog({
      actorId: user.id,
      action: "CREATE_SHIPPING_PROVIDER",
      entityType: "ShippingProviderConfig",
      entityId: created.id,
      payload: { name: created.name, providerType: created.providerType, environment: created.environment },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(
      {
        provider: {
          id: created.id,
          name: created.name,
          providerType: created.providerType,
          environment: created.environment,
          baseUrl: created.baseUrl,
          authType: created.authType,
          isEnabled: created.isEnabled,
          isDefault: created.isDefault,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "shipping:write");

    const body = await req.json().catch(() => null);
    const parsed = patchProviderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid provider update" },
        { status: 400 }
      );
    }

    const record = await prisma.shippingProviderConfig.findUnique({
      where: { id: parsed.data.id },
    });
    if (!record) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    if (parsed.data.action === "TEST_CONNECTION") {
      try {
        const adapter = createAdapterFromRecord(record as StoredProviderRecord);
        const testRes = await adapter.testConnection();
        await prisma.shippingProviderConfig.update({
          where: { id: record.id },
          data: {
            capabilitiesJson: JSON.stringify(adapter.capabilities),
            lastTestedAt: new Date(),
            lastTestStatus: testRes.ok ? "OK" : "FAILED",
            lastTestMessage: testRes.message,
          },
        });
        return NextResponse.json(testRes);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Connection test failed";
        await prisma.shippingProviderConfig.update({
          where: { id: record.id },
          data: {
            lastTestedAt: new Date(),
            lastTestStatus: "FAILED",
            lastTestMessage: msg.slice(0, 480),
          },
        });
        return NextResponse.json({ ok: false, message: msg }, { status: 400 });
      }
    }

    if (parsed.data.action === "SET_DEFAULT") {
      await prisma.$transaction([
        prisma.shippingProviderConfig.updateMany({ data: { isDefault: false } }),
        prisma.shippingProviderConfig.update({
          where: { id: record.id },
          data: { isDefault: true, isEnabled: true },
        }),
      ]);
      return NextResponse.json({ updated: true, isDefault: true });
    }

    const updated = await prisma.shippingProviderConfig.update({
      where: { id: record.id },
      data: { isEnabled: parsed.data.isEnabled ?? !record.isEnabled },
    });
    return NextResponse.json({ updated: true, isEnabled: updated.isEnabled });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "shipping:write");

    const id = new URL(req.url).searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Provider id is required" }, { status: 400 });
    }

    await prisma.shippingProviderConfig.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
