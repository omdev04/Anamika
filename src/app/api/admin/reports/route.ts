import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import { REPORT_TYPES, generateReport } from "@/modules/reports/service";

const reportQuerySchema = z.object({
  type: z.enum(REPORT_TYPES).optional().default("sales"),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
});

function parseDateParam(raw?: string): Date | undefined {
  if (!raw) return undefined;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "reports:read");

    const url = new URL(req.url);
    const parsed = reportQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid report query parameters" },
        { status: 400 }
      );
    }

    const from = parseDateParam(parsed.data.from);
    const to = parseDateParam(parsed.data.to);
    const report = await generateReport(parsed.data.type, { from, to });

    return NextResponse.json(report);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
