import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { getSessionUser } from "@/modules/auth/session";
import { verifyOrderAccessToken } from "@/modules/checkout/service";
import {
  getOrGenerateInvoicePdf,
  InvoiceOrderNotFoundError,
} from "@/modules/invoices/pdf";

export async function GET(
  req: Request,
  context: { params: Promise<{ orderNumber: string }> }
): Promise<NextResponse> {
  const { orderNumber } = await context.params;
  if (!orderNumber) {
    return NextResponse.json({ error: "Order number is required" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { id: true, orderNumber: true, customerId: true, orderStatus: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const url = new URL(req.url);
  const accessToken =
    url.searchParams.get("token")?.trim() ||
    req.headers.get("x-order-token")?.trim() ||
    "";

  const tokenCheck = accessToken
    ? verifyOrderAccessToken(order.orderNumber, accessToken)
    : { valid: false };

  if (!tokenCheck.valid) {
    const sessionUser = await getSessionUser(req);
    if (!sessionUser) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const isAdminReader =
      sessionUser.type === "USER" && hasPermission(sessionUser, "orders:read");
    const isOwningCustomer =
      sessionUser.type === "CUSTOMER" &&
      order.customerId !== null &&
      order.customerId === sessionUser.id;

    if (!isAdminReader && !isOwningCustomer) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  if (order.orderStatus === OrderStatus.CANCELLED) {
    return NextResponse.json(
      { error: "Invoices cannot be generated for cancelled orders" },
      { status: 409 }
    );
  }

  try {
    const { invoiceNumber, pdfBuffer } = await getOrGenerateInvoicePdf(order.id);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${invoiceNumber}.pdf"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    if (err instanceof InvoiceOrderNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to generate invoice PDF" },
      { status: 500 }
    );
  }
}
