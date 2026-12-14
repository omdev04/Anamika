import { NextResponse } from "next/server";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import {
  getOrGenerateInvoicePdf,
  InvoiceOrderNotFoundError,
} from "@/modules/invoices/pdf";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "orders:read");

    const { id } = await context.params;
    const invoice = await getOrGenerateInvoicePdf(id);

    return new NextResponse(new Uint8Array(invoice.pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="invoice-${invoice.invoiceNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    if (error instanceof InvoiceOrderNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
