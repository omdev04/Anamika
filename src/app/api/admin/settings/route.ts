import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { listAuditLogs, recordAuditLog } from "@/modules/audit/service";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";

const upsertSettingSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9_.-]+$/i, "Setting key may contain only letters, digits, ., _, -"),
  value: z.unknown(),
  description: z.string().trim().max(500).nullable().optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "settings:read");

    const [settings, auditLogs] = await Promise.all([
      prisma.storeSetting.findMany({ orderBy: { key: "asc" } }),
      listAuditLogs({ page: 1, pageSize: 25 }),
    ]);

    return NextResponse.json({
      settings: settings.map((s) => ({
        id: s.id,
        key: s.key,
        valueJson: s.valueJson,
        description: s.description,
        updatedAt: s.updatedAt.toISOString(),
      })),
      auditLogs: auditLogs.items,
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

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = upsertSettingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid store setting payload" },
        { status: 400 }
      );
    }

    const valueJson = JSON.stringify(parsed.data.value ?? null);
    const setting = await prisma.storeSetting.upsert({
      where: { key: parsed.data.key },
      create: {
        key: parsed.data.key,
        valueJson,
        description: parsed.data.description ?? null,
      },
      update: {
        valueJson,
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description }
          : {}),
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "UPDATE_STORE_SETTING",
      entityType: "StoreSetting",
      entityId: setting.key,
      payload: { key: setting.key },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ setting });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
