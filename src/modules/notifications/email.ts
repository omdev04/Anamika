import nodemailer from "nodemailer";
import { NotificationStatus } from "@prisma/client";
import { decryptSecret } from "@/lib/crypto";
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

export interface SmtpRuntimeConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  replyTo: string;
  adminNotificationEmail: string;
}

export const SMTP_SETTING_KEY = "smtp_config";
const DEFAULT_MAX_ATTEMPTS = 3;

function getEnvSmtpConfig(): SmtpRuntimeConfig {
  const host = process.env.SMTP_HOST?.trim() || "";
  const port = Number.parseInt(process.env.SMTP_PORT?.trim() || "587", 10);
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const from =
    process.env.SMTP_FROM?.trim() || "Anamika Garments <anamika.cloth@gmail.com>";
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const adminNotificationEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || "anamika.cloth@gmail.com";

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    replyTo: adminNotificationEmail,
    adminNotificationEmail,
  };
}

/**
 * Resolves SMTP configuration from encrypted `StoreSetting` (`smtp_config`)
 * first, falling back to environment variables (`SMTP_*`).
 */
export async function resolveSmtpConfig(): Promise<SmtpRuntimeConfig> {
  const fallback = getEnvSmtpConfig();
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { key: SMTP_SETTING_KEY },
      select: { valueJson: true },
    });
    if (!row?.valueJson) return fallback;

    const parsed = JSON.parse(row.valueJson) as {
      encryptedPayload?: string;
      isActive?: boolean;
    };
    if (parsed.isActive === false || !parsed.encryptedPayload) {
      return fallback;
    }

    const raw = decryptSecret(parsed.encryptedPayload);
    const cfg = JSON.parse(raw) as {
      host?: string;
      port?: number;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromName?: string;
      fromEmail?: string;
      replyTo?: string;
      adminNotificationEmail?: string;
    };

    const host = cfg.host?.trim() || fallback.host;
    const port = Number(cfg.port) || fallback.port;
    const secure = typeof cfg.secure === "boolean" ? cfg.secure : port === 465;
    const user = cfg.user?.trim() || fallback.user;
    const pass = cfg.pass || fallback.pass;
    const fromEmail = cfg.fromEmail?.trim() || user || "anamika.cloth@gmail.com";
    const fromName = cfg.fromName?.trim() || "Anamika Garments";
    const from = `${fromName} <${fromEmail}>`;
    const replyTo = cfg.replyTo?.trim() || cfg.adminNotificationEmail?.trim() || fromEmail;
    const adminNotificationEmail =
      cfg.adminNotificationEmail?.trim() || fromEmail || fallback.adminNotificationEmail;

    return { host, port, secure, user, pass, from, replyTo, adminNotificationEmail };
  } catch {
    return fallback;
  }
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getAppBaseUrl(): string {
  return (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

/**
 * Wraps email body content in a responsive Anamika Garments branded HTML shell.
 */
export function wrapBrandedEmail(params: {
  title: string;
  preheader?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:24px 0 8px;">
          <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background-color:#7A1741;color:#FFFFFF;font-family:Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:999px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FCF8F5;font-family:Arial,Helvetica,sans-serif;color:#24141B;">
  ${params.preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(params.preheader)}</div>` : ""}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FCF8F5;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5D6CE;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#5E1031;padding:22px 28px;border-bottom:3px solid #D5892E;">
              <div style="font-size:20px;font-weight:700;letter-spacing:0.06em;color:#FFFFFF;">ANAMIKA GARMENTS</div>
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#FDE68A;margin-top:4px;">Style | Comfort | Confidence</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-size:14px;line-height:1.6;color:#24141B;">
              <h1 style="margin:0 0 14px;font-size:20px;color:#7A1741;">${escapeHtml(params.title)}</h1>
              ${params.bodyHtml}
              ${ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F4ECE6;padding:18px 28px;border-top:1px solid #E5D6CE;font-size:12px;color:#6B4D59;line-height:1.5;">
              <div><strong>Anamika Garments</strong> &bull; Medical Aprons, OT Scrubs, Nursing Uniforms &amp; Custom Name Plates</div>
              <div style="margin-top:4px;">Support: <a href="mailto:anamika.cloth@gmail.com" style="color:#7A1741;">anamika.cloth@gmail.com</a> &bull; Phone: +91 9834448250</div>
              <div style="margin-top:6px;font-size:11px;">Policy: Replacement/exchange is available only if the wrong product is delivered. Please verify sizes on our Size Chart before ordering.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildOrderEmailContent(
  type: OrderEmailType,
  payload: Record<string, unknown>,
  adminFallback: string
): { recipient: string; subject: string; text: string; html: string } {
  const orderNumber = String(payload.orderNumber ?? "");
  const isAdminNotification =
    type === "ADMIN_NEW_ORDER" || type === "BULK_ENQUIRY";
  const recipient = isAdminNotification
    ? String(payload.to ?? adminFallback).trim()
    : String(payload.to ?? payload.email ?? "").trim();

  const baseUrl = getAppBaseUrl();
  const trackUrl = `${baseUrl}/track-order`;
  const invoiceUrl = orderNumber ? `${baseUrl}/api/orders/${encodeURIComponent(orderNumber)}/invoice` : "";

  switch (type) {
    case "ORDER_CONFIRMED": {
      const subject = `Order Confirmed & Invoice: ${orderNumber} - Anamika Garments`;
      const grandTotal = String(payload.grandTotal ?? "");
      return {
        recipient,
        subject,
        text: `Thank you for your order ${orderNumber}. Total Paid: INR ${grandTotal}. Your order will be packed and dispatched on the next business day. Track your order at ${trackUrl}`,
        html: wrapBrandedEmail({
          title: `Order Confirmed: ${orderNumber}`,
          preheader: `Thank you for your order ${orderNumber}. Total INR ${grandTotal}.`,
          bodyHtml: `
            <p style="margin:0 0 12px;">Thank you for shopping with <strong>Anamika Garments</strong>. Your online payment has been verified and your order is confirmed.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background-color:#FCF8F5;border:1px solid #E5D6CE;border-radius:10px;margin:14px 0;font-size:13px;">
              <tr><td style="color:#6B4D59;">Order Number</td><td align="right" style="font-weight:700;color:#7A1741;">${escapeHtml(orderNumber)}</td></tr>
              <tr><td style="color:#6B4D59;">Total Amount Paid</td><td align="right" style="font-weight:700;">INR ${escapeHtml(grandTotal)}</td></tr>
              <tr><td style="color:#6B4D59;">Dispatch Schedule</td><td align="right;">Next business day packing &amp; shipping</td></tr>
            </table>
            ${invoiceUrl ? `<p style="margin:12px 0 0;font-size:13px;">You can also download your GST Invoice PDF directly: <a href="${escapeHtml(invoiceUrl)}" style="color:#7A1741;font-weight:700;">Download GST Invoice</a></p>` : ""}
          `,
          ctaLabel: "Track Your Order",
          ctaUrl: trackUrl,
        }),
      };
    }
    case "PAYMENT_FAILED": {
      const subject = `Payment Incomplete for Order ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your payment for order ${orderNumber} could not be completed. Please retry checkout at ${baseUrl}/checkout.`,
        html: wrapBrandedEmail({
          title: `Payment Incomplete (${orderNumber})`,
          bodyHtml: `<p style="margin:0 0 12px;">Your online payment for order <strong>${escapeHtml(orderNumber)}</strong> could not be completed. No amount has been charged, or any pending hold will auto-reverse.</p><p style="margin:0;">Please return to checkout to complete your order.</p>`,
          ctaLabel: "Retry Checkout",
          ctaUrl: `${baseUrl}/checkout`,
        }),
      };
    }
    case "ORDER_SHIPPED": {
      const awb = String(payload.awb ?? "");
      const courier = String(payload.courierName ?? "Courier Partner");
      const trackingUrl = String(payload.trackingUrl ?? trackUrl);
      const subject = `Order Shipped: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your order ${orderNumber} has shipped via ${courier}. AWB: ${awb}. Track here: ${trackingUrl}`,
        html: wrapBrandedEmail({
          title: `Your Order Has Shipped!`,
          bodyHtml: `
            <p style="margin:0 0 12px;">Great news! Your order <strong>${escapeHtml(orderNumber)}</strong> has been packed and handed over to <strong>${escapeHtml(courier)}</strong>.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background-color:#FCF8F5;border:1px solid #E5D6CE;border-radius:10px;margin:14px 0;font-size:13px;">
              <tr><td style="color:#6B4D59;">Courier Partner</td><td align="right" style="font-weight:700;">${escapeHtml(courier)}</td></tr>
              <tr><td style="color:#6B4D59;">AWB / Tracking ID</td><td align="right" style="font-weight:700;color:#7A1741;">${escapeHtml(awb)}</td></tr>
            </table>
          `,
          ctaLabel: "Track Shipment",
          ctaUrl: trackingUrl || trackUrl,
        }),
      };
    }
    case "ORDER_DELIVERED": {
      const subject = `Order Delivered: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your order ${orderNumber} has been delivered. Thank you for choosing Anamika Garments.`,
        html: wrapBrandedEmail({
          title: `Order Delivered (${orderNumber})`,
          bodyHtml: `<p style="margin:0 0 12px;">Your order <strong>${escapeHtml(orderNumber)}</strong> has been delivered.</p><p style="margin:0;">If you received the wrong product by mistake, please contact us within 48 hours with unboxing photos for a replacement.</p>`,
          ctaLabel: "View Order Details",
          ctaUrl: trackUrl,
        }),
      };
    }
    case "ORDER_CANCELLED": {
      const note = String(payload.note ?? "").trim();
      const subject = `Order Cancelled: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `Your order ${orderNumber} has been cancelled.${note ? ` Note: ${note}` : ""}`,
        html: wrapBrandedEmail({
          title: `Order Cancelled (${orderNumber})`,
          bodyHtml: `<p style="margin:0 0 12px;">Your order <strong>${escapeHtml(orderNumber)}</strong> has been cancelled.</p>${note ? `<p style="margin:0;">Note: ${escapeHtml(note)}</p>` : ""}`,
        }),
      };
    }
    case "ORDER_CANCELLATION_REQUESTED": {
      const reason = String(payload.reason ?? "").trim();
      const subject = `Cancellation Request Received: ${orderNumber} - Anamika Garments`;
      return {
        recipient,
        subject,
        text: `We have received your cancellation request for order ${orderNumber}.${reason ? ` Reason: ${reason}` : ""}`,
        html: wrapBrandedEmail({
          title: `Cancellation Request Received`,
          bodyHtml: `<p style="margin:0 0 12px;">We have received your cancellation request for order <strong>${escapeHtml(orderNumber)}</strong>. Our team will review and update you shortly.</p>${reason ? `<p style="margin:0;">Reason: ${escapeHtml(reason)}</p>` : ""}`,
        }),
      };
    }
    case "ADMIN_NEW_ORDER": {
      const subject = `New Order Received: ${orderNumber}`;
      const grandTotal = String(payload.grandTotal ?? "");
      return {
        recipient,
        subject,
        text: `New paid order ${orderNumber} received. Total: INR ${grandTotal}. View in Admin Panel: ${baseUrl}/admin/orders`,
        html: wrapBrandedEmail({
          title: `New Order Alert: ${orderNumber}`,
          bodyHtml: `<p style="margin:0 0 12px;">A new order <strong>${escapeHtml(orderNumber)}</strong> has been placed for <strong>INR ${escapeHtml(grandTotal)}</strong>.</p>`,
          ctaLabel: "Open Admin Orders",
          ctaUrl: `${baseUrl}/admin/orders`,
        }),
      };
    }
    case "BULK_ENQUIRY": {
      const org = String(payload.organisationName ?? payload.contactName ?? "Customer");
      const subject = `New Bulk / Institutional Enquiry from ${org}`;
      return {
        recipient,
        subject,
        text: `A new bulk enquiry has been submitted by ${org}. View in Admin Panel: ${baseUrl}/admin/bulk-enquiries`,
        html: wrapBrandedEmail({
          title: `New Bulk Enquiry`,
          bodyHtml: `<p style="margin:0 0 12px;">A new institutional / bulk uniform enquiry has been submitted by <strong>${escapeHtml(org)}</strong>.</p>`,
          ctaLabel: "View Bulk Enquiries",
          ctaUrl: `${baseUrl}/admin/bulk-enquiries`,
        }),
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

  const smtp = await resolveSmtpConfig();
  if (!smtp.host) {
    const errorMsg = "SMTP host is not configured (configure in Admin Settings or .env)";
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
        replyTo: smtp.replyTo,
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
  const smtp = await resolveSmtpConfig();
  const content = buildOrderEmailContent(type, payload, smtp.adminNotificationEmail);
  return sendEmailWithRetry({
    recipient: content.recipient,
    subject: content.subject,
    template: type,
    text: content.text,
    html: content.html,
  });
}

/**
 * Sends a branded Welcome / Registration confirmation email on customer sign up.
 */
export async function sendWelcomeEmail(to: string, name: string): Promise<EmailDispatchResult> {
  const recipient = to.trim().toLowerCase();
  const safeName = name.trim() || "Customer";
  const baseUrl = getAppBaseUrl();
  const subject = "Welcome to Anamika Garments!";
  const text = `Hello ${safeName},\n\nWelcome to Anamika Garments! Your customer account is now active. Browse medical aprons, OT scrubs, nursing uniforms, and custom name plates at ${baseUrl}/shop.`;
  const html = wrapBrandedEmail({
    title: `Welcome, ${safeName}!`,
    preheader: "Your Anamika Garments account is ready.",
    bodyHtml: `
      <p style="margin:0 0 12px;">Thank you for creating an account with <strong>Anamika Garments</strong>.</p>
      <p style="margin:0 0 12px;">From your account you can track orders in real time, download GST tax invoices, and manage saved hospital or clinic delivery addresses.</p>
    `,
    ctaLabel: "Start Shopping",
    ctaUrl: `${baseUrl}/shop`,
  });

  return sendEmailWithRetry({
    recipient,
    subject,
    template: "WELCOME_SIGNUP",
    text,
    html,
  });
}

/**
 * Sends a branded password reset email with retry and logs to `notification_logs`.
 */
export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string
): Promise<EmailDispatchResult> {
  const recipient = to.trim().toLowerCase();
  const subject = "Reset your Anamika Garments password";
  const text = `We received a request to reset your password. Use the link below within 1 hour:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;
  const html = wrapBrandedEmail({
    title: "Password Reset Request",
    preheader: "Use this link within 1 hour to reset your password.",
    bodyHtml: `
      <p style="margin:0 0 12px;">We received a request to reset the password for your Anamika Garments account. Click the button below within <strong>1 hour</strong> to set a new password:</p>
      <p style="margin:12px 0 0;font-size:12px;color:#6B4D59;">If you did not request this reset, you can safely ignore this email.</p>
    `,
    ctaLabel: "Reset Password",
    ctaUrl: resetUrl,
  });

  return sendEmailWithRetry({
    recipient,
    subject,
    template: "PASSWORD_RESET",
    text,
    html,
  });
}

/**
 * Sends a branded 6-digit OTP email for verification or security confirmation.
 */
export async function sendOtpEmail(
  to: string,
  otpCode: string,
  purpose = "Account Verification"
): Promise<EmailDispatchResult> {
  const recipient = to.trim().toLowerCase();
  const subject = `${otpCode} is your Anamika Garments OTP (${purpose})`;
  const text = `Your One-Time Password (OTP) for ${purpose} is: ${otpCode}. This code is valid for 10 minutes. Do not share this OTP with anyone.`;
  const html = wrapBrandedEmail({
    title: `${purpose} OTP`,
    preheader: `Your verification code is ${otpCode}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Use the One-Time Password (OTP) below to complete <strong>${escapeHtml(purpose)}</strong>:</p>
      <div style="margin:18px 0;padding:16px;text-align:center;background-color:#FCF8F5;border:2px dashed #7A1741;border-radius:12px;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:0.28em;color:#7A1741;">
        ${escapeHtml(otpCode)}
      </div>
      <p style="margin:0;font-size:12px;color:#6B4D59;">This OTP expires in 10 minutes. Never share it with anyone.</p>
    `,
  });

  return sendEmailWithRetry({
    recipient,
    subject,
    template: "OTP_VERIFICATION",
    text,
    html,
  });
}

/**
 * Sends a live SMTP verification test email from Admin Settings.
 */
export async function sendTestSmtpEmail(to: string): Promise<EmailDispatchResult> {
  const recipient = to.trim().toLowerCase();
  const subject = "SMTP Test Successful — Anamika Garments";
  const text = "Your Anamika Garments SMTP configuration is working properly.";
  const html = wrapBrandedEmail({
    title: "SMTP Configuration Verified",
    preheader: "Your store email server is ready.",
    bodyHtml: `
      <p style="margin:0 0 12px;">Congratulations! Your <strong>Anamika Garments</strong> SMTP email configuration is active and delivering emails properly.</p>
      <p style="margin:0;">Customer sign-up welcomes, password resets, OTPs, order confirmations, GST invoice links, and shipping updates will be sent automatically using this server.</p>
    `,
  });

  return sendEmailWithRetry({
    recipient,
    subject,
    template: "SMTP_TEST",
    text,
    html,
    maxAttempts: 1,
  });
}
