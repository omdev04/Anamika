"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, KeyRound, Mail, Send, ShieldAlert, Truck } from "lucide-react";

export interface MaskedCredentialSummary {
  configured: boolean;
  isActive: boolean;
  updatedAt: string | null;
  fields: Record<string, string>;
}

export interface SmtpSettingsSummary {
  configured: boolean;
  isActive: boolean;
  host: string;
  port: string;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  adminNotificationEmail: string;
}

export interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorName: string;
  createdAt: string;
}

export function SettingsClient({
  initialCredentials,
  initialSmtp,
  initialAuditLogs,
  isOwner,
  dbOffline,
}: {
  initialCredentials: {
    RAZORPAY: MaskedCredentialSummary;
    NIMBUSPOST: MaskedCredentialSummary;
  };
  initialSmtp: SmtpSettingsSummary;
  initialAuditLogs: AuditLogRow[];
  isOwner: boolean;
  dbOffline: boolean;
}) {
  const [rzpKeyId, setRzpKeyId] = useState(initialCredentials.RAZORPAY.fields.keyId ?? "");
  const [rzpKeySecret, setRzpKeySecret] = useState(
    initialCredentials.RAZORPAY.fields.keySecret ?? ""
  );
  const [rzpWebhookSecret, setRzpWebhookSecret] = useState(
    initialCredentials.RAZORPAY.fields.webhookSecret ?? ""
  );

  const [nimbusEmail, setNimbusEmail] = useState(initialCredentials.NIMBUSPOST.fields.email ?? "");
  const [nimbusPassword, setNimbusPassword] = useState(
    initialCredentials.NIMBUSPOST.fields.password ?? ""
  );
  const [nimbusWebhook, setNimbusWebhook] = useState(
    initialCredentials.NIMBUSPOST.fields.webhookSecret ?? ""
  );

  const [smtpHost, setSmtpHost] = useState(initialSmtp.host);
  const [smtpPort, setSmtpPort] = useState(initialSmtp.port);
  const [smtpSecure, setSmtpSecure] = useState(initialSmtp.secure);
  const [smtpUser, setSmtpUser] = useState(initialSmtp.user);
  const [smtpPass, setSmtpPass] = useState(initialSmtp.pass);
  const [smtpFromName, setSmtpFromName] = useState(initialSmtp.fromName);
  const [smtpFromEmail, setSmtpFromEmail] = useState(initialSmtp.fromEmail);
  const [smtpReplyTo, setSmtpReplyTo] = useState(initialSmtp.replyTo);
  const [smtpAdminEmail, setSmtpAdminEmail] = useState(initialSmtp.adminNotificationEmail);
  const [smtpActive, setSmtpActive] = useState(initialSmtp.isActive);
  const [testEmailTo, setTestEmailTo] = useState(initialSmtp.adminNotificationEmail);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  const [message, setMessage] = useState<string | null>(null);

  function applySmtpPreset(preset: "hostinger" | "gmail") {
    if (preset === "hostinger") {
      setSmtpHost("smtp.hostinger.com");
      setSmtpPort("465");
      setSmtpSecure(true);
    } else {
      setSmtpHost("smtp.gmail.com");
      setSmtpPort("587");
      setSmtpSecure(false);
    }
  }

  async function saveSmtp(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSavingSmtp(true);
    try {
      const res = await fetch("/api/admin/settings/smtp", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          host: smtpHost,
          port: Number(smtpPort) || 465,
          secure: smtpSecure,
          user: smtpUser,
          pass: smtpPass,
          fromName: smtpFromName,
          fromEmail: smtpFromEmail,
          replyTo: smtpReplyTo,
          adminNotificationEmail: smtpAdminEmail,
          isActive: smtpActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Failed to save SMTP configuration");
        return;
      }
      if (json.fields?.pass) setSmtpPass(json.fields.pass);
      setMessage("SMTP email settings encrypted (AES-256-GCM) and saved.");
    } finally {
      setSavingSmtp(false);
    }
  }

  async function handleSendTestEmail() {
    setMessage(null);
    setSendingTest(true);
    try {
      const res = await fetch("/api/admin/settings/smtp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: testEmailTo }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setMessage(json.error || "Failed to send test email. Check SMTP host, port, and password.");
        return;
      }
      setMessage(`Test email sent to ${testEmailTo} successfully.`);
    } finally {
      setSendingTest(false);
    }
  }

  async function saveProvider(provider: "RAZORPAY" | "NIMBUSPOST", e: FormEvent) {
    e.preventDefault();
    setMessage(null);

    const payload =
      provider === "RAZORPAY"
        ? {
            provider,
            keyId: rzpKeyId,
            keySecret: rzpKeySecret,
            webhookSecret: rzpWebhookSecret,
          }
        : {
            provider,
            email: nimbusEmail,
            password: nimbusPassword,
            webhookSecret: nimbusWebhook,
          };

    const res = await fetch("/api/admin/settings/credentials", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || `Failed to update ${provider} credentials`);
      return;
    }
    setMessage(`${provider} credentials encrypted (AES-256-GCM) and saved to audit log.`);
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {!isOwner && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Only the <strong>OWNER</strong> role may replace encrypted Razorpay or NimbusPost
            integration credentials.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={(e) => saveProvider("RAZORPAY", e)}
          className="rounded-2xl border border-brand-border bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-secondary" />
            <h2 className="font-heading text-base font-bold text-brand-primary">
              Razorpay Credentials
            </h2>
          </div>
          <label className="block text-xs font-semibold text-brand-primary">
            Key ID
            <input
              type="text"
              value={rzpKeyId}
              onChange={(e) => setRzpKeyId(e.target.value)}
              placeholder="rzp_live_..."
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-brand-primary">
            Key Secret
            <input
              type="password"
              value={rzpKeySecret}
              onChange={(e) => setRzpKeySecret(e.target.value)}
              placeholder="Enter new secret to replace"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-brand-primary">
            Webhook Secret
            <input
              type="password"
              value={rzpWebhookSecret}
              onChange={(e) => setRzpWebhookSecret(e.target.value)}
              placeholder="Enter webhook secret"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={!isOwner || dbOffline}
            className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
          >
            Save Encrypted Razorpay Keys
          </button>
        </form>

        <div className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand-secondary" />
              <h2 className="font-heading text-base font-bold text-brand-primary">
                Shipping Providers (Universal Engine)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-brand-muted">
              All shipping providers (<strong>NimbusPost</strong>, <strong>Shiprocket</strong>,{" "}
              <strong>Delhivery</strong>, <strong>DTDC</strong>, <strong>Blue Dart</strong>,{" "}
              <strong>Xpressbees</strong>, and Custom APIs) are now managed in one unified place
              under <strong>Shipping → Shipping Providers</strong>.
            </p>
          </div>
          <div>
            <Link
              href="/admin/shipping"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text transition hover:opacity-90"
            >
              <span>Manage Shipping Providers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-brand-border bg-white p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-brand-secondary" />
            <h2 className="font-heading text-base font-bold text-brand-primary">
              Email SMTP Setup &amp; Transactional Templates
            </h2>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              initialSmtp.configured && smtpActive
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {initialSmtp.configured && smtpActive ? "Active" : "Needs Setup"}
          </span>
        </div>

        <p className="text-xs text-brand-muted">
          Configure your <strong>Outgoing Mail Server (SMTP / Outbox)</strong> for{" "}
          <strong>Sign Up Welcome</strong>, <strong>Forgot Password</strong>, <strong>OTP Verification</strong>,{" "}
          <strong>Order Confirmation &amp; GST Invoice</strong>, <strong>Shipping AWB Tracking</strong>, and <strong>Admin Alerts</strong>.
        </p>

        <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3 text-xs text-brand-primary space-y-1.5">
          <p className="font-semibold">Hostinger Email Setup (Outbox vs Inbox):</p>
          <p className="text-brand-muted">
            • <strong>Outbox (SMTP — required here):</strong> Used by the website to send OTPs, invoices, and alerts via{" "}
            <code className="font-mono text-brand-primary">smtp.hostinger.com</code> (Port <code className="font-mono text-brand-primary">465</code>, SSL/TLS ON).
          </p>
          <p className="text-brand-muted">
            • <strong>Inbox (IMAP — no setup needed here):</strong> Customer replies &amp; incoming emails stay in your{" "}
            <code className="font-mono text-brand-primary">mail.hostinger.com</code> inbox. Just set <strong>Reply-To Inbox</strong> &amp; <strong>Admin Alert Email</strong> below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-brand-muted">Quick Presets:</span>
          <button
            type="button"
            onClick={() => applySmtpPreset("hostinger")}
            className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition ${
              smtpHost.includes("hostinger")
                ? "border-brand-primary bg-brand-primary text-white"
                : "border-brand-border bg-white text-brand-primary hover:bg-brand-surface"
            }`}
          >
            Hostinger Email (smtp.hostinger.com:465)
          </button>
          <button
            type="button"
            onClick={() => applySmtpPreset("gmail")}
            className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition ${
              smtpHost.includes("gmail")
                ? "border-brand-primary bg-brand-primary text-white"
                : "border-brand-border bg-white text-brand-primary hover:bg-brand-surface"
            }`}
          >
            Gmail App Password (smtp.gmail.com:587)
          </button>
        </div>

        <form onSubmit={saveSmtp} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-semibold text-brand-primary">
              SMTP Host (Outbox) *
              <input
                type="text"
                required
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.hostinger.com"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              SMTP Port *
              <input
                type="number"
                required
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="465"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
              />
            </label>
            <label className="flex min-h-[44px] items-center gap-2 pt-5 text-xs font-semibold text-brand-primary">
              <input
                type="checkbox"
                checked={smtpSecure}
                onChange={(e) => setSmtpSecure(e.target.checked)}
                className="h-4 w-4 rounded border-brand-border accent-brand-primary"
              />
              Use SSL/TLS (Port 465)
            </label>

            <label className="block text-xs font-semibold text-brand-primary">
              SMTP Username (Full Hostinger Email) *
              <input
                type="text"
                required
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                placeholder="orders@anamikagarments.in"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              SMTP Password *
              <input
                type="password"
                value={smtpPass}
                onChange={(e) => setSmtpPass(e.target.value)}
                placeholder="Enter Hostinger email password"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
              />
            </label>
            <label className="flex min-h-[44px] items-center gap-2 pt-5 text-xs font-semibold text-brand-primary">
              <input
                type="checkbox"
                checked={smtpActive}
                onChange={(e) => setSmtpActive(e.target.checked)}
                className="h-4 w-4 rounded border-brand-border accent-brand-primary"
              />
              Enable Outgoing Emails
            </label>

            <label className="block text-xs font-semibold text-brand-primary">
              Sender Name
              <input
                type="text"
                value={smtpFromName}
                onChange={(e) => setSmtpFromName(e.target.value)}
                placeholder="Anamika Garments"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              From Email (Same as Hostinger Email) *
              <input
                type="email"
                required
                value={smtpFromEmail}
                onChange={(e) => setSmtpFromEmail(e.target.value)}
                placeholder="orders@anamikagarments.in"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Reply-To Inbox Email (Where customer replies go)
              <input
                type="email"
                value={smtpReplyTo}
                onChange={(e) => setSmtpReplyTo(e.target.value)}
                placeholder="support@anamikagarments.in"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Admin Alert Inbox Email *
              <input
                type="email"
                required
                value={smtpAdminEmail}
                onChange={(e) => setSmtpAdminEmail(e.target.value)}
                placeholder="anamika.cloth@gmail.com"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-border pt-4">
            <button
              type="submit"
              disabled={!isOwner || dbOffline || savingSmtp}
              className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              {savingSmtp ? "Saving..." : "Save Encrypted SMTP Settings"}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="email"
                aria-label="Test email recipient"
                value={testEmailTo}
                onChange={(e) => setTestEmailTo(e.target.value)}
                placeholder="test@example.com"
                className="min-h-[42px] rounded-xl border border-brand-border px-3 text-xs"
              />
              <button
                type="button"
                disabled={dbOffline || sendingTest || !testEmailTo}
                onClick={handleSendTestEmail}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-brand-primary bg-white px-4 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sendingTest ? "Sending..." : "Send Test Email"}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-brand-border bg-white p-5">
        <h2 className="font-heading text-base font-bold text-brand-primary">Security Audit Log</h2>
        {initialAuditLogs.length === 0 ? (
          <p className="mt-3 text-xs text-brand-muted">No audit log events recorded yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-xs">
            {initialAuditLogs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-brand-primary">{log.action}</span>
                  <span className="text-brand-muted">
                    {" "}
                    • {log.entityType} {log.entityId ? `(${log.entityId})` : ""} •{" "}
                    {log.actorName}
                  </span>
                </div>
                <span className="text-brand-muted">
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
