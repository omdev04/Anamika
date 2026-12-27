import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";

export interface StoragePutResult {
  key: string;
  url: string;
}

export interface StorageAdapter {
  putObject(key: string, buffer: Buffer, contentType: string): Promise<StoragePutResult>;
  deleteObject(key: string): Promise<void>;
}

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl?: string;
}

function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || "";
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || "";
  const publicUrl = process.env.R2_PUBLIC_URL?.trim() || undefined;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl };
}

function sanitizeStorageKey(rawKey: string): string {
  const normalized = rawKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("\0")) {
    throw new Error("Invalid storage object key");
  }

  const segments = normalized.split("/");
  if (segments.some((seg) => seg.length === 0 || seg === "." || seg === "..")) {
    throw new Error("Invalid storage object key: path traversal is not allowed");
  }

  return segments.join("/");
}

export function getLocalUploadsRoot(): string {
  const customDir = process.env.UPLOAD_DIR?.trim();
  return customDir ? path.resolve(customDir) : path.resolve(process.cwd(), "public", "uploads");
}

function resolveLocalUploadPath(sanitizedKey: string): string {
  const uploadsRoot = getLocalUploadsRoot();
  const targetPath = path.resolve(uploadsRoot, sanitizedKey);

  if (targetPath !== uploadsRoot && !targetPath.startsWith(uploadsRoot + path.sep)) {
    throw new Error("Invalid storage path outside uploads directory");
  }

  return targetPath;
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

let storedAssetsTableReady = false;

async function ensureStoredAssetsTable(): Promise<boolean> {
  if (process.env.VITEST || process.env.NODE_ENV === "test" || !process.env.DATABASE_URL) {
    return false;
  }
  if (storedAssetsTableReady) return true;
  try {
    await prisma.$executeRawUnsafe(
      "CREATE TABLE IF NOT EXISTS `stored_assets` (`storage_key` VARCHAR(255) NOT NULL PRIMARY KEY, `content_type` VARCHAR(120) NOT NULL, `data` LONGBLOB NOT NULL, `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3))"
    );
    storedAssetsTableReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function readStoredAssetFromDb(
  rawKey: string
): Promise<{ contentType: string; data: Buffer } | null> {
  const sanitizedKey = sanitizeStorageKey(rawKey);
  if (!(await ensureStoredAssetsTable())) return null;
  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ content_type: string; data: Uint8Array | Buffer }>>(
      "SELECT `content_type`, `data` FROM `stored_assets` WHERE `storage_key` = ? LIMIT 1",
      sanitizedKey
    );
    const row = rows[0];
    if (!row?.data) return null;
    return {
      contentType: row.content_type || "application/octet-stream",
      data: Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data),
    };
  } catch {
    return null;
  }
}

async function saveStoredAssetToDb(
  sanitizedKey: string,
  contentType: string,
  buffer: Buffer
): Promise<void> {
  if (!(await ensureStoredAssetsTable())) return;
  try {
    await prisma.$executeRawUnsafe(
      "INSERT INTO `stored_assets` (`storage_key`, `content_type`, `data`, `updated_at`) VALUES (?, ?, ?, NOW(3)) ON DUPLICATE KEY UPDATE `content_type` = VALUES(`content_type`), `data` = VALUES(`data`), `updated_at` = NOW(3)",
      sanitizedKey,
      contentType,
      buffer
    );
  } catch {
    // Non-fatal fallback if DB connection is temporarily unavailable
  }
}

async function deleteStoredAssetFromDb(sanitizedKey: string): Promise<void> {
  if (!(await ensureStoredAssetsTable())) return;
  try {
    await prisma.$executeRawUnsafe(
      "DELETE FROM `stored_assets` WHERE `storage_key` = ?",
      sanitizedKey
    );
  } catch {
    // Non-fatal
  }
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function encodeRfc3986Segment(segment: string): string {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function buildSigV4Headers(params: {
  method: "PUT" | "DELETE";
  host: string;
  canonicalUri: string;
  payloadHash: string;
  contentType?: string;
  accessKeyId: string;
  secretAccessKey: string;
}): Record<string, string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const headersMap: Record<string, string> = {
    host: params.host,
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate,
  };

  if (params.contentType) {
    headersMap["content-type"] = params.contentType;
  }

  const sortedKeys = Object.keys(headersMap).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersMap[k]}\n`).join("");
  const signedHeaders = sortedKeys.join(";");

  const canonicalRequest = [
    params.method,
    params.canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    params.payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outgoingHeaders: Record<string, string> = {
    "x-amz-content-sha256": params.payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization,
  };

  if (params.contentType) {
    outgoingHeaders["Content-Type"] = params.contentType;
  }

  return outgoingHeaders;
}

async function putObjectR2(
  r2: R2Config,
  sanitizedKey: string,
  buffer: Buffer,
  contentType: string
): Promise<StoragePutResult> {
  const host = `${r2.accountId}.r2.cloudflarestorage.com`;
  const encodedKeyPath = sanitizedKey.split("/").map(encodeRfc3986Segment).join("/");
  const canonicalUri = `/${encodeRfc3986Segment(r2.bucketName)}/${encodedKeyPath}`;
  const endpointUrl = `https://${host}${canonicalUri}`;
  const payloadHash = sha256Hex(buffer);

  const headers = buildSigV4Headers({
    method: "PUT",
    host,
    canonicalUri,
    payloadHash,
    contentType,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
  });

  const response = await fetch(endpointUrl, {
    method: "PUT",
    headers,
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new Error(`R2 putObject failed (${response.status}): ${errBody}`);
  }

  const publicUrl = r2.publicUrl
    ? `${r2.publicUrl.replace(/\/+$/, "")}/${encodedKeyPath}`
    : endpointUrl;

  return { key: sanitizedKey, url: publicUrl };
}

async function deleteObjectR2(r2: R2Config, sanitizedKey: string): Promise<void> {
  const host = `${r2.accountId}.r2.cloudflarestorage.com`;
  const encodedKeyPath = sanitizedKey.split("/").map(encodeRfc3986Segment).join("/");
  const canonicalUri = `/${encodeRfc3986Segment(r2.bucketName)}/${encodedKeyPath}`;
  const endpointUrl = `https://${host}${canonicalUri}`;
  const payloadHash = sha256Hex("");

  const headers = buildSigV4Headers({
    method: "DELETE",
    host,
    canonicalUri,
    payloadHash,
    accessKeyId: r2.accessKeyId,
    secretAccessKey: r2.secretAccessKey,
  });

  const response = await fetch(endpointUrl, {
    method: "DELETE",
    headers,
  });

  if (!response.ok && response.status !== 404) {
    const errBody = await response.text().catch(() => "");
    throw new Error(`R2 deleteObject failed (${response.status}): ${errBody}`);
  }
}

/**
 * Storage adapter supporting Cloudflare R2 (via S3-compatible REST + SigV4)
 * with an automatic local `public/uploads` fallback when R2 env vars are unset.
 */
export const storageAdapter: StorageAdapter = {
  async putObject(key: string, buffer: Buffer, contentType: string): Promise<StoragePutResult> {
    const sanitizedKey = sanitizeStorageKey(key);
    const r2 = getR2Config();

    if (r2) {
      return putObjectR2(r2, sanitizedKey, buffer, contentType);
    }

    const targetPath = resolveLocalUploadPath(sanitizedKey);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
    await saveStoredAssetToDb(sanitizedKey, contentType, buffer);
    return {
      key: sanitizedKey,
      url: `/api/uploads/${sanitizedKey}`,
    };
  },

  async deleteObject(key: string): Promise<void> {
    const sanitizedKey = sanitizeStorageKey(key);
    const r2 = getR2Config();

    if (r2) {
      await deleteObjectR2(r2, sanitizedKey);
      return;
    }

    const targetPath = resolveLocalUploadPath(sanitizedKey);
    try {
      await fs.unlink(targetPath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") {
        throw err;
      }
    }
    await deleteStoredAssetFromDb(sanitizedKey);
  },
};
