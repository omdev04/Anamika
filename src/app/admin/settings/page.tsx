import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { decryptSecret, maskSecret } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { listAuditLogs } from "@/modules/audit/service";
import { SMTP_SETTING_KEY } from "@/modules/notifications/email";
import {
  SettingsClient,
  type AuditLogRow,
  type MaskedCredentialSummary,
  type SmtpSettingsSummary,
} from "./SettingsClient";

function safeDecryptFields(encryptedPayload: string): Record<string, string> {
  try {
    return JSON.parse(decryptSecret(encryptedPayload)) as Record<string, string>;
  } catch {
    return {};
  }
}

export default async function AdminSettingsPage() {
  const ctx = await getAdminPageContext("/admin/settings", "settings:read");
  const isOwner = ctx.user ? ctx.user.roles.includes("OWNER") : false;

  const credentials: {
    RAZORPAY: MaskedCredentialSummary;
    NIMBUSPOST: MaskedCredentialSummary;
  } = {
    RAZORPAY: {
      configured: false,
      isActive: false,
      updatedAt: null,
      fields: { keyId: "", keySecret: "", webhookSecret: "" },
    },
    NIMBUSPOST: {
      configured: false,
      isActive: false,
      updatedAt: null,
      fields: { email: "", password: "", webhookSecret: "" },
    },
  };
  let smtpSettings: SmtpSettingsSummary = {
    configured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
    isActive: true,
    host: process.env.SMTP_HOST?.trim() || "smtp.hostinger.com",
    port: process.env.SMTP_PORT?.trim() || "465",
    secure: process.env.SMTP_HOST ? process.env.SMTP_SECURE === "true" : true,
    user: process.env.SMTP_USER?.trim() || "",
    pass: "",
    fromName: "Anamika Garments",
    fromEmail: "",
    replyTo: "anamika.cloth@gmail.com",
    adminNotificationEmail: "anamika.cloth@gmail.com",
  };
  let auditLogs: AuditLogRow[] = [];

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [credRows, logsRes, smtpRow] = await Promise.all([
        prisma.integrationCredential.findMany(),
        listAuditLogs({ page: 1, pageSize: 20 }),
        prisma.storeSetting.findUnique({ where: { key: SMTP_SETTING_KEY } }),
      ]);

      if (smtpRow?.valueJson) {
        try {
          const outer = JSON.parse(smtpRow.valueJson) as {
            encryptedPayload?: string;
            isActive?: boolean;
          };
          if (outer.encryptedPayload) {
            const dec = safeDecryptFields(outer.encryptedPayload) as Record<string, unknown>;
            smtpSettings = {
              configured: Boolean(dec.host && dec.user && dec.pass),
              isActive: outer.isActive !== false,
              host: String(dec.host ?? "smtp.gmail.com"),
              port: String(dec.port ?? "587"),
              secure: Boolean(dec.secure ?? false),
              user: String(dec.user ?? ""),
              pass: dec.pass ? maskSecret(String(dec.pass)) : "",
              fromName: String(dec.fromName ?? "Anamika Garments"),
              fromEmail: String(dec.fromEmail ?? "anamika.cloth@gmail.com"),
              replyTo: String(dec.replyTo ?? dec.adminNotificationEmail ?? "anamika.cloth@gmail.com"),
              adminNotificationEmail: String(dec.adminNotificationEmail ?? "anamika.cloth@gmail.com"),
            };
          }
        } catch {
          // Keep default SMTP summary
        }
      }

      for (const row of credRows) {
        const dec = safeDecryptFields(row.encryptedPayload);
        if (row.provider === "RAZORPAY") {
          credentials.RAZORPAY = {
            configured: Boolean(dec.keyId && dec.keySecret),
            isActive: row.isActive,
            updatedAt: row.updatedAt.toISOString(),
            fields: {
              keyId: maskSecret(dec.keyId ?? ""),
              keySecret: maskSecret(dec.keySecret ?? ""),
              webhookSecret: maskSecret(dec.webhookSecret ?? ""),
            },
          };
        } else if (row.provider === "NIMBUSPOST") {
          credentials.NIMBUSPOST = {
            configured: Boolean(dec.email && dec.password),
            isActive: row.isActive,
            updatedAt: row.updatedAt.toISOString(),
            fields: {
              email: dec.email ?? "",
              password: maskSecret(dec.password ?? ""),
              webhookSecret: maskSecret(dec.webhookSecret ?? ""),
            },
          };
        }
      }

      auditLogs = logsRes.items.map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        actorName: l.actor?.name ?? "System",
        createdAt: l.createdAt.toISOString(),
      }));
    } catch {
      // Graceful fallback
    }
  }

  return (
    <AdminShell
      title="Settings & Integrations"
      subtitle="Encrypted Razorpay & NimbusPost credentials (OWNER only) and security audit log"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <SettingsClient
        initialCredentials={credentials}
        initialSmtp={smtpSettings}
        initialAuditLogs={auditLogs}
        isOwner={isOwner}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
