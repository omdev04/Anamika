import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import { REPORT_TYPES, generateReport, reportToCsv } from "@/modules/reports/service";

const exportQuerySchema = z.object({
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
    const parsed = exportQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid export query parameters" },
        { status: 400 }
      );
    }

    const from = parseDateParam(parsed.data.from);
    const to = parseDateParam(parsed.data.to);
    const report = await generateReport(parsed.data.type, { from, to });
    const csv = reportToCsv(report);
    const dateSlug = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="anamika-${parsed.data.type}-report-${dateSlug}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
