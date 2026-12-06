import { prisma } from "@/lib/db";

export interface RecordAuditLogInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  payload?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

/**
 * Writes an immutable audit log entry for sensitive admin mutations
 * (credentials, RBAC, order overrides, refunds, settings).
 */
export async function recordAuditLog(input: RecordAuditLogInput) {
  return prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action.trim(),
      entityType: input.entityType.trim(),
      entityId: input.entityId ?? null,
      payloadJson: input.payload ? JSON.stringify(input.payload) : null,
      ipAddress: input.ipAddress ?? null,
    },
  });
}

export async function listAuditLogs(filters?: {
  entityType?: string;
  actorId?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, Math.floor(filters?.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters?.pageSize ?? 25)));
  const skip = (page - 1) * pageSize;

  const where = {
    ...(filters?.entityType?.trim() ? { entityType: filters.entityType.trim() } : {}),
    ...(filters?.actorId?.trim() ? { actorId: filters.actorId.trim() } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        actor: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
