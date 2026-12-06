import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  REPORT_TYPES,
  type ReportColumn,
  type ReportPayload,
  type ReportSummaryMetric,
  type ReportType,
} from "./constants";

export {
  REPORT_TYPES,
  type ReportColumn,
  type ReportPayload,
  type ReportSummaryMetric,
  type ReportType,
};

function buildDateFilter(from?: Date, to?: Date) {
  if (!from && !to) return undefined;
  return {
    ...(from ? { gte: from } : {}),
    ...(to ? { lte: to } : {}),
  };
}

function formatInr(amount: number): string {
  return `INR ${amount.toFixed(2)}`;
}

/**
 * Generates structured operational/financial report data for any of the 7 report types.
 */
export async function generateReport(
  type: ReportType,
  filters?: { from?: Date; to?: Date }
): Promise<ReportPayload> {
  const generatedAt = new Date().toISOString();
  const createdAtFilter = buildDateFilter(filters?.from, filters?.to);

  if (type === "sales") {
    const orders = await prisma.order.findMany({
      where: {
        ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
        orderStatus: { notIn: [OrderStatus.CANCELLED] },
        paymentStatus: {
          in: [PaymentStatus.PAID, PaymentStatus.PARTIALLY_REFUNDED],
        },
      },
      orderBy: { createdAt: "desc" },
      select: {
        createdAt: true,
        paymentMethod: true,
        paymentStatus: true,
        subtotal: true,
        discountTotal: true,
        taxTotal: true,
        shippingTotal: true,
        grandTotal: true,
      },
    });

    const dayMap = new Map<
      string,
      {
        date: string;
        orderCount: number;
        subtotal: number;
        discount: number;
        tax: number;
        shipping: number;
        revenue: number;
      }
    >();

    let totalRevenue = 0;
    let totalTax = 0;

    for (const order of orders) {
      const date = order.createdAt.toISOString().slice(0, 10);
      const entry = dayMap.get(date) ?? {
        date,
        orderCount: 0,
        subtotal: 0,
        discount: 0,
        tax: 0,
        shipping: 0,
        revenue: 0,
      };
      const grandTotal = Number(order.grandTotal);
      const taxTotal = Number(order.taxTotal);
      entry.orderCount += 1;
      entry.subtotal += Number(order.subtotal);
      entry.discount += Number(order.discountTotal);
      entry.tax += taxTotal;
      entry.shipping += Number(order.shippingTotal);
      entry.revenue += grandTotal;
      dayMap.set(date, entry);

      totalRevenue += grandTotal;
      totalTax += taxTotal;
    }

    const rows = Array.from(dayMap.values()).map((r) => ({
      date: r.date,
      orderCount: r.orderCount,
      subtotal: Number(r.subtotal.toFixed(2)),
      discount: Number(r.discount.toFixed(2)),
      tax: Number(r.tax.toFixed(2)),
      shipping: Number(r.shipping.toFixed(2)),
      revenue: Number(r.revenue.toFixed(2)),
    }));

    return {
      type,
      title: "Sales & GST Revenue Report",
      generatedAt,
      summary: [
        { label: "Total Orders", value: String(orders.length) },
        { label: "Gross Revenue", value: formatInr(totalRevenue) },
        { label: "Total GST Tax", value: formatInr(totalTax) },
      ],
      columns: [
        { key: "date", label: "Date" },
        { key: "orderCount", label: "Orders" },
        { key: "subtotal", label: "Subtotal (INR)" },
        { key: "discount", label: "Discount (INR)" },
        { key: "tax", label: "GST Tax (INR)" },
        { key: "shipping", label: "Shipping (INR)" },
        { key: "revenue", label: "Grand Total (INR)" },
      ],
      rows,
    };
  }

  if (type === "orders") {
    const orders = await prisma.order.findMany({
      where: createdAtFilter ? { createdAt: createdAtFilter } : undefined,
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        customer: { select: { name: true, email: true } },
        _count: { select: { items: true } },
      },
    });

    const rows = orders.map((order) => ({
      orderNumber: order.orderNumber,
      customer: order.customer?.name ?? order.guestEmail ?? "Guest",
      email: order.customer?.email ?? order.guestEmail ?? "",
      orderStatus: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      itemCount: order._count.items,
      grandTotal: Number(order.grandTotal),
      createdAt: order.createdAt.toISOString(),
    }));

    return {
      type,
      title: "Orders Fulfillment Report",
      generatedAt,
      summary: [{ label: "Orders Listed", value: String(rows.length) }],
      columns: [
        { key: "orderNumber", label: "Order Number" },
        { key: "customer", label: "Customer" },
        { key: "email", label: "Email" },
        { key: "orderStatus", label: "Order Status" },
        { key: "paymentMethod", label: "Method" },
        { key: "paymentStatus", label: "Payment Status" },
        { key: "itemCount", label: "Items" },
        { key: "grandTotal", label: "Grand Total (INR)" },
        { key: "createdAt", label: "Created At" },
      ],
      rows,
    };
  }

  if (type === "products") {
    const items = await prisma.orderItem.findMany({
      where: createdAtFilter ? { order: { createdAt: createdAtFilter } } : undefined,
      select: {
        sku: true,
        productName: true,
        variantTitle: true,
        quantity: true,
        lineTotal: true,
      },
      take: 2000,
    });

    const skuMap = new Map<
      string,
      { sku: string; productName: string; variantTitle: string; unitsSold: number; revenue: number }
    >();
    for (const item of items) {
      const existing = skuMap.get(item.sku) ?? {
        sku: item.sku,
        productName: item.productName,
        variantTitle: item.variantTitle,
        unitsSold: 0,
        revenue: 0,
      };
      existing.unitsSold += item.quantity;
      existing.revenue += Number(item.lineTotal);
      skuMap.set(item.sku, existing);
    }

    const rows = Array.from(skuMap.values())
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .map((r) => ({ ...r, revenue: Number(r.revenue.toFixed(2)) }));

    const totalUnits = rows.reduce((sum, r) => sum + r.unitsSold, 0);

    return {
      type,
      title: "Product & SKU Performance Report",
      generatedAt,
      summary: [
        { label: "Active SKUs Sold", value: String(rows.length) },
        { label: "Total Units Sold", value: String(totalUnits) },
      ],
      columns: [
        { key: "sku", label: "SKU" },
        { key: "productName", label: "Product" },
        { key: "variantTitle", label: "Variant" },
        { key: "unitsSold", label: "Units Sold" },
        { key: "revenue", label: "Revenue (INR)" },
      ],
      rows,
    };
  }

  if (type === "inventory") {
    const inventoryRows = await prisma.inventory.findMany({
      where: { variant: { archivedAt: null } },
      orderBy: { quantityOnHand: "asc" },
      take: 500,
      include: {
        variant: {
          select: {
            sku: true,
            title: true,
            product: { select: { name: true } },
          },
        },
      },
    });

    const rows = inventoryRows.map((inv) => {
      const available = Math.max(0, inv.quantityOnHand - inv.reservedQuantity);
      return {
        sku: inv.variant.sku,
        productName: inv.variant.product.name,
        variantTitle: inv.variant.title,
        quantityOnHand: inv.quantityOnHand,
        reservedQuantity: inv.reservedQuantity,
        available,
        lowStockThreshold: inv.lowStockThreshold,
        isLowStock: available <= inv.lowStockThreshold,
      };
    });

    const lowCount = rows.filter((r) => r.isLowStock).length;

    return {
      type,
      title: "Inventory & Low Stock Report",
      generatedAt,
      summary: [
        { label: "Tracked Variants", value: String(rows.length) },
        { label: "Low Stock Alerts", value: String(lowCount) },
      ],
      columns: [
        { key: "sku", label: "SKU" },
        { key: "productName", label: "Product" },
        { key: "variantTitle", label: "Variant" },
        { key: "quantityOnHand", label: "On Hand" },
        { key: "reservedQuantity", label: "Reserved" },
        { key: "available", label: "Available" },
        { key: "lowStockThreshold", label: "Threshold" },
        { key: "isLowStock", label: "Low Stock" },
      ],
      rows,
    };
  }

  if (type === "payments") {
    const payments = await prisma.payment.findMany({
      where: createdAtFilter ? { createdAt: createdAtFilter } : undefined,
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        order: { select: { orderNumber: true } },
        refunds: { select: { amount: true, status: true } },
      },
    });

    const rows = payments.map((p) => {
      const refundedAmount = p.refunds
        .filter((r) => r.status === "PROCESSED")
        .reduce((sum, r) => sum + Number(r.amount), 0);
      return {
        orderNumber: p.order.orderNumber,
        provider: p.provider,
        providerPaymentId: p.providerPaymentId ?? "",
        amount: Number(p.amount),
        status: p.status,
        refundedAmount: Number(refundedAmount.toFixed(2)),
        capturedAt: p.capturedAt?.toISOString() ?? "",
      };
    });

    return {
      type,
      title: "Payments & Refunds Report",
      generatedAt,
      summary: [{ label: "Payment Records", value: String(rows.length) }],
      columns: [
        { key: "orderNumber", label: "Order Number" },
        { key: "provider", label: "Provider" },
        { key: "providerPaymentId", label: "Payment ID" },
        { key: "amount", label: "Amount (INR)" },
        { key: "status", label: "Status" },
        { key: "refundedAmount", label: "Refunded (INR)" },
        { key: "capturedAt", label: "Captured At" },
      ],
      rows,
    };
  }

  if (type === "shipping") {
    const shipments = await prisma.shipment.findMany({
      where: createdAtFilter ? { createdAt: createdAtFilter } : undefined,
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        order: { select: { orderNumber: true } },
      },
    });

    const rows = shipments.map((s) => ({
      orderNumber: s.order.orderNumber,
      provider: s.provider,
      awb: s.awb ?? "",
      courierName: s.courierName ?? "",
      status: s.status,
      shippedAt: s.shippedAt?.toISOString() ?? "",
      deliveredAt: s.deliveredAt?.toISOString() ?? "",
    }));

    return {
      type,
      title: "Shipping & AWB Report",
      generatedAt,
      summary: [{ label: "Shipments Listed", value: String(rows.length) }],
      columns: [
        { key: "orderNumber", label: "Order Number" },
        { key: "provider", label: "Provider" },
        { key: "awb", label: "AWB" },
        { key: "courierName", label: "Courier" },
        { key: "status", label: "Status" },
        { key: "shippedAt", label: "Shipped At" },
        { key: "deliveredAt", label: "Delivered At" },
      ],
      rows,
    };
  }

  // type === "bulk"
  const enquiries = await prisma.bulkEnquiry.findMany({
    where: createdAtFilter ? { createdAt: createdAtFilter } : undefined,
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  const rows = enquiries.map((e) => ({
    organisationName: e.organisationName,
    contactName: e.contactName,
    email: e.email,
    phone: e.phone,
    city: e.city ?? "",
    estimatedQty: e.estimatedQty,
    productInterest: e.productInterest,
    status: e.status,
    createdAt: e.createdAt.toISOString(),
  }));

  return {
    type: "bulk",
    title: "Institutional & Bulk Enquiries Report",
    generatedAt,
    summary: [{ label: "Total Enquiries", value: String(rows.length) }],
    columns: [
      { key: "organisationName", label: "Organisation" },
      { key: "contactName", label: "Contact" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      { key: "city", label: "City" },
      { key: "estimatedQty", label: "Estimated Qty" },
      { key: "productInterest", label: "Products" },
      { key: "status", label: "Status" },
      { key: "createdAt", label: "Submitted At" },
    ],
    rows,
  };
}

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  if (raw === null || raw === undefined) {
    return '""';
  }
  let text = String(raw);
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Serializes a ReportPayload into RFC-4180 CSV with formula-injection protection.
 */
export function reportToCsv(report: ReportPayload): string {
  const headerLine = report.columns.map((c) => escapeCsvCell(c.label)).join(",");
  const dataLines = report.rows.map((row) =>
    report.columns.map((col) => escapeCsvCell(row[col.key])).join(",")
  );
  return [headerLine, ...dataLines].join("\r\n");
}
