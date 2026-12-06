import fs from "node:fs/promises";
import path from "node:path";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/db";
import { storageAdapter } from "@/lib/storage";

export class InvoiceOrderNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Order not found") {
    super(message);
    this.name = "InvoiceOrderNotFoundError";
  }
}

export interface InvoiceResult {
  invoiceNumber: string;
  pdfBuffer: Buffer;
  pdfUrl: string;
}

interface ParsedAddress {
  fullName?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  landmark?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  pincode?: string;
  country?: string;
}

interface GstConfig {
  enabled?: boolean;
  gstin?: string;
  legalName?: string;
  address?: string;
  state?: string;
  stateCode?: string;
  defaultRate?: number;
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatInr(value: unknown): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "Rs. 0.00";
  return `Rs. ${num.toFixed(2)}`;
}

function formatAddressLines(addr: ParsedAddress): string[] {
  const lines: string[] = [];
  if (addr.fullName) lines.push(addr.fullName);
  const street = [addr.addressLine1, addr.addressLine2, addr.landmark]
    .filter(Boolean)
    .join(", ");
  if (street) lines.push(street);
  const cityState = [addr.city, addr.state, addr.pincode].filter(Boolean).join(", ");
  if (cityState) lines.push(cityState);
  if (addr.phone) lines.push(`Phone: ${addr.phone}`);
  return lines;
}

async function readCachedInvoiceBuffer(pdfUrl: string): Promise<Buffer | null> {
  if (pdfUrl.startsWith("/uploads/")) {
    const relativeKey = pdfUrl.replace(/^\/+/, "");
    const localPath = path.resolve(process.cwd(), "public", relativeKey);
    try {
      return await fs.readFile(localPath);
    } catch {
      return null;
    }
  }

  if (pdfUrl.startsWith("http://") || pdfUrl.startsWith("https://")) {
    try {
      const res = await fetch(pdfUrl);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    } catch {
      return null;
    }
  }

  return null;
}

async function generateSequentialInvoiceNumber(issuedAt: Date): Promise<string> {
  const year = issuedAt.getUTCFullYear();
  const count = await prisma.invoice.count();
  const nextSeq = count + 1;
  return `INV-${year}-${String(nextSeq).padStart(5, "0")}`;
}

async function renderInvoicePdfBuffer(params: {
  invoiceNumber: string;
  issuedAt: Date;
  orderNumber: string;
  orderCreatedAt: Date;
  paymentMethod: string;
  paymentStatus: string;
  seller: {
    legalName: string;
    gstin?: string;
    address?: string;
    state?: string;
  };
  buyer: {
    name: string;
    email?: string | null;
    gstin?: string | null;
    billingAddress: ParsedAddress;
    shippingAddress: ParsedAddress;
  };
  items: Array<{
    sku: string;
    productName: string;
    variantTitle: string;
    quantity: number;
    unitPrice: string;
    taxRate: string;
    taxAmount: string;
    lineTotal: string;
    isCustomised: boolean;
    customisation?: {
      line1Text: string;
      line2Text: string | null;
      categoryKey: string;
      attachmentType: string;
      materialType: string;
      surchargeAmount: string;
    } | null;
  }>;
  totals: {
    subtotal: string;
    discountTotal: string;
    shippingTotal: string;
    cgstTotal: string;
    sgstTotal: string;
    igstTotal: string;
    taxTotal: string;
    grandTotal: string;
  };
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer | Uint8Array) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });
    doc.on("error", reject);

    // Header
    doc.fontSize(18).font("Helvetica-Bold").text("TAX INVOICE", { align: "left" });
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .font("Helvetica")
      .text(`Invoice Number: ${params.invoiceNumber}`)
      .text(`Invoice Date: ${params.issuedAt.toISOString().slice(0, 10)}`)
      .text(`Order Number: ${params.orderNumber}`)
      .text(`Order Date: ${params.orderCreatedAt.toISOString().slice(0, 10)}`)
      .text(`Payment: ${params.paymentMethod} (${params.paymentStatus})`);

    doc.moveDown(0.8);

    // Seller & Buyer blocks
    const startY = doc.y;
    doc.font("Helvetica-Bold").fontSize(10).text("Sold By:", 40, startY);
    doc.font("Helvetica").fontSize(9);
    doc.text(params.seller.legalName, 40, doc.y + 2);
    if (params.seller.gstin) doc.text(`GSTIN: ${params.seller.gstin}`);
    if (params.seller.address) doc.text(params.seller.address);
    if (params.seller.state) doc.text(params.seller.state);
    const sellerEndY = doc.y;

    doc.font("Helvetica-Bold").fontSize(10).text("Bill To:", 310, startY);
    doc.font("Helvetica").fontSize(9);
    const billLines = formatAddressLines(params.buyer.billingAddress);
    if (billLines.length === 0) {
      doc.text(params.buyer.name, 310, startY + 14);
    } else {
      let y = startY + 14;
      for (const line of billLines) {
        doc.text(line, 310, y, { width: 245 });
        y = doc.y;
      }
    }
    if (params.buyer.gstin) {
      doc.text(`Buyer GSTIN: ${params.buyer.gstin}`, 310, doc.y);
    }
    if (params.buyer.email) {
      doc.text(`Email: ${params.buyer.email}`, 310, doc.y);
    }

    doc.y = Math.max(sellerEndY, doc.y) + 16;

    // Items table header
    const colX = { idx: 40, desc: 65, qty: 300, unit: 345, tax: 415, total: 485 };
    const headerY = doc.y;
    doc.font("Helvetica-Bold").fontSize(9);
    doc.text("#", colX.idx, headerY);
    doc.text("Item Description", colX.desc, headerY);
    doc.text("Qty", colX.qty, headerY, { width: 35, align: "right" });
    doc.text("Rate", colX.unit, headerY, { width: 60, align: "right" });
    doc.text("GST", colX.tax, headerY, { width: 60, align: "right" });
    doc.text("Total", colX.total, headerY, { width: 70, align: "right" });

    doc
      .moveTo(40, headerY + 13)
      .lineTo(555, headerY + 13)
      .stroke();

    doc.y = headerY + 18;
    doc.font("Helvetica").fontSize(9);

    params.items.forEach((item, index) => {
      const rowY = doc.y;
      const descParts = [`${item.productName} (${item.variantTitle})`, `SKU: ${item.sku}`];
      if (item.isCustomised && item.customisation) {
        const c = item.customisation;
        descParts.push(
          `Custom Name Plate [${c.categoryKey}]: "${c.line1Text}"${c.line2Text ? ` / "${c.line2Text}"` : ""} (${c.attachmentType}, ${c.materialType}, +${formatInr(c.surchargeAmount)})`
        );
      }

      doc.text(String(index + 1), colX.idx, rowY);
      doc.text(descParts.join("\n"), colX.desc, rowY, { width: 228 });
      const descEndY = doc.y;

      doc.text(String(item.quantity), colX.qty, rowY, { width: 35, align: "right" });
      doc.text(formatInr(item.unitPrice), colX.unit, rowY, { width: 60, align: "right" });
      doc.text(`${formatInr(item.taxAmount)} (${item.taxRate}%)`, colX.tax, rowY, {
        width: 60,
        align: "right",
      });
      doc.text(formatInr(item.lineTotal), colX.total, rowY, { width: 70, align: "right" });

      doc.y = Math.max(descEndY, rowY + 16) + 6;
    });

    doc
      .moveTo(40, doc.y)
      .lineTo(555, doc.y)
      .stroke();
    doc.moveDown(0.6);

    // Totals summary
    const summaryRows: Array<[string, string, boolean?]> = [
      ["Subtotal", formatInr(params.totals.subtotal)],
    ];
    if (Number(params.totals.discountTotal) > 0) {
      summaryRows.push(["Discount", `-${formatInr(params.totals.discountTotal)}`]);
    }
    if (Number(params.totals.shippingTotal) > 0) {
      summaryRows.push(["Shipping", formatInr(params.totals.shippingTotal)]);
    }
    if (Number(params.totals.cgstTotal) > 0) {
      summaryRows.push(["CGST", formatInr(params.totals.cgstTotal)]);
    }
    if (Number(params.totals.sgstTotal) > 0) {
      summaryRows.push(["SGST", formatInr(params.totals.sgstTotal)]);
    }
    if (Number(params.totals.igstTotal) > 0) {
      summaryRows.push(["IGST", formatInr(params.totals.igstTotal)]);
    }
    summaryRows.push(["Total Tax", formatInr(params.totals.taxTotal)]);
    summaryRows.push(["Grand Total", formatInr(params.totals.grandTotal), true]);

    for (const [label, value, bold] of summaryRows) {
      const y = doc.y;
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 10 : 9);
      doc.text(label, 360, y, { width: 110, align: "right" });
      doc.text(value, 475, y, { width: 80, align: "right" });
      doc.y = y + 14;
    }

    doc.moveDown(1.2);
    doc
      .font("Helvetica")
      .fontSize(8)
      .text(
        "This is a computer-generated GST invoice and does not require a physical signature.",
        40,
        doc.y,
        { align: "center", width: 515 }
      );

    doc.end();
  });
}

/**
 * Generates or returns the cached GST PDF invoice for an order.
 * Reads exclusively from immutable `order` and `order_items` snapshots
 * (never live `ProductVariant` prices) and caches the PDF + snapshot in `storageAdapter`.
 */
export async function getOrGenerateInvoicePdf(orderId: string): Promise<InvoiceResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: {
        select: { name: true, email: true, gstin: true },
      },
      items: {
        include: {
          customisation: true,
        },
      },
      invoice: true,
    },
  });

  if (!order) {
    throw new InvoiceOrderNotFoundError(`Order ${orderId} not found`);
  }

  // Return cached PDF if already generated
  if (order.invoice && order.invoice.pdfUrl) {
    const cachedBuffer = await readCachedInvoiceBuffer(order.invoice.pdfUrl);
    if (cachedBuffer) {
      return {
        invoiceNumber: order.invoice.invoiceNumber,
        pdfBuffer: cachedBuffer,
        pdfUrl: order.invoice.pdfUrl,
      };
    }
  }

  const gstSetting = await prisma.storeSetting.findUnique({
    where: { key: "gst_config" },
  });
  const gstConfig = parseJsonSafe<GstConfig>(gstSetting?.valueJson, {});

  const shippingAddress = parseJsonSafe<ParsedAddress>(order.shippingAddressJson, {});
  const billingAddress = order.billingAddressJson
    ? parseJsonSafe<ParsedAddress>(order.billingAddressJson, shippingAddress)
    : shippingAddress;

  const issuedAt = order.invoice?.issuedAt ?? new Date();
  const invoiceNumber =
    order.invoice?.invoiceNumber ?? (await generateSequentialInvoiceNumber(issuedAt));

  const snapshotPayload = {
    invoiceNumber,
    issuedAt: issuedAt.toISOString(),
    orderId: order.id,
    orderNumber: order.orderNumber,
    orderCreatedAt: order.createdAt.toISOString(),
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    seller: {
      legalName: gstConfig.legalName?.trim() || "Anamika Garments",
      gstin: gstConfig.gstin?.trim() || undefined,
      address: gstConfig.address?.trim() || undefined,
      state: gstConfig.state?.trim() || undefined,
    },
    buyer: {
      name: billingAddress.fullName || order.customer?.name || "Customer",
      email: order.customer?.email || order.guestEmail || null,
      gstin: order.customer?.gstin || null,
      billingAddress,
      shippingAddress,
    },
    items: order.items.map((item) => ({
      sku: item.sku,
      productName: item.productName,
      variantTitle: item.variantTitle,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      taxRate: String(item.taxRate),
      taxAmount: String(item.taxAmount),
      lineTotal: String(item.lineTotal),
      isCustomised: item.isCustomised,
      customisation: item.customisation
        ? {
            line1Text: item.customisation.line1Text,
            line2Text: item.customisation.line2Text,
            categoryKey: item.customisation.categoryKey,
            attachmentType: item.customisation.attachmentType,
            materialType: item.customisation.materialType,
            surchargeAmount: String(item.customisation.surchargeAmount),
          }
        : null,
    })),
    totals: {
      subtotal: String(order.subtotal),
      discountTotal: String(order.discountTotal),
      shippingTotal: String(order.shippingTotal),
      cgstTotal: String(order.cgstTotal),
      sgstTotal: String(order.sgstTotal),
      igstTotal: String(order.igstTotal),
      taxTotal: String(order.taxTotal),
      grandTotal: String(order.grandTotal),
    },
  };

  const pdfBuffer = await renderInvoicePdfBuffer({
    invoiceNumber,
    issuedAt,
    orderNumber: order.orderNumber,
    orderCreatedAt: order.createdAt,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    seller: snapshotPayload.seller,
    buyer: snapshotPayload.buyer,
    items: snapshotPayload.items,
    totals: snapshotPayload.totals,
  });

  const pdfPut = await storageAdapter.putObject(
    `invoices/${invoiceNumber}.pdf`,
    pdfBuffer,
    "application/pdf"
  );

  // Persist immutable invoice snapshot JSON alongside the cached PDF
  await storageAdapter.putObject(
    `invoices/${invoiceNumber}.json`,
    Buffer.from(JSON.stringify(snapshotPayload, null, 2), "utf8"),
    "application/json"
  );

  if (!order.invoice) {
    await prisma.invoice.create({
      data: {
        orderId: order.id,
        invoiceNumber,
        pdfUrl: pdfPut.url,
        subtotal: order.subtotal,
        taxTotal: order.taxTotal,
        grandTotal: order.grandTotal,
        issuedAt,
      },
    });
  }

  return {
    invoiceNumber,
    pdfBuffer,
    pdfUrl: pdfPut.url,
  };
}
