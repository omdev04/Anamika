"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";

export interface MaskedCredentialSummary {
  configured: boolean;
  isActive: boolean;
  updatedAt: string | null;
  fields: Record<string, string>;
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
  initialAuditLogs,
  isOwner,
  dbOffline,
}: {
  initialCredentials: {
    RAZORPAY: MaskedCredentialSummary;
    NIMBUSPOST: MaskedCredentialSummary;
  };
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

  const [message, setMessage] = useState<string | null>(null);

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

        <form
          onSubmit={(e) => saveProvider("NIMBUSPOST", e)}
          className="rounded-2xl border border-brand-border bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-secondary" />
            <h2 className="font-heading text-base font-bold text-brand-primary">
              NimbusPost Credentials
            </h2>
          </div>
          <label className="block text-xs font-semibold text-brand-primary">
            Account Email
            <input
              type="email"
              value={nimbusEmail}
              onChange={(e) => setNimbusEmail(e.target.value)}
              placeholder="dispatch@anamikagarments.in"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-brand-primary">
            API Password
            <input
              type="password"
              value={nimbusPassword}
              onChange={(e) => setNimbusPassword(e.target.value)}
              placeholder="Enter password to replace"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-brand-primary">
            Webhook Secret
            <input
              type="password"
              value={nimbusWebhook}
              onChange={(e) => setNimbusWebhook(e.target.value)}
              placeholder="Optional HMAC secret"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={!isOwner || dbOffline}
            className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
          >
            Save Encrypted NimbusPost Keys
          </button>
        </form>
      </div>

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
