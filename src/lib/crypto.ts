import crypto from "node:crypto";

const SCRYPT_KEY_LEN = 64;
const SCRYPT_SALT_BYTES = 16;
const AES_ALGORITHM = "aes-256-gcm";
const AES_IV_BYTES = 12;
const AES_TAG_BYTES = 16;
const ENCRYPTED_PREFIX = "enc:v1";

function scryptAsync(password: string, salt: string, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

/**
 * Hashes a plaintext password using Node `crypto.scrypt` in the exact
 * `scrypt:<saltHex>:<hashHex>` format produced by `prisma/seed.ts`.
 */
export async function hashPassword(password: string): Promise<string> {
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("Password must be a non-empty string");
  }

  const saltHex = crypto.randomBytes(SCRYPT_SALT_BYTES).toString("hex");
  const derived = await scryptAsync(password, saltHex, SCRYPT_KEY_LEN);
  return `scrypt:${saltHex}:${derived.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a `scrypt:<saltHex>:<hashHex>` hash
 * using constant-time comparison (`crypto.timingSafeEqual`).
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (typeof password !== "string" || typeof storedHash !== "string" || password.length === 0) {
    return false;
  }

  const parts = storedHash.split(":");
  if (parts.length !== 3) {
    return false;
  }

  const [scheme, saltHex, hashHex] = parts;
  if (
    scheme !== "scrypt" ||
    saltHex.length === 0 ||
    hashHex.length === 0 ||
    hashHex.length % 2 !== 0 ||
    !/^[0-9a-fA-F]+$/.test(hashHex)
  ) {
    return false;
  }

  const expectedBuf = Buffer.from(hashHex, "hex");
  if (expectedBuf.length === 0) {
    return false;
  }

  try {
    const derivedBuf = await scryptAsync(password, saltHex, expectedBuf.length);
    if (derivedBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function getMasterEncryptionKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY?.trim();
  if (!raw || raw.startsWith("replace-with-")) {
    throw new Error("APP_ENCRYPTION_KEY environment variable is not configured");
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  if (/^[A-Za-z0-9+/=]{43,44}$/.test(raw)) {
    const decoded = Buffer.from(raw, "base64");
    if (decoded.length === 32) {
      return decoded;
    }
  }

  throw new Error("APP_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)");
}

/**
 * Encrypts sensitive credentials (e.g., Razorpay/NimbusPost secrets) using
 * AES-256-GCM and the external `APP_ENCRYPTION_KEY`.
 */
export function encryptSecret(plaintext: string): string {
  if (typeof plaintext !== "string") {
    throw new Error("Plaintext secret must be a string");
  }

  const key = getMasterEncryptionKey();
  const iv = crypto.randomBytes(AES_IV_BYTES);
  const cipher = crypto.createCipheriv(AES_ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENCRYPTED_PREFIX}:${iv.toString("hex")}:${authTag.toString("hex")}:${ciphertext.toString("hex")}`;
}

/**
 * Decrypts an `enc:v1:<ivHex>:<tagHex>:<ciphertextHex>` payload using AES-256-GCM.
 * Throws if the payload is malformed, the key is wrong, or the auth tag fails.
 */
export function decryptSecret(payload: string): string {
  if (typeof payload !== "string") {
    throw new Error("Encrypted payload must be a string");
  }

  const parts = payload.split(":");
  if (parts.length !== 5 || `${parts[0]}:${parts[1]}` !== ENCRYPTED_PREFIX) {
    throw new Error("Invalid encrypted secret format");
  }

  const [, , ivHex, tagHex, cipherHex] = parts;
  if (
    !/^[0-9a-fA-F]+$/.test(ivHex) ||
    !/^[0-9a-fA-F]+$/.test(tagHex) ||
    (cipherHex.length > 0 && !/^[0-9a-fA-F]+$/.test(cipherHex)) ||
    cipherHex.length % 2 !== 0
  ) {
    throw new Error("Malformed encrypted secret encoding");
  }

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(tagHex, "hex");
  const ciphertext = Buffer.from(cipherHex, "hex");

  if (iv.length !== AES_IV_BYTES || authTag.length !== AES_TAG_BYTES) {
    throw new Error("Invalid IV or auth tag length");
  }

  const key = getMasterEncryptionKey();
  const decipher = crypto.createDecipheriv(AES_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Masks a sensitive secret for safe admin display, preserving only the last 4 chars
 * when longer than 4 characters (e.g., `"rzp_live_1234567890"` -> `"****7890"`).
 */
export function maskSecret(secret: string): string {
  if (!secret) {
    return "";
  }
  if (secret.length <= 4) {
    return "****";
  }
  return `****${secret.slice(-4)}`;
}
