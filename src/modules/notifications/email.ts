import nodemailer from "nodemailer";
import { NotificationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export type OrderEmailType =
  | "ORDER_CONFIRMED"
  | "PAYMENT_FAILED"
  | "ORDER_SHIPPED"
  | "ORDER_DELIVERED"
  | "ORDER_CANCELLED"
  | "ORDER_CANCELLATION_REQUESTED"
  | "ADMIN_NEW_ORDER"
  | "BULK_ENQUIRY";

export interface EmailDispatchResult {
  success: boolean;
  logId: string;
  error?: string;
}

const DEFAULT_MAX_ATTEMPTS = 3;

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "";
  const port = Number.parseInt(process.env.SMTP_PORT?.trim() || "587", 10);
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const from =
    process.env.SMTP_FROM?.trim() || "Anamika Garments <orders@anamikagarments.in>";
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return { host, port, user, pass, from, secure };
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildOrderEmailContent(
  type: OrderEmailType,
  payload: Record<string, unknown>
): { recipient: string; subject: string; text: string; html: string } {
  const adminFallback =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    "orders@anamikagarments.in";
  const orderNumber = String(payload.orderNumber ?? "");
  const isAdminNotification =
    type === "ADMIN_NEW_ORDER" || type === "BULK_ENQUIRY";
  const recipient = isAdminNotification
    ? String(payload.to ?? adminFallback).trim()
    : String(payload.to ?? payload.email ?? "").trim();

  switch (type) {
    case "ORDER_CONFIRMED": {
      const subject = `Order Confirmed: ${orderNumber} - Anamika Garments`;
      const grandTotal = payload.grandTotal ?? "";
      return {
        recipient,
        subject,
        text: `Thank you for your order ${orderNumber}. Total: INR ${grandTotal}.`,
        html: `<p>Thank you for your order <strong>${escapeHtml(orderNumber)}</strong>.</p><p>Order Total: INR ${escapeHtml(grandTotal)}</p>`,
      };
    }
    case "PAYMENT_FAILED": {
      const subject = `Payment Failed for Order ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your payment for order ${orderNumber} could not be completed. Please retry checkout.`,
        html: `<p>Your payment for order <strong>${escapeHtml(orderNumber)}</strong> could not be completed. Please retry checkout.</p>`,
      };
    }
    case "ORDER_SHIPPED": {
      const awb = String(payload.awb ?? "");
      const courier = String(payload.courierName ?? "");
      const trackingUrl = String(payload.trackingUrl ?? "");
      const subject = `Order Shipped: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your order ${orderNumber} has shipped via ${courier}. AWB: ${awb}. ${trackingUrl}`,
        html: `<p>Your order <strong>${escapeHtml(orderNumber)}</strong> has been shipped via ${escapeHtml(courier)}.</p><p>AWB: ${escapeHtml(awb)}</p>${trackingUrl ? `<p><a href="${escapeHtml(trackingUrl)}">Track Shipment</a></p>` : ""}`,
      };
    }
    case "ORDER_DELIVERED": {
      const subject = `Order Delivered: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your order ${orderNumber} has been delivered. Thank you for shopping with Anamika Garments.`,
        html: `<p>Your order <strong>${escapeHtml(orderNumber)}</strong> has been delivered. Thank you for shopping with Anamika Garments.</p>`,
      };
    }
    case "ORDER_CANCELLED": {
      const note = String(payload.note ?? "").trim();
      const subject = `Order Cancelled: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your order ${orderNumber} has been cancelled.${note ? ` Note: ${note}` : ""}`,
        html: `<p>Your order <strong>${escapeHtml(orderNumber)}</strong> has been cancelled.</p>${note ? `<p>Note: ${escapeHtml(note)}</p>` : ""}`,
      };
    }
    case "ORDER_CANCELLATION_REQUESTED": {
      const reason = String(payload.reason ?? "").trim();
      const subject = `Cancellation Request Received: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `We have received your cancellation request for order ${orderNumber}.${reason ? ` Reason: ${reason}` : ""}`,
        html: `<p>We have received your cancellation request for order <strong>${escapeHtml(orderNumber)}</strong>.</p>${reason ? `<p>Reason: ${escapeHtml(reason)}</p>` : ""}`,
      };
    }
    case "ADMIN_NEW_ORDER": {
      const subject = `New Order Received: ${orderNumber}`;
      const grandTotal = payload.grandTotal ?? "";
      return {
        recipient,
        subject,
        text: `New order ${orderNumber} received. Total: INR ${grandTotal}.`,
        html: `<p>New order <strong>${escapeHtml(orderNumber)}</strong> received. Total: INR ${escapeHtml(grandTotal)}.</p>`,
      };
    }
    case "BULK_ENQUIRY": {
      const org = String(payload.organisationName ?? payload.contactName ?? "Customer");
      const subject = `New Bulk / Institutional Enquiry from ${org}`;
      return {
        recipient,
        subject,
        text: `A new bulk enquiry has been submitted by ${org}.`,
        html: `<p>A new bulk enquiry has been submitted by <strong>${escapeHtml(org)}</strong>.</p>`,
      };
    }
  }
}

async function sendEmailWithRetry(params: {
  recipient: string;
  subject: string;
  template: string;
  text: string;
  html: string;
  maxAttempts?: number;
}): Promise<EmailDispatchResult> {
  const maxAttempts = params.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;

  const log = await prisma.notificationLog.create({
    data: {
      channel: "EMAIL",
      recipient: params.recipient || "(missing)",
      subject: params.subject,
      template: params.template,
      status: NotificationStatus.PENDING,
    },
  });

  if (!params.recipient) {
    const errorMsg = "Missing recipient email address";
    await prisma.notificationLog.update({
      where: { id: log.id },
      data: { status: NotificationStatus.FAILED, error: errorMsg },
    });
    return { success: false, logId: log.id, error: errorMsg };
  }

  const smtp = getSmtpConfig();
  if (!smtp.host) {
    const errorMsg = "SMTP_HOST is not configured";
    await prisma.notificationLog.update({
      where: { id: log.id },
      data: { status: NotificationStatus.FAILED, error: errorMsg },
    });
    return { success: false, logId: log.id, error: errorMsg };
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
  });

  let lastError = "Unknown email delivery error";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await transporter.sendMail({
        from: smtp.from,
        to: params.recipient,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });

      await prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: NotificationStatus.SENT,
          sentAt: new Date(),
          error: null,
        },
      });

      return { success: true, logId: log.id };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  await prisma.notificationLog.update({
    where: { id: log.id },
    data: {
      status: NotificationStatus.FAILED,
      error: lastError,
    },
  });

  return { success: false, logId: log.id, error: lastError };
}

/**
 * Sends a transactional order or enquiry email via Nodemailer SMTP with retry
 * and logs the final delivery status to `notification_logs`.
 */
export async function sendOrderEmail(
  type: OrderEmailType,
  payload: Record<string, unknown>
): Promise<EmailDispatchResult> {
  const content = buildOrderEmailContent(type, payload);
  return sendEmailWithRetry({
    recipient: content.recipient,
    subject: content.subject,
    template: type,
    text: content.text,
    html: content.html,
  });
}

/**
 * Sends a password reset email with retry and logs to `notification_logs`.
 */
export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string
): Promise<EmailDispatchResult> {
  const recipient = to.trim().toLowerCase();
  const subject = "Reset your Anamika Garments password";
  const text = `We received a request to reset your password. Use the link below within 1 hour:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;
  const html = `<p>We received a request to reset your password. Use the link below within 1 hour:</p><p><a href="${escapeHtml(resetUrl)}">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p>`;

  return sendEmailWithRetry({
    recipient,
    subject,
    template: "PASSWORD_RESET",
    text,
    html,
  });
}
