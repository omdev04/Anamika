import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { storageAdapter } from "@/lib/storage";
import { validateAndSanitizeUpload, type UploadKind } from "@/lib/upload-validator";
import { requirePermission } from "@/modules/auth/rbac";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const ALLOWED_UPLOAD_KINDS = new Set<UploadKind>(["logo", "favicon", "product", "banner"]);

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json({ error: "Expected multipart/form-data payload" }, { status: 400 });
    }

    const rawKind = String(formData.get("kind") ?? "logo").trim().toLowerCase() as UploadKind;
    if (!ALLOWED_UPLOAD_KINDS.has(rawKind)) {
      return NextResponse.json(
        { error: "Upload kind must be 'logo', 'favicon', 'product', or 'banner'" },
        { status: 400 }
      );
    }

    requirePermission(
      user,
      rawKind === "product" ? "products:write" : rawKind === "banner" ? "cms:write" : "branding:write"
    );

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json({ error: "File field is required" }, { status: 400 });
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = validateAndSanitizeUpload({
      buffer,
      mimeType: fileEntry.type || "",
      fileName: fileEntry.name || "upload",
      kind: rawKind,
    });

    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const folder = rawKind === "product" ? "products" : rawKind === "banner" ? "banners" : "branding";
    const key = `${folder}/${rawKind}-${Date.now()}-${crypto.randomUUID()}.${validation.ext}`;
    const stored = await storageAdapter.putObject(
      key,
      validation.buffer,
      validation.contentType
    );

    if (rawKind !== "product" && rawKind !== "banner") {
      await prisma.brandingChangeLog
        .create({
          data: {
            actorId: user.id,
            section: "BRANDING",
            action: "UPLOAD_ASSET",
            diffJson: JSON.stringify({
              kind: rawKind,
              key: stored.key,
              url: stored.url,
              contentType: validation.contentType,
            }),
          },
        })
        .catch(() => null);
    }

    return NextResponse.json(
      {
        key: stored.key,
        url: stored.url,
        contentType: validation.contentType,
      },
      { status: 201 }
    );
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
