import { NextResponse } from "next/server";
import { z } from "zod";
import { invalidateCacheTags } from "@/lib/cache";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";
import {
  BrandingNotFoundError,
  BrandingValidationError,
  brandingInputSchema,
  getAdminBrandingWorkspace,
  publishBrandingAndTheme,
  resetThemeToDefault,
  rollbackThemeVersion,
  saveBrandingDraft,
  saveThemeDraft,
  themeSettingsInputSchema,
} from "@/modules/branding/admin-service";

const brandingActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_draft"),
    branding: brandingInputSchema.optional(),
    theme: themeSettingsInputSchema.optional(),
  }),
  z.object({
    action: z.literal("publish"),
    branding: brandingInputSchema.optional(),
    theme: themeSettingsInputSchema.optional(),
  }),
  z.object({
    action: z.literal("reset"),
    publishImmediately: z.boolean().optional().default(false),
  }),
  z.object({
    action: z.literal("rollback"),
    versionId: z.string().trim().min(1, "versionId is required"),
  }),
]);

function handleBrandingError(error: unknown): NextResponse | null {
  const authRes = authErrorResponse(error);
  if (authRes) return authRes;
  if (error instanceof BrandingValidationError || error instanceof BrandingNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  return null;
}

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "branding:read");

    const workspace = await getAdminBrandingWorkspace();
    return NextResponse.json(workspace);
  } catch (error) {
    const handled = handleBrandingError(error);
    if (handled) return handled;
    throw error;
  }
}

async function handleMutate(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    requirePermission(user, "branding:write");

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    const parsed = brandingActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid branding payload" },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    if (payload.action === "save_draft") {
      if (!payload.branding && !payload.theme) {
        return NextResponse.json(
          { error: "Either branding or theme must be provided to save draft" },
          { status: 400 }
        );
      }
      const brandingDraft = payload.branding
        ? await saveBrandingDraft(payload.branding, user.id)
        : null;
      const themeDraft = payload.theme
        ? await saveThemeDraft(payload.theme, user.id)
        : null;
      return NextResponse.json({ status: "DRAFT_SAVED", brandingDraft, themeDraft });
    }

    if (payload.action === "publish") {
      const published = await publishBrandingAndTheme(
        { branding: payload.branding, theme: payload.theme },
        user.id
      );
      invalidateCacheTags(["branding"]);
      return NextResponse.json({ status: "PUBLISHED", ...published });
    }

    if (payload.action === "reset") {
      const resetResult = await resetThemeToDefault(user.id, payload.publishImmediately);
      invalidateCacheTags(["branding"]);
      return NextResponse.json({ status: "RESET", ...resetResult });
    }

    const restored = await rollbackThemeVersion(payload.versionId, user.id);
    invalidateCacheTags(["branding"]);
    return NextResponse.json({ status: "ROLLED_BACK", theme: restored });
  } catch (error) {
    const handled = handleBrandingError(error);
    if (handled) return handled;
    throw error;
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  return handleMutate(req);
}

export async function PUT(req: Request): Promise<NextResponse> {
  return handleMutate(req);
}
