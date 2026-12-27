import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getLocalUploadsRoot, readStoredAssetFromDb } from "@/lib/storage";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".json": "application/json",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  const { key } = await context.params;
  if (!Array.isArray(key) || key.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  for (const seg of key) {
    if (!seg || seg === "." || seg === ".." || seg.includes("/") || seg.includes("\\") || seg.includes("\0")) {
      return NextResponse.json({ error: "Invalid asset path" }, { status: 400 });
    }
  }

  const uploadsRoot = getLocalUploadsRoot();
  const targetPath = path.resolve(uploadsRoot, ...key);
  if (targetPath !== uploadsRoot && !targetPath.startsWith(uploadsRoot + path.sep)) {
    return NextResponse.json({ error: "Invalid asset path" }, { status: 400 });
  }

  let buffer: Buffer | null = null;
  let dbContentType: string | null = null;

  try {
    buffer = await fs.readFile(targetPath);
  } catch {
    const publicFallback = path.resolve(process.cwd(), "public", "uploads", ...key);
    if (
      publicFallback !== targetPath &&
      publicFallback.startsWith(path.resolve(process.cwd(), "public", "uploads") + path.sep)
    ) {
      try {
        buffer = await fs.readFile(publicFallback);
      } catch {
        buffer = null;
      }
    }
  }

  // Persistent DB fallback: survives container rebuilds & redeploys on Render/Vercel
  if (!buffer) {
    const dbAsset = await readStoredAssetFromDb(key.join("/"));
    if (dbAsset) {
      buffer = dbAsset.data;
      dbContentType = dbAsset.contentType;
      // Re-hydrate local disk cache best-effort
      try {
        await fs.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.writeFile(targetPath, buffer);
      } catch {
        // Ignore read-only filesystem errors
      }
    }
  }

  if (!buffer) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = dbContentType || MIME_BY_EXT[ext] || "application/octet-stream";

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
