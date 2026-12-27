import { revalidatePath } from "next/cache";
import { BrandingStatus } from "@prisma/client";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { prisma } from "@/lib/db";
import {
  ALLOWED_BODY_FONTS,
  ALLOWED_HEADING_FONTS,
  ALLOWED_MONO_FONTS,
  DEFAULT_TYPOGRAPHY,
  type AdminBrandingWorkspace,
  type BrandingChangeLogItem,
  type ThemeVersionItem,
} from "./constants";
import { DEFAULT_BRANDING, type StoreBrandingData } from "./service";
import {
  DEFAULT_THEME_TOKENS,
  themeTokensSchema,
  type ThemeTokens,
} from "./tokens";

export {
  ALLOWED_BODY_FONTS,
  ALLOWED_HEADING_FONTS,
  ALLOWED_MONO_FONTS,
  DEFAULT_TYPOGRAPHY,
  type AdminBrandingWorkspace,
  type BrandingChangeLogItem,
  type ThemeVersionItem,
};

export class BrandingValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "BrandingValidationError";
  }
}

export class BrandingNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Theme version not found") {
    super(message);
    this.name = "BrandingNotFoundError";
  }
}

const safeAssetUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val === "" ||
      (!val.includes("..") &&
        (val.startsWith("/api/uploads/") ||
          val.startsWith("/uploads/") ||
          val.startsWith("/images/") ||
          val === "/favicon.png" ||
          val === "/favicon.ico" ||
          val.startsWith("https://") ||
          val.startsWith("http://"))),
    { message: "Asset URL must be a valid local asset path (/uploads/ or /images/) or HTTP(S) URL" }
  )
  .nullable()
  .optional();

export const brandingInputSchema = z.object({
  storeName: z.string().trim().min(1, "Store name is required").max(120),
  tagline: z.string().trim().max(240).optional().default(""),
  logoUrl: safeAssetUrlSchema,
  faviconUrl: safeAssetUrlSchema,
  supportEmail: z
    .string()
    .trim()
    .email("Valid support email is required")
    .max(255)
    .optional()
    .or(z.literal("")),
  supportPhone: z.string().trim().max(40).optional().default(""),
  whatsappNumber: z.string().trim().max(32).optional().default(""),
  address: z.string().trim().max(500).optional().default(""),
  gstin: z.string().trim().max(32).nullable().optional(),
});

export const themeSettingsInputSchema = z.object({
  tokens: themeTokensSchema,
  headingFont: z.enum(ALLOWED_HEADING_FONTS).default(DEFAULT_TYPOGRAPHY.headingFont),
  bodyFont: z.enum(ALLOWED_BODY_FONTS).default(DEFAULT_TYPOGRAPHY.bodyFont),
  monoFont: z.enum(ALLOWED_MONO_FONTS).default(DEFAULT_TYPOGRAPHY.monoFont),
});

export type BrandingInput = z.infer<typeof brandingInputSchema>;
export type ThemeSettingsInput = z.infer<typeof themeSettingsInputSchema>;

function mapBrandingRow(
  row: {
    storeName: string;
    tagline: string | null;
    logoUrl: string | null;
    faviconUrl: string | null;
    supportEmail: string | null;
    supportPhone: string | null;
    whatsappNumber: string | null;
    address: string | null;
    gstin: string | null;
  } | null
): StoreBrandingData {
  if (!row) {
    return { ...DEFAULT_BRANDING };
  }
  return {
    storeName: row.storeName || DEFAULT_BRANDING.storeName,
    tagline: row.tagline ?? DEFAULT_BRANDING.tagline,
    logoUrl: row.logoUrl ?? null,
    faviconUrl: row.faviconUrl ?? null,
    supportEmail: row.supportEmail || DEFAULT_BRANDING.supportEmail,
    supportPhone: row.supportPhone || DEFAULT_BRANDING.supportPhone,
    whatsappNumber: row.whatsappNumber || DEFAULT_BRANDING.whatsappNumber,
    address: row.address || DEFAULT_BRANDING.address,
    gstin: row.gstin ?? null,
  };
}

function parseTokensJson(raw: string | null | undefined): ThemeTokens {
  if (!raw) return { ...DEFAULT_THEME_TOKENS };
  try {
    const parsed = themeTokensSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : { ...DEFAULT_THEME_TOKENS };
  } catch {
    return { ...DEFAULT_THEME_TOKENS };
  }
}

function safeRevalidateStorefront() {
  invalidateCacheTags(["branding"]);
  try {
    revalidatePath("/", "layout");
  } catch {
    // No-op when invoked outside a Next.js request context (e.g., Vitest)
  }
}

export function createDefaultBrandingWorkspace(): AdminBrandingWorkspace {
  return {
    draftBranding: { ...DEFAULT_BRANDING },
    publishedBranding: { ...DEFAULT_BRANDING },
    draftTheme: {
      tokens: { ...DEFAULT_THEME_TOKENS },
      ...DEFAULT_TYPOGRAPHY,
    },
    publishedTheme: {
      id: null,
      tokens: { ...DEFAULT_THEME_TOKENS },
      ...DEFAULT_TYPOGRAPHY,
      publishedAt: null,
    },
    versions: [],
    changeLogs: [],
  };
}

/**
 * Loads draft/published branding, theme settings, published version history, and change logs.
 */
export async function getAdminBrandingWorkspace(): Promise<AdminBrandingWorkspace> {
  const defaultWorkspace = createDefaultBrandingWorkspace();

  if (!process.env.DATABASE_URL) {
    return defaultWorkspace;
  }

  try {
    const [draftBrandingRow, pubBrandingRow, draftThemeRow, pubThemeRows, changeLogs] =
      await Promise.all([
        prisma.storeBranding.findFirst({
          where: { status: BrandingStatus.DRAFT },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.storeBranding.findFirst({
          where: { status: BrandingStatus.PUBLISHED },
          orderBy: { publishedAt: "desc" },
        }),
        prisma.storeThemeSettings.findFirst({
          where: { status: BrandingStatus.DRAFT },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.storeThemeSettings.findMany({
          where: { status: BrandingStatus.PUBLISHED },
          orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
          take: 20,
        }),
        prisma.brandingChangeLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 25,
          include: {
            actor: { select: { id: true, name: true, email: true } },
          },
        }),
      ]);

    const publishedBranding = mapBrandingRow(pubBrandingRow);
    const draftBranding = draftBrandingRow ? mapBrandingRow(draftBrandingRow) : publishedBranding;

    const latestPubTheme = pubThemeRows[0] ?? null;
    const publishedTheme = latestPubTheme
      ? {
          id: latestPubTheme.id,
          tokens: parseTokensJson(latestPubTheme.tokensJson),
          headingFont: latestPubTheme.headingFont,
          bodyFont: latestPubTheme.bodyFont,
          monoFont: latestPubTheme.monoFont,
          publishedAt: latestPubTheme.publishedAt?.toISOString() ?? null,
        }
      : defaultWorkspace.publishedTheme;

    const draftTheme = draftThemeRow
      ? {
          tokens: parseTokensJson(draftThemeRow.tokensJson),
          headingFont: draftThemeRow.headingFont,
          bodyFont: draftThemeRow.bodyFont,
          monoFont: draftThemeRow.monoFont,
        }
      : {
          tokens: publishedTheme.tokens,
          headingFont: publishedTheme.headingFont,
          bodyFont: publishedTheme.bodyFont,
          monoFont: publishedTheme.monoFont,
        };

    return {
      draftBranding,
      publishedBranding,
      draftTheme,
      publishedTheme,
      versions: pubThemeRows.map((row) => ({
        id: row.id,
        tokens: parseTokensJson(row.tokensJson),
        headingFont: row.headingFont,
        bodyFont: row.bodyFont,
        monoFont: row.monoFont,
        publishedAt: row.publishedAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      changeLogs: changeLogs.map((log) => ({
        id: log.id,
        section: log.section,
        action: log.action,
        diffJson: log.diffJson,
        createdAt: log.createdAt.toISOString(),
        actor: log.actor,
      })),
    };
  } catch {
    return defaultWorkspace;
  }
}

export async function saveBrandingDraft(input: BrandingInput, actorId: string) {
  const parsed = brandingInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new BrandingValidationError(
      parsed.error.issues[0]?.message ?? "Invalid branding draft payload"
    );
  }

  const data = parsed.data;
  const existingDraft = await prisma.storeBranding.findFirst({
    where: { status: BrandingStatus.DRAFT },
    orderBy: { updatedAt: "desc" },
  });

  const payload = {
    storeName: data.storeName,
    tagline: data.tagline || null,
    logoUrl: data.logoUrl ? data.logoUrl : null,
    faviconUrl: data.faviconUrl ? data.faviconUrl : null,
    supportEmail: data.supportEmail || null,
    supportPhone: data.supportPhone || null,
    whatsappNumber: data.whatsappNumber || null,
    address: data.address || null,
    gstin: data.gstin ? data.gstin.trim() : null,
  };

  const saved = existingDraft
    ? await prisma.storeBranding.update({
        where: { id: existingDraft.id },
        data: payload,
      })
    : await prisma.storeBranding.create({
        data: {
          status: BrandingStatus.DRAFT,
          ...payload,
        },
      });

  await prisma.brandingChangeLog.create({
    data: {
      actorId,
      section: "BRANDING",
      action: "SAVE_DRAFT",
      diffJson: JSON.stringify(payload),
    },
  });

  return saved;
}

/**
 * Saves a DRAFT theme configuration without affecting PUBLISHED storefront settings.
 */
export async function saveThemeDraft(input: ThemeSettingsInput, actorId: string) {
  const parsed = themeSettingsInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new BrandingValidationError(
      parsed.error.issues[0]?.message ?? "Invalid theme token payload"
    );
  }

  const data = parsed.data;
  const tokensJson = JSON.stringify(data.tokens);

  const existingDraft = await prisma.storeThemeSettings.findFirst({
    where: { status: BrandingStatus.DRAFT },
    orderBy: { updatedAt: "desc" },
  });

  const saved = existingDraft
    ? await prisma.storeThemeSettings.update({
        where: { id: existingDraft.id },
        data: {
          tokensJson,
          headingFont: data.headingFont,
          bodyFont: data.bodyFont,
          monoFont: data.monoFont,
        },
      })
    : await prisma.storeThemeSettings.create({
        data: {
          status: BrandingStatus.DRAFT,
          tokensJson,
          headingFont: data.headingFont,
          bodyFont: data.bodyFont,
          monoFont: data.monoFont,
        },
      });

  await prisma.brandingChangeLog.create({
    data: {
      actorId,
      section: "THEME",
      action: "SAVE_DRAFT",
      diffJson: JSON.stringify({
        tokens: data.tokens,
        headingFont: data.headingFont,
        bodyFont: data.bodyFont,
        monoFont: data.monoFont,
      }),
    },
  });

  return saved;
}

/**
 * Publishes branding and/or theme settings as a new versioned PUBLISHED row,
 * writes a BrandingChangeLog entry, and invalidates the root layout cache.
 */
export async function publishBrandingAndTheme(
  input: {
    branding?: BrandingInput;
    theme?: ThemeSettingsInput;
  },
  actorId: string
) {
  let validatedBranding: BrandingInput | undefined;
  if (input.branding !== undefined) {
    const parsedB = brandingInputSchema.safeParse(input.branding);
    if (!parsedB.success) {
      throw new BrandingValidationError(
        parsedB.error.issues[0]?.message ?? "Invalid branding payload"
      );
    }
    validatedBranding = parsedB.data;
  }

  let validatedTheme: ThemeSettingsInput | undefined;
  if (input.theme !== undefined) {
    const parsedT = themeSettingsInputSchema.safeParse(input.theme);
    if (!parsedT.success) {
      throw new BrandingValidationError(
        parsedT.error.issues[0]?.message ?? "Invalid theme token payload"
      );
    }
    validatedTheme = parsedT.data;
  }

  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    let publishedBranding = null;
    let publishedTheme = null;

    if (validatedBranding) {
      const brandingPayload = {
        storeName: validatedBranding.storeName,
        tagline: validatedBranding.tagline || null,
        logoUrl: validatedBranding.logoUrl ? validatedBranding.logoUrl : null,
        faviconUrl: validatedBranding.faviconUrl ? validatedBranding.faviconUrl : null,
        supportEmail: validatedBranding.supportEmail || null,
        supportPhone: validatedBranding.supportPhone || null,
        whatsappNumber: validatedBranding.whatsappNumber || null,
        address: validatedBranding.address || null,
        gstin: validatedBranding.gstin ? validatedBranding.gstin.trim() : null,
      };

      const existingDraftB = await tx.storeBranding.findFirst({
        where: { status: BrandingStatus.DRAFT },
        orderBy: { updatedAt: "desc" },
      });

      if (existingDraftB) {
        await tx.storeBranding.update({
          where: { id: existingDraftB.id },
          data: brandingPayload,
        });
      } else {
        await tx.storeBranding.create({
          data: { status: BrandingStatus.DRAFT, ...brandingPayload },
        });
      }

      publishedBranding = await tx.storeBranding.create({
        data: {
          status: BrandingStatus.PUBLISHED,
          publishedAt: now,
          ...brandingPayload,
        },
      });
    } else {
      const draftB = await tx.storeBranding.findFirst({
        where: { status: BrandingStatus.DRAFT },
        orderBy: { updatedAt: "desc" },
      });
      if (draftB) {
        publishedBranding = await tx.storeBranding.create({
          data: {
            status: BrandingStatus.PUBLISHED,
            publishedAt: now,
            storeName: draftB.storeName,
            tagline: draftB.tagline,
            logoUrl: draftB.logoUrl,
            faviconUrl: draftB.faviconUrl,
            supportEmail: draftB.supportEmail,
            supportPhone: draftB.supportPhone,
            whatsappNumber: draftB.whatsappNumber,
            address: draftB.address,
            gstin: draftB.gstin,
          },
        });
      }
    }

    if (validatedTheme) {
      const tokensJson = JSON.stringify(validatedTheme.tokens);
      const existingDraftT = await tx.storeThemeSettings.findFirst({
        where: { status: BrandingStatus.DRAFT },
        orderBy: { updatedAt: "desc" },
      });

      if (existingDraftT) {
        await tx.storeThemeSettings.update({
          where: { id: existingDraftT.id },
          data: {
            tokensJson,
            headingFont: validatedTheme.headingFont,
            bodyFont: validatedTheme.bodyFont,
            monoFont: validatedTheme.monoFont,
          },
        });
      } else {
        await tx.storeThemeSettings.create({
          data: {
            status: BrandingStatus.DRAFT,
            tokensJson,
            headingFont: validatedTheme.headingFont,
            bodyFont: validatedTheme.bodyFont,
            monoFont: validatedTheme.monoFont,
          },
        });
      }

      publishedTheme = await tx.storeThemeSettings.create({
        data: {
          status: BrandingStatus.PUBLISHED,
          publishedAt: now,
          tokensJson,
          headingFont: validatedTheme.headingFont,
          bodyFont: validatedTheme.bodyFont,
          monoFont: validatedTheme.monoFont,
        },
      });
    } else {
      const draftT = await tx.storeThemeSettings.findFirst({
        where: { status: BrandingStatus.DRAFT },
        orderBy: { updatedAt: "desc" },
      });
      if (draftT) {
        publishedTheme = await tx.storeThemeSettings.create({
          data: {
            status: BrandingStatus.PUBLISHED,
            publishedAt: now,
            tokensJson: draftT.tokensJson,
            headingFont: draftT.headingFont,
            bodyFont: draftT.bodyFont,
            monoFont: draftT.monoFont,
          },
        });
      }
    }

    await tx.brandingChangeLog.create({
      data: {
        actorId,
        section: validatedBranding && validatedTheme ? "BRANDING_AND_THEME" : validatedBranding ? "BRANDING" : "THEME",
        action: "PUBLISH",
        diffJson: JSON.stringify({
          brandingId: publishedBranding?.id ?? null,
          themeId: publishedTheme?.id ?? null,
          tokens: validatedTheme?.tokens ?? null,
        }),
      },
    });

    return { branding: publishedBranding, theme: publishedTheme };
  });

  safeRevalidateStorefront();
  return result;
}

/**
 * Resets theme tokens & typography back to Section 20 defaults (draft + optionally live publish).
 */
export async function resetThemeToDefault(actorId: string, publishImmediately = false) {
  const defaultTokensJson = JSON.stringify(DEFAULT_THEME_TOKENS);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const existingDraft = await tx.storeThemeSettings.findFirst({
      where: { status: BrandingStatus.DRAFT },
      orderBy: { updatedAt: "desc" },
    });

    const draft = existingDraft
      ? await tx.storeThemeSettings.update({
          where: { id: existingDraft.id },
          data: {
            tokensJson: defaultTokensJson,
            headingFont: DEFAULT_TYPOGRAPHY.headingFont,
            bodyFont: DEFAULT_TYPOGRAPHY.bodyFont,
            monoFont: DEFAULT_TYPOGRAPHY.monoFont,
          },
        })
      : await tx.storeThemeSettings.create({
          data: {
            status: BrandingStatus.DRAFT,
            tokensJson: defaultTokensJson,
            headingFont: DEFAULT_TYPOGRAPHY.headingFont,
            bodyFont: DEFAULT_TYPOGRAPHY.bodyFont,
            monoFont: DEFAULT_TYPOGRAPHY.monoFont,
          },
        });

    let published = null;
    if (publishImmediately) {
      published = await tx.storeThemeSettings.create({
        data: {
          status: BrandingStatus.PUBLISHED,
          publishedAt: now,
          tokensJson: defaultTokensJson,
          headingFont: DEFAULT_TYPOGRAPHY.headingFont,
          bodyFont: DEFAULT_TYPOGRAPHY.bodyFont,
          monoFont: DEFAULT_TYPOGRAPHY.monoFont,
        },
      });
    }

    await tx.brandingChangeLog.create({
      data: {
        actorId,
        section: "THEME",
        action: "RESET",
        diffJson: JSON.stringify({
          publishImmediately,
          tokens: DEFAULT_THEME_TOKENS,
        }),
      },
    });

    return { draft, published };
  });

  if (publishImmediately) {
    safeRevalidateStorefront();
  }

  return result;
}

/**
 * Restores a prior published StoreThemeSettings version by creating a new
 * active PUBLISHED copy, syncing draft, logging ROLLBACK, and revalidating.
 */
export async function rollbackThemeVersion(versionId: string, actorId: string) {
  if (!versionId?.trim()) {
    throw new BrandingValidationError("versionId is required for rollback");
  }

  const target = await prisma.storeThemeSettings.findUnique({
    where: { id: versionId.trim() },
  });

  if (!target) {
    throw new BrandingNotFoundError(`Theme version ${versionId} not found`);
  }

  const validatedTokens = parseTokensJson(target.tokensJson);
  const tokensJson = JSON.stringify(validatedTokens);
  const now = new Date();

  const restored = await prisma.$transaction(async (tx) => {
    const existingDraft = await tx.storeThemeSettings.findFirst({
      where: { status: BrandingStatus.DRAFT },
      orderBy: { updatedAt: "desc" },
    });

    if (existingDraft) {
      await tx.storeThemeSettings.update({
        where: { id: existingDraft.id },
        data: {
          tokensJson,
          headingFont: target.headingFont,
          bodyFont: target.bodyFont,
          monoFont: target.monoFont,
        },
      });
    }

    const published = await tx.storeThemeSettings.create({
      data: {
        status: BrandingStatus.PUBLISHED,
        publishedAt: now,
        tokensJson,
        headingFont: target.headingFont,
        bodyFont: target.bodyFont,
        monoFont: target.monoFont,
      },
    });

    await tx.brandingChangeLog.create({
      data: {
        actorId,
        section: "THEME",
        action: "ROLLBACK",
        diffJson: JSON.stringify({
          restoredFromVersionId: target.id,
          newPublishedVersionId: published.id,
          tokens: validatedTokens,
        }),
      },
    });

    return published;
  });

  safeRevalidateStorefront();
  return restored;
}
