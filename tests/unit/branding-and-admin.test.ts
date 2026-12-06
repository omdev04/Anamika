import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, mockRevalidatePath, mockPutObject, mockRazorpayRefund } = vi.hoisted(() => ({
  mockPrisma: {
    session: {
      findUnique: vi.fn(),
    },
    storeBranding: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
    },
    storeThemeSettings: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    brandingChangeLog: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    integrationCredential: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    payment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    refund: {
      create: vi.fn(),
      update: vi.fn(),
    },
    order: {
      update: vi.fn(),
    },
    user: {
      update: vi.fn(),
    },
    userRole: {
      deleteMany: vi.fn(),
      create: vi.fn(),
    },
    role: {
      findUnique: vi.fn(),
    },
    review: {
      update: vi.fn(),
    },
    shipment: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  mockRevalidatePath: vi.fn(),
  mockPutObject: vi.fn(),
  mockRazorpayRefund: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/lib/storage", () => ({
  storageAdapter: {
    putObject: mockPutObject,
    deleteObject: vi.fn(),
  },
}));

vi.mock("razorpay", () => ({
  default: vi.fn().mockImplementation(() => ({
    payments: {
      refund: mockRazorpayRefund,
    },
  })),
}));

import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { ROLE_PERMISSIONS, type RoleCode } from "@/modules/auth/rbac";
import * as sessionModule from "@/modules/auth/session";
import { SESSION_COOKIE_NAME } from "@/modules/auth/session";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { DEFAULT_THEME_TOKENS } from "@/modules/branding/tokens";
import {
  publishBrandingAndTheme,
  rollbackThemeVersion,
  saveThemeDraft,
} from "@/modules/branding/admin-service";
import { checkThemeContrastWarnings } from "@/modules/branding/contrast";
import { reportToCsv } from "@/modules/reports/service";
import { GET as credentialsGet, PUT as credentialsPut } from "@/app/api/admin/settings/credentials/route";
import { POST as brandingUploadPost } from "@/app/api/admin/branding/upload/route";
import { POST as paymentsPost } from "@/app/api/admin/payments/route";
import { PATCH as reviewsPatch } from "@/app/api/admin/reviews/route";
import { POST as shippingPost } from "@/app/api/admin/shipping/route";
import { PATCH as usersPatch } from "@/app/api/admin/users/route";
import { getAdminPageContext } from "@/lib/admin-page-context";

function sha256Hex(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function mockAuthenticatedUser(role: RoleCode, id = "user_staff_1") {
  const rawToken = `token-${role.toLowerCase()}`;
  mockPrisma.session.findUnique.mockResolvedValue({
    id: `sess_${role}`,
    tokenHash: sha256Hex(rawToken),
    revokedAt: null,
    expiresAt: new Date(Date.now() + 60 * 60_000),
    user: {
      id,
      email: `${role.toLowerCase()}@anamikagarments.in`,
      name: `${role} User`,
      phone: null,
      status: "ACTIVE",
      archivedAt: null,
      roles: [
        {
          role: {
            code: role,
            permissions: ROLE_PERMISSIONS[role].map((code) => ({
              permission: { code },
            })),
          },
        },
      ],
    },
    customer: null,
  });
  return rawToken;
}

describe("Section 20 Branding & Theme Lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = "mysql://root:pass@localhost:3306/anamika_test";
    process.env.APP_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  });

  it("saving a draft theme does NOT alter getPublishedThemeAndBranding()", async () => {
    const publishedTokens = { ...DEFAULT_THEME_TOKENS };
    const draftTokens = {
      ...DEFAULT_THEME_TOKENS,
      primary: "#123456",
      accent: "#ABCDEF",
    };

    mockPrisma.storeThemeSettings.findFirst.mockImplementation(async (args?: { where?: { status?: string } }) => {
      if (args?.where?.status === "PUBLISHED") {
        return {
          id: "theme_pub_1",
          status: "PUBLISHED",
          tokensJson: JSON.stringify(publishedTokens),
          headingFont: "Poppins",
          bodyFont: "Lato",
          monoFont: "Spline Sans Mono",
          publishedAt: new Date("2026-01-01T00:00:00Z"),
        };
      }
      return null;
    });

    mockPrisma.storeBranding.findFirst.mockResolvedValue(null);
    mockPrisma.storeThemeSettings.create.mockResolvedValue({
      id: "theme_draft_1",
      status: "DRAFT",
      tokensJson: JSON.stringify(draftTokens),
      headingFont: "Poppins",
      bodyFont: "Lato",
      monoFont: "Spline Sans Mono",
    });
    mockPrisma.brandingChangeLog.create.mockResolvedValue({ id: "bcl_1" });

    await saveThemeDraft(
      {
        tokens: draftTokens,
        headingFont: "Poppins",
        bodyFont: "Lato",
        monoFont: "Spline Sans Mono",
      },
      "user_brand_1"
    );

    expect(mockPrisma.storeThemeSettings.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "DRAFT",
          tokensJson: JSON.stringify(draftTokens),
        }),
      })
    );
    expect(mockRevalidatePath).not.toHaveBeenCalled();

    const published = await getPublishedThemeAndBranding();
    expect(published.tokens).toEqual(publishedTokens);
    expect(published.tokens.primary).toBe(DEFAULT_THEME_TOKENS.primary);
  });

  it("publishing a theme creates a new StoreThemeSettings version + BrandingChangeLog and updates published theme", async () => {
    const customTokens = {
      ...DEFAULT_THEME_TOKENS,
      primary: "#1B365D",
      primaryButton: "#0E7490",
    };

    const txMock = {
      storeBranding: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: "brand_pub_2", status: "PUBLISHED" }),
        update: vi.fn(),
      },
      storeThemeSettings: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: "theme_pub_2",
          status: "PUBLISHED",
          tokensJson: JSON.stringify(customTokens),
          headingFont: "Poppins",
          bodyFont: "Lato",
          monoFont: "Spline Sans Mono",
          publishedAt: new Date(),
        }),
        update: vi.fn(),
      },
      brandingChangeLog: {
        create: vi.fn().mockResolvedValue({ id: "bcl_pub_2" }),
      },
    };
    mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: typeof txMock) => Promise<unknown>) =>
      cb(txMock)
    );

    const result = await publishBrandingAndTheme(
      {
        theme: {
          tokens: customTokens,
          headingFont: "Poppins",
          bodyFont: "Lato",
          monoFont: "Spline Sans Mono",
        },
      },
      "user_brand_1"
    );

    expect(result.theme?.id).toBe("theme_pub_2");
    expect(txMock.storeThemeSettings.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "PUBLISHED",
          tokensJson: JSON.stringify(customTokens),
          publishedAt: expect.any(Date),
        }),
      })
    );
    expect(txMock.brandingChangeLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "user_brand_1",
          action: "PUBLISH",
        }),
      })
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");

    mockPrisma.storeBranding.findFirst.mockResolvedValueOnce(null);
    mockPrisma.storeThemeSettings.findFirst.mockResolvedValueOnce({
      id: "theme_pub_2",
      status: "PUBLISHED",
      tokensJson: JSON.stringify(customTokens),
    });

    const live = await getPublishedThemeAndBranding();
    expect(live.tokens).toEqual(customTokens);
  });

  it("rolling back restores a prior published version and logs to BrandingChangeLog", async () => {
    const priorTokens = {
      ...DEFAULT_THEME_TOKENS,
      primary: "#0A2540",
      secondary: "#115E59",
    };

    mockPrisma.storeThemeSettings.findUnique.mockResolvedValueOnce({
      id: "theme_v1",
      status: "PUBLISHED",
      tokensJson: JSON.stringify(priorTokens),
      headingFont: "Poppins",
      bodyFont: "Lato",
      monoFont: "Spline Sans Mono",
      publishedAt: new Date("2026-01-01T00:00:00Z"),
    });

    const txMock = {
      storeThemeSettings: {
        findFirst: vi.fn().mockResolvedValue({ id: "theme_draft_1" }),
        create: vi.fn().mockResolvedValue({
          id: "theme_v3",
          status: "PUBLISHED",
          tokensJson: JSON.stringify(priorTokens),
          headingFont: "Poppins",
          bodyFont: "Lato",
          monoFont: "Spline Sans Mono",
          publishedAt: new Date(),
        }),
        update: vi.fn().mockResolvedValue({ id: "theme_draft_1" }),
      },
      brandingChangeLog: {
        create: vi.fn().mockResolvedValue({ id: "bcl_rb_1" }),
      },
    };
    mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: typeof txMock) => Promise<unknown>) =>
      cb(txMock)
    );

    const restored = await rollbackThemeVersion("theme_v1", "user_owner_1");
    expect(restored.id).toBe("theme_v3");
    expect(txMock.storeThemeSettings.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "PUBLISHED",
          tokensJson: JSON.stringify(priorTokens),
        }),
      })
    );
    expect(txMock.brandingChangeLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "user_owner_1",
          section: "THEME",
          action: "ROLLBACK",
        }),
      })
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("flags WCAG contrast warnings for low-contrast colour token pairs", () => {
    const lowContrast = {
      ...DEFAULT_THEME_TOKENS,
      bodyText: "#E5E7EB",
      pageBg: "#FFFFFF",
    };
    const warnings = checkThemeContrastWarnings(lowContrast);
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings.some((w) => w.pair.includes("Body Text"))).toBe(true);
  });
});

describe("Integration Credentials RBAC, Encryption & Masking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = "mysql://root:pass@localhost:3306/anamika_test";
    process.env.APP_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  });

  it("PUT /api/admin/settings/credentials rejects non-OWNER (403), encrypts for OWNER, and GET masks secrets", async () => {
    const managerToken = mockAuthenticatedUser("STORE_MANAGER", "user_mgr_1");
    const nonOwnerRes = await credentialsPut(
      new Request("http://localhost:3000/api/admin/settings/credentials", {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${managerToken}`,
        },
        body: JSON.stringify({
          provider: "RAZORPAY",
          keyId: "rzp_live_12345678",
          keySecret: "super_secret_9876",
          webhookSecret: "whsec_abcdef1234",
        }),
      })
    );
    expect(nonOwnerRes.status).toBe(403);
    expect(mockPrisma.integrationCredential.upsert).not.toHaveBeenCalled();

    const ownerToken = mockAuthenticatedUser("OWNER", "user_owner_1");
    mockPrisma.integrationCredential.findUnique.mockResolvedValueOnce(null);
    mockPrisma.integrationCredential.upsert.mockImplementationOnce(async ({ create }) => ({
      id: "cred_rzp",
      provider: create.provider,
      encryptedPayload: create.encryptedPayload,
      isActive: create.isActive,
      updatedAt: new Date(),
    }));
    mockPrisma.auditLog.create.mockResolvedValueOnce({ id: "audit_1" });

    const ownerPutRes = await credentialsPut(
      new Request("http://localhost:3000/api/admin/settings/credentials", {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${ownerToken}`,
        },
        body: JSON.stringify({
          provider: "RAZORPAY",
          keyId: "rzp_live_12345678",
          keySecret: "super_secret_9876",
          webhookSecret: "whsec_abcdef1234",
        }),
      })
    );
    expect(ownerPutRes.status).toBe(200);

    const upsertCall = mockPrisma.integrationCredential.upsert.mock.calls[0][0];
    expect(upsertCall.create.encryptedPayload).toMatch(/^enc:v1:/);
    expect(upsertCall.create.encryptedPayload).not.toContain("super_secret_9876");
    const decrypted = JSON.parse(decryptSecret(upsertCall.create.encryptedPayload));
    expect(decrypted.keySecret).toBe("super_secret_9876");
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "user_owner_1",
          action: "UPDATE_CREDENTIALS",
          entityType: "IntegrationCredential",
        }),
      })
    );

    const storedEncrypted = encryptSecret(
      JSON.stringify({
        keyId: "rzp_live_12345678",
        keySecret: "super_secret_9876",
        webhookSecret: "whsec_abcdef1234",
      })
    );
    mockPrisma.integrationCredential.findMany.mockResolvedValueOnce([
      {
        id: "cred_rzp",
        provider: "RAZORPAY",
        encryptedPayload: storedEncrypted,
        isActive: true,
        updatedAt: new Date("2026-02-01T00:00:00Z"),
      },
    ]);

    const getRes = await credentialsGet(
      new Request("http://localhost:3000/api/admin/settings/credentials", {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${ownerToken}` },
      })
    );
    expect(getRes.status).toBe(200);
    const getBody = await getRes.json();
    const textBody = JSON.stringify(getBody);
    expect(textBody).not.toContain("super_secret_9876");
    expect(textBody).not.toContain("whsec_abcdef1234");
    expect(getBody.credentials.RAZORPAY.fields.keySecret).toBe("****9876");
    expect(getBody.credentials.RAZORPAY.fields.webhookSecret).toBe("****1234");
  });
});

describe("Logo Upload Validation & Sanitization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = "mysql://root:pass@localhost:3306/anamika_test";
  });

  it("accepts valid PNG, WebP, and sanitized SVG; rejects spoofed files", async () => {
    const brandToken = mockAuthenticatedUser("BRANDING_MANAGER", "user_brand_1");
    mockPutObject.mockImplementation(async (key: string) => ({
      key,
      url: `/uploads/${key}`,
    }));
    mockPrisma.brandingChangeLog.create.mockResolvedValue({ id: "bcl_up" });

    // 1. Valid PNG
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const pngForm = new FormData();
    pngForm.append("kind", "logo");
    pngForm.append("file", new File([validPng], "logo.png", { type: "image/png" }));

    const pngRes = await brandingUploadPost(
      new Request("http://localhost:3000/api/admin/branding/upload", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${brandToken}` },
        body: pngForm,
      })
    );
    expect(pngRes.status).toBe(201);
    const pngJson = await pngRes.json();
    expect(pngJson.url).toMatch(/\.png$/);

    // 2. Valid WebP
    const validWebp = Buffer.from("RIFF\x00\x00\x00\x00WEBP", "ascii");
    const webpForm = new FormData();
    webpForm.append("kind", "logo");
    webpForm.append("file", new File([validWebp], "logo.webp", { type: "image/webp" }));

    const webpRes = await brandingUploadPost(
      new Request("http://localhost:3000/api/admin/branding/upload", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${brandToken}` },
        body: webpForm,
      })
    );
    expect(webpRes.status).toBe(201);
    const webpJson = await webpRes.json();
    expect(webpJson.url).toMatch(/\.webp$/);

    // 3. SVG with malicious <script> -> sanitized before storage
    const dirtySvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>alert(1)</script><circle cx="12" cy="12" r="8" onclick="evil()"/></svg>',
      "utf8"
    );
    const svgForm = new FormData();
    svgForm.append("kind", "logo");
    svgForm.append("file", new File([dirtySvg], "logo.svg", { type: "image/svg+xml" }));

    const svgRes = await brandingUploadPost(
      new Request("http://localhost:3000/api/admin/branding/upload", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${brandToken}` },
        body: svgForm,
      })
    );
    expect(svgRes.status).toBe(201);
    const storedSvgBuffer = mockPutObject.mock.calls[2][1] as Buffer;
    const storedSvgText = storedSvgBuffer.toString("utf8");
    expect(storedSvgText).not.toContain("<script");
    expect(storedSvgText).not.toContain("onclick");
    expect(storedSvgText).toContain("<circle");

    // 4. Spoofed file (executable / text claiming .png)
    const spoofed = Buffer.from("MZ-this-is-not-a-png", "utf8");
    const spoofForm = new FormData();
    spoofForm.append("kind", "logo");
    spoofForm.append("file", new File([spoofed], "evil.png", { type: "image/png" }));

    const spoofRes = await brandingUploadPost(
      new Request("http://localhost:3000/api/admin/branding/upload", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE_NAME}=${brandToken}` },
        body: spoofForm,
      })
    );
    expect(spoofRes.status).toBe(400);
    expect(mockPutObject).toHaveBeenCalledTimes(3);
  });
});

describe("Reports CSV Export", () => {
  it("neutralizes CSV formula prefixes and escapes commas/quotes", () => {
    const csv = reportToCsv({
      type: "orders",
      title: "Orders Report",
      generatedAt: "2026-01-01T00:00:00Z",
      summary: [],
      columns: [
        { key: "orderNumber", label: "Order #" },
        { key: "customer", label: "Customer" },
      ],
      rows: [
        { orderNumber: "AG-2026-001", customer: '=CMD("calc")' },
        { orderNumber: "AG-2026-002", customer: 'Dr. "A" Rao, MD' },
      ],
    });

    expect(csv).toContain('"Order #","Customer"');
    expect(csv).toContain("\"'=CMD");
    expect(csv).toContain('"Dr. ""A"" Rao, MD"');
  });
});

describe("Payment Refund Status Guard & Prisma Error Mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = "mysql://root:pass@localhost:3306/anamika_test";
  });

  it("rejects refunds for PENDING, DUE, or FAILED payments", async () => {
    const ownerToken = mockAuthenticatedUser("OWNER", "user_owner_1");

    for (const status of ["PENDING", "DUE", "FAILED"] as const) {
      mockPrisma.payment.findUnique.mockResolvedValueOnce({
        id: "pay_1",
        orderId: "ord_1",
        amount: 1000,
        status,
        refunds: [],
      });

      const res = await paymentsPost(
        new Request("http://localhost:3000/api/admin/payments", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${SESSION_COOKIE_NAME}=${ownerToken}`,
          },
          body: JSON.stringify({
            paymentId: "pay_1",
            amount: 500,
            reason: "Customer cancelled",
          }),
        })
      );
      expect(res.status).toBe(400);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    }
  });

  it("maps Prisma P2025 to 404 and P2003 to 400 in admin routes", async () => {
    const ownerToken = mockAuthenticatedUser("OWNER", "user_owner_1");

    mockPrisma.review.update.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Record not found", {
        code: "P2025",
        clientVersion: "6.16.0",
      })
    );
    const notFoundRes = await reviewsPatch(
      new Request("http://localhost:3000/api/admin/reviews", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${ownerToken}`,
        },
        body: JSON.stringify({ id: "missing_rev", status: "PUBLISHED" }),
      })
    );
    expect(notFoundRes.status).toBe(404);

    mockPrisma.shipment.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Foreign key constraint failed", {
        code: "P2003",
        clientVersion: "6.16.0",
      })
    );
    const fkRes = await shippingPost(
      new Request("http://localhost:3000/api/admin/shipping", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${ownerToken}`,
        },
        body: JSON.stringify({
          action: "CREATE_SHIPMENT",
          orderId: "missing_order",
          courierName: "Delhivery",
          awb: "AWB123456",
        }),
      })
    );
    expect(fkRes.status).toBe(400);
  });

  it("getAdminPageContext fails closed (authorized: false) when DB is offline or session check throws", async () => {
    const origDb = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    const offlineCtx = await getAdminPageContext("/admin/appearance", "branding:read");
    expect(offlineCtx.dbOffline).toBe(true);
    expect(offlineCtx.authorized).toBe(false);

    process.env.DATABASE_URL = "mysql://root:pass@localhost:3306/anamika_test";
    const sessionSpy = vi
      .spyOn(sessionModule, "getSessionUser")
      .mockRejectedValueOnce(new Error("DB connection lost"));
    const catchCtx = await getAdminPageContext("/admin", "dashboard:read");
    expect(catchCtx.dbOffline).toBe(true);
    expect(catchCtx.authorized).toBe(false);
    sessionSpy.mockRestore();
    process.env.DATABASE_URL = origDb;
  });

  it("computes alreadyRefunded inside $transaction, invokes Razorpay refund API when configured, and clears archivedAt on ACTIVE user", async () => {
    const ownerToken = mockAuthenticatedUser("OWNER", "user_owner_1");
    process.env.APP_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    mockPrisma.payment.findUnique
      .mockResolvedValueOnce({
        id: "pay_rzp_1",
        orderId: "ord_1",
        provider: "RAZORPAY",
        providerPaymentId: "pay_rzp_live_123",
        status: "PAID",
      })
      .mockResolvedValueOnce({
        id: "pay_rzp_1",
        orderId: "ord_1",
        provider: "RAZORPAY",
        providerPaymentId: "pay_rzp_live_123",
        amount: 1000,
        status: "PAID",
        refunds: [{ id: "ref_prev", amount: 400, status: "PROCESSED" }],
      });

    mockPrisma.integrationCredential.findUnique.mockResolvedValueOnce({
      provider: "RAZORPAY",
      isActive: true,
      encryptedPayload: encryptSecret(
        JSON.stringify({
          keyId: "rzp_test_123",
          keySecret: "rzp_secret_123",
          webhookSecret: "whsec_123",
        })
      ),
    });

    mockPrisma.$transaction
      .mockImplementationOnce(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma))
      .mockImplementationOnce(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));

    mockPrisma.payment.update.mockResolvedValue({});
    mockPrisma.refund.create.mockResolvedValueOnce({
      id: "ref_new",
      paymentId: "pay_rzp_1",
      amount: 600,
      status: "PENDING",
    });
    mockRazorpayRefund.mockResolvedValueOnce({ id: "rfnd_rzp_999" });
    mockPrisma.refund.update.mockResolvedValueOnce({
      id: "ref_new",
      paymentId: "pay_rzp_1",
      providerRefundId: "rfnd_rzp_999",
      amount: 600,
      status: "PROCESSED",
    });
    mockPrisma.order.update.mockResolvedValueOnce({});
    mockPrisma.auditLog.create.mockResolvedValueOnce({ id: "aud_ref" });

    const refundRes = await paymentsPost(
      new Request("http://localhost:3000/api/admin/payments", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${ownerToken}`,
        },
        body: JSON.stringify({
          paymentId: "pay_rzp_1",
          amount: 600,
          reason: "Order cancelled before dispatch",
        }),
      })
    );

    expect(refundRes.status).toBe(201);
    expect(mockRazorpayRefund).toHaveBeenCalledWith("pay_rzp_live_123", {
      amount: 60000,
      notes: {
        reason: "Order cancelled before dispatch",
        refundId: "ref_new",
      },
    });
    expect(mockPrisma.refund.update).toHaveBeenCalledWith({
      where: { id: "ref_new" },
      data: {
        status: "PROCESSED",
        providerRefundId: "rfnd_rzp_999",
      },
    });

    // PATCH /api/admin/users clears archivedAt when setting status ACTIVE
    mockAuthenticatedUser("OWNER", "user_owner_1");
    mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) =>
      cb(mockPrisma)
    );
    mockPrisma.user.update.mockResolvedValueOnce({
      id: "user_staff_2",
      email: "staff2@anamikagarments.in",
      name: "Staff Two",
      status: "ACTIVE",
      archivedAt: null,
    });
    mockPrisma.auditLog.create.mockResolvedValueOnce({ id: "aud_user" });

    const reactivateRes = await usersPatch(
      new Request("http://localhost:3000/api/admin/users", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie: `${SESSION_COOKIE_NAME}=${ownerToken}`,
        },
        body: JSON.stringify({ id: "user_staff_2", status: "ACTIVE" }),
      })
    );
    expect(reactivateRes.status).toBe(200);
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "ACTIVE",
          archivedAt: null,
        }),
      })
    );
  });
});
