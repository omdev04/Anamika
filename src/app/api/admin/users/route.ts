import { UserStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { prismaErrorResponse } from "@/lib/prisma-errors";
import { recordAuditLog } from "@/modules/audit/service";
import { ALL_ROLES, requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, getClientIp, requireAuth } from "@/modules/auth/session";

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z
    .string()
    .trim()
    .email()
    .max(255)
    .transform((v) => v.toLowerCase()),
  phone: z.string().trim().max(32).nullable().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(256),
  roleCode: z.enum(ALL_ROLES),
});

const patchUserSchema = z.object({
  id: z.string().trim().min(1),
  status: z.nativeEnum(UserStatus).optional(),
  roleCode: z.enum(ALL_ROLES).optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "rbac:manage");

    const [users, roles] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          lastLoginAt: true,
          archivedAt: true,
          createdAt: true,
          roles: {
            select: {
              role: { select: { id: true, code: true, name: true } },
            },
          },
        },
      }),
      prisma.role.findMany({ orderBy: { code: "asc" } }),
    ]);

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        status: u.status,
        archivedAt: u.archivedAt?.toISOString() ?? null,
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        roles: u.roles.map((r) => r.role.code),
      })),
      roles,
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const actor = await requireAuth(req);
    requirePermission(actor, "users:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: "Staff email already exists" }, { status: 409 });
    }

    const role = await prisma.role.findUnique({
      where: { code: parsed.data.roleCode },
      select: { id: true },
    });
    if (!role) {
      return NextResponse.json({ error: `Role ${parsed.data.roleCode} not found` }, { status: 400 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        passwordHash,
        status: UserStatus.ACTIVE,
        roles: {
          create: { roleId: role.id },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
      },
    });

    await recordAuditLog({
      actorId: actor.id,
      action: "CREATE_STAFF_USER",
      entityType: "User",
      entityId: created.id,
      payload: { email: created.email, roleCode: parsed.data.roleCode },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function PATCH(req: Request): Promise<NextResponse> {
  try {
    const actor = await requireAuth(req);
    requirePermission(actor, "users:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user update payload" },
        { status: 400 }
      );
    }

    const { id, status, roleCode } = parsed.data;
    if (id === actor.id && status && status !== UserStatus.ACTIVE) {
      return NextResponse.json({ error: "You cannot deactivate your own account" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id },
        data: {
          ...(status !== undefined
            ? {
                status,
                ...(status === UserStatus.ACTIVE ? { archivedAt: null } : {}),
              }
            : {}),
        },
        select: { id: true, email: true, name: true, status: true, archivedAt: true },
      });

      if (roleCode) {
        const role = await tx.role.findUnique({ where: { code: roleCode }, select: { id: true } });
        if (role) {
          await tx.userRole.deleteMany({ where: { userId: id } });
          await tx.userRole.create({ data: { userId: id, roleId: role.id } });
        }
      }

      if (status && status !== UserStatus.ACTIVE) {
        await tx.session.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return u;
    });

    await recordAuditLog({
      actorId: actor.id,
      action: "UPDATE_STAFF_USER",
      entityType: "User",
      entityId: updated.id,
      payload: { status: status ?? null, roleCode: roleCode ?? null },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const actor = await requireAuth(req);
    requirePermission(actor, "users:write");

    const url = new URL(req.url);
    const id = url.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "User id query parameter is required" }, { status: 400 });
    }
    if (id === actor.id) {
      return NextResponse.json({ error: "You cannot archive your own account" }, { status: 400 });
    }

    // Soft-delete / archive only to preserve audit, stock movements, and order history
    const archived = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id },
        data: {
          status: UserStatus.INACTIVE,
          archivedAt: new Date(),
        },
        select: { id: true, email: true, status: true, archivedAt: true },
      });
      await tx.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return u;
    });

    await recordAuditLog({
      actorId: actor.id,
      action: "ARCHIVE_STAFF_USER",
      entityType: "User",
      entityId: archived.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: archived });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    const prismaRes = prismaErrorResponse(error);
    if (prismaRes) return prismaRes;
    throw error;
  }
}
