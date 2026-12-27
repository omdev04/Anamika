import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  maskSecret,
  verifyPassword,
} from "@/lib/crypto";
import { checkRateLimit, resetRateLimitStore } from "@/lib/rate-limit";
import { storageAdapter } from "@/lib/storage";
import { validateAndSanitizeUpload } from "@/lib/upload-validator";

function makePngBuffer(size = 64): Buffer {
  const buf = Buffer.alloc(Math.max(size, 16), 0);
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  return buf;
}

function makeWebpBuffer(size = 64): Buffer {
  const buf = Buffer.alloc(Math.max(size, 16), 0);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WEBP", 8, "ascii");
  return buf;
}

function makeJpegBuffer(size = 64): Buffer {
  const buf = Buffer.alloc(Math.max(size, 16), 0);
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]).copy(buf, 0);
  return buf;
}

function makeIcoBuffer(): Buffer {
  const buf = Buffer.alloc(22, 0);
  // ICO magic: 00 00 01 00, image count = 1 (01 00)
  Buffer.from([0x00, 0x00, 0x01, 0x00, 0x01, 0x00]).copy(buf, 0);
  return buf;
}

describe("crypto primitives", () => {
  const originalKey = process.env.APP_ENCRYPTION_KEY;

  beforeEach(() => {
    process.env.APP_ENCRYPTION_KEY =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.APP_ENCRYPTION_KEY;
    } else {
      process.env.APP_ENCRYPTION_KEY = originalKey;
    }
  });

  describe("hashPassword / verifyPassword", () => {
    it("hashes with scrypt:<salt>:<hash> format and verifies matching password", async () => {
      const hash = await hashPassword("Anamika@2026!");
      expect(hash).toMatch(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/);

      await expect(verifyPassword("Anamika@2026!", hash)).resolves.toBe(true);
      await expect(verifyPassword("WrongPassword!", hash)).resolves.toBe(false);
    });

    it("produces unique salts for identical passwords", async () => {
      const h1 = await hashPassword("SamePassword123");
      const h2 = await hashPassword("SamePassword123");
      expect(h1).not.toBe(h2);
    });

    it("verifies password hashes produced by prisma/seed.ts scryptSync format", async () => {
      const salt = crypto.randomBytes(16).toString("hex");
      const derived = crypto.scryptSync("ChangeMeImmediately!2026", salt, 64).toString("hex");
      const seededHash = `scrypt:${salt}:${derived}`;

      await expect(verifyPassword("ChangeMeImmediately!2026", seededHash)).resolves.toBe(true);
      await expect(verifyPassword("wrong", seededHash)).resolves.toBe(false);
    });

    it("returns false safely for malformed stored hashes", async () => {
      await expect(verifyPassword("secret", "")).resolves.toBe(false);
      await expect(verifyPassword("secret", "bcrypt:$2b$10$abc")).resolves.toBe(false);
      await expect(verifyPassword("secret", "scrypt:salt:nothex!")).resolves.toBe(false);
    });
  });

  describe("encryptSecret / decryptSecret", () => {
    it("round-trips Razorpay and NimbusPost secrets using AES-256-GCM", () => {
      const secret = "rzp_live_secret_9876543210!@#";
      const encrypted1 = encryptSecret(secret);
      const encrypted2 = encryptSecret(secret);

      expect(encrypted1).not.toContain(secret);
      expect(encrypted1).not.toBe(encrypted2);
      expect(decryptSecret(encrypted1)).toBe(secret);
      expect(decryptSecret(encrypted2)).toBe(secret);
    });

    it("throws on tampered ciphertext or auth tag", () => {
      const encrypted = encryptSecret("nimbus_api_password_xyz");
      const parts = encrypted.split(":");
      expect(parts.length).toBeGreaterThanOrEqual(4);

      // Tamper ciphertext (last part)
      const lastIdx = parts.length - 1;
      const origCipher = parts[lastIdx];
      const flippedChar = origCipher[0] === "a" ? "b" : "a";
      const tamperedCipher = [...parts];
      tamperedCipher[lastIdx] = flippedChar + origCipher.slice(1);
      expect(() => decryptSecret(tamperedCipher.join(":"))).toThrow();

      // Tamper auth tag (second-to-last part)
      const tagIdx = parts.length - 2;
      const origTag = parts[tagIdx];
      const flippedTagChar = origTag[0] === "0" ? "1" : "0";
      const tamperedTag = [...parts];
      tamperedTag[tagIdx] = flippedTagChar + origTag.slice(1);
      expect(() => decryptSecret(tamperedTag.join(":"))).toThrow();
    });

    it("throws when APP_ENCRYPTION_KEY is missing or wrong", () => {
      const encrypted = encryptSecret("my-secret");
      process.env.APP_ENCRYPTION_KEY =
        "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
      expect(() => decryptSecret(encrypted)).toThrow();

      delete process.env.APP_ENCRYPTION_KEY;
      expect(() => encryptSecret("my-secret")).toThrow();
    });
  });

  describe("maskSecret", () => {
    it('masks "rzp_live_1234567890" as "****7890"', () => {
      expect(maskSecret("rzp_live_1234567890")).toBe("****7890");
    });

    it("masks short and empty secrets safely", () => {
      expect(maskSecret("1234")).toBe("****");
      expect(maskSecret("ab")).toBe("****");
      expect(maskSecret("")).toBe("");
    });
  });
});

describe("validateAndSanitizeUpload", () => {
  it("accepts valid PNG, WebP, and SVG for logo and favicon (plus ICO for favicon)", () => {
    const pngRes = validateAndSanitizeUpload({
      buffer: makePngBuffer(),
      mimeType: "image/png",
      fileName: "logo.png",
      kind: "logo",
    });
    expect(pngRes.ok).toBe(true);
    if (pngRes.ok) {
      expect(pngRes.contentType).toBe("image/png");
      expect(pngRes.ext).toBe("png");
    }

    const webpRes = validateAndSanitizeUpload({
      buffer: makeWebpBuffer(),
      mimeType: "image/webp",
      fileName: "logo.webp",
      kind: "logo",
    });
    expect(webpRes.ok).toBe(true);
    if (webpRes.ok) {
      expect(webpRes.contentType).toBe("image/webp");
      expect(webpRes.ext).toBe("webp");
    }

    const svgRes = validateAndSanitizeUpload({
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#0B1F3A"/></svg>'),
      mimeType: "image/svg+xml",
      fileName: "brand.svg",
      kind: "logo",
    });
    expect(svgRes.ok).toBe(true);
    if (svgRes.ok) {
      expect(svgRes.contentType).toBe("image/svg+xml");
      expect(svgRes.ext).toBe("svg");
      expect(svgRes.buffer.toString("utf8")).toContain("<circle");
    }

    const icoRes = validateAndSanitizeUpload({
      buffer: makeIcoBuffer(),
      mimeType: "image/x-icon",
      fileName: "favicon.ico",
      kind: "favicon",
    });
    expect(icoRes.ok).toBe(true);
    if (icoRes.ok) {
      expect(icoRes.contentType).toBe("image/x-icon");
      expect(icoRes.ext).toBe("ico");
    }
  });

  it("strips <script>, on* attributes, javascript: URLs, and <foreignObject> from SVG uploads", () => {
    const maliciousSvg = `<?xml version="1.0" encoding="UTF-8"?>
      <svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" viewBox="0 0 100 100">
        <script>alert('xss')</script>
        <rect x="0" y="0" width="100" height="100" onclick='stealCookies()' fill="#0F766E" />
        <a href="javascript:alert(2)"><text x="10" y="20">Click</text></a>
        <a href="j&#97;vascript:alert(3)"><path d="M0 0 L10 10" onmouseover=alert(4) /></a>
        <foreignObject width="100" height="100"><body xmlns="http://www.w3.org/1999/xhtml"><script>evil()</script></body></foreignObject>
      </svg>`;

    const result = validateAndSanitizeUpload({
      buffer: Buffer.from(maliciousSvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "icon.svg",
      kind: "favicon",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      const cleaned = result.buffer.toString("utf8");
      expect(cleaned).not.toMatch(/<script/i);
      expect(cleaned).not.toMatch(/<foreignObject/i);
      expect(cleaned).not.toMatch(/\bonload\s*=/i);
      expect(cleaned).not.toMatch(/\bonclick\s*=/i);
      expect(cleaned).not.toMatch(/\bonmouseover\s*=/i);
      expect(cleaned).not.toMatch(/javascript:/i);
      expect(cleaned).toContain("<rect");
      expect(cleaned).toContain("<svg");
    }
  });

  it("strips SMIL attributeName=href/on* and data:image/svg+xml URIs, and handles self-closing SVG", () => {
    const smilSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
      <animate attributeName="href" values="javascript:alert(1)" />
      <set attributeName="onmouseover" to="alert(2)" />
      <image href="data:image/svg+xml;utf8,<svg onload=alert(3)/>" />
      <circle cx="5" cy="5" r="4" />
    </svg>`;
    const smilRes = validateAndSanitizeUpload({
      buffer: Buffer.from(smilSvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "smil.svg",
      kind: "logo",
    });
    expect(smilRes.ok).toBe(true);
    if (smilRes.ok) {
      const cleaned = smilRes.buffer.toString("utf8");
      expect(cleaned).not.toMatch(/<animate/i);
      expect(cleaned).not.toMatch(/<set/i);
      expect(cleaned).not.toMatch(/data:image\/svg\+xml/i);
      expect(cleaned).toContain("<circle");
    }

    const selfClosingRes = validateAndSanitizeUpload({
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" />', "utf8"),
      mimeType: "image/svg+xml",
      fileName: "empty.svg",
      kind: "logo",
    });
    expect(selfClosingRes.ok).toBe(true);
    if (selfClosingRes.ok) {
      expect(selfClosingRes.buffer.toString("utf8")).not.toMatch(/\bonload/i);
    }
  });

  it("blocks SVG XSS review edge cases: backtick quotes, uppercase SMIL + semicolon values, oversized XML entities, and CSS escapes/external url/data:svg", () => {
    // 1. Backtick attribute quote bypass
    const backtickSvg = `<svg xmlns="http://www.w3.org/2000/svg"><circle id=\` /><script>alert(1)</script><circle x=\` /></svg>`;
    const backtickRes = validateAndSanitizeUpload({
      buffer: Buffer.from(backtickSvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "backtick.svg",
      kind: "logo",
    });
    expect(backtickRes.ok).toBe(true);
    if (backtickRes.ok) {
      const cleaned = backtickRes.buffer.toString("utf8");
      expect(cleaned).not.toMatch(/<script/i);
      expect(cleaned).not.toContain("alert(1)");
      expect(cleaned).not.toContain("`");
    }

    // 2. Uppercase SMIL tag + semicolon-separated values (including entity-encoded schemes)
    const smilUpperSvg = `<svg xmlns="http://www.w3.org/2000/svg">
      <SET attributeName="onmouseover" to="alert(1)" />
      <ANIMATE attributeName="fill" values="0;javascript:alert(2)" />
      <ANIMATE attributeName="fill" values="0;&#x6a;avascript:alert(3)" to="javascript&colon;alert(4)" />
      <rect width="10" height="10" />
    </svg>`;
    const smilUpperRes = validateAndSanitizeUpload({
      buffer: Buffer.from(smilUpperSvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "smil-upper.svg",
      kind: "logo",
    });
    expect(smilUpperRes.ok).toBe(true);
    if (smilUpperRes.ok) {
      const cleaned = smilUpperRes.buffer.toString("utf8");
      expect(cleaned).not.toMatch(/<SET/i);
      expect(cleaned).not.toMatch(/javascript:/i);
      expect(cleaned).not.toMatch(/&#x6a;/i);
      expect(cleaned).not.toMatch(/&colon;/i);
      expect(cleaned).toContain("<rect");
    }

    // 3. Large numeric XML entities must not throw RangeError
    const bigEntitySvg = `<svg xmlns="http://www.w3.org/2000/svg"><a href="&#99999999;&#x99999999;javascript:alert(1)"><rect width="10" height="10" /></a></svg>`;
    const bigEntityRes = validateAndSanitizeUpload({
      buffer: Buffer.from(bigEntitySvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "entity.svg",
      kind: "logo",
    });
    expect(bigEntityRes.ok).toBe(true);
    if (bigEntityRes.ok) {
      expect(bigEntityRes.buffer.toString("utf8")).not.toMatch(/javascript:/i);
    }

    // 4. CSS escapes, data:image/svg+xml, and external url(...) in <style> and style=""
    const cssBypassSvg = `<svg xmlns="http://www.w3.org/2000/svg">
      <style>
        .bad1 { background: url(data:image/svg+xml;base64,PHN2Zz4=); }
        .bad2 { background: url(https://evil.example/track.png); }
      </style>
      <rect width="10" height="10" style="background: \\6a avascript:alert(1)" />
      <circle cx="5" cy="5" r="4" style="fill: url(#safeGrad)" />
    </svg>`;
    const cssRes = validateAndSanitizeUpload({
      buffer: Buffer.from(cssBypassSvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "css.svg",
      kind: "logo",
    });
    expect(cssRes.ok).toBe(true);
    if (cssRes.ok) {
      const cleaned = cssRes.buffer.toString("utf8");
      expect(cleaned).not.toMatch(/data:image\/svg\+xml/i);
      expect(cleaned).not.toMatch(/evil\.example/i);
      expect(cleaned).not.toMatch(/6a\s*avascript/i);
      expect(cleaned).toContain("url(#safeGrad)");
    }

    // 5. External <use> href / xlink:href stripped; local #fragment preserved
    const useSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
      <defs><circle id="localIcon" cx="5" cy="5" r="4" /></defs>
      <use href="https://evil.example/sprite.svg#icon" />
      <use xlink:href="//evil.example/sprite.svg#icon" />
      <use href="http://127.0.0.1/internal.svg#secret" />
      <use href="#localIcon" />
    </svg>`;
    const useRes = validateAndSanitizeUpload({
      buffer: Buffer.from(useSvg, "utf8"),
      mimeType: "image/svg+xml",
      fileName: "use.svg",
      kind: "logo",
    });
    expect(useRes.ok).toBe(true);
    if (useRes.ok) {
      const cleaned = useRes.buffer.toString("utf8");
      expect(cleaned).not.toMatch(/evil\.example/i);
      expect(cleaned).not.toMatch(/127\.0\.0\.1/i);
      expect(cleaned).toContain('href="#localIcon"');
    }
  });

  it("rejects .exe files and spoofed PNG magic bytes", () => {
    const exeHeader = Buffer.from("MZ\x90\x00\x03\x00\x00\x00", "binary");
    const exeRes = validateAndSanitizeUpload({
      buffer: exeHeader,
      mimeType: "application/x-msdownload",
      fileName: "payload.exe",
      kind: "logo",
    });
    expect(exeRes.ok).toBe(false);

    const spoofedPng = validateAndSanitizeUpload({
      buffer: Buffer.from("NOT_A_REAL_PNG_FILE_CONTENT"),
      mimeType: "image/png",
      fileName: "spoofed.png",
      kind: "product",
    });
    expect(spoofedPng.ok).toBe(false);

    const validPngWithExeName = validateAndSanitizeUpload({
      buffer: makePngBuffer(),
      mimeType: "image/png",
      fileName: "evil.exe",
      kind: "product",
    });
    expect(validPngWithExeName.ok).toBe(false);
  });

  it("enforces size limits (>2MB for logo/favicon, >5MB for product)", () => {
    const over2Mb = makePngBuffer(2 * 1024 * 1024 + 1);
    expect(
      validateAndSanitizeUpload({
        buffer: over2Mb,
        mimeType: "image/png",
        fileName: "big-logo.png",
        kind: "logo",
      }).ok
    ).toBe(false);

    expect(
      validateAndSanitizeUpload({
        buffer: over2Mb,
        mimeType: "image/png",
        fileName: "big-favicon.png",
        kind: "favicon",
      }).ok
    ).toBe(false);

    // 2.5MB PNG is allowed for product (<= 5MB)
    const product2_5Mb = makePngBuffer(Math.floor(2.5 * 1024 * 1024));
    expect(
      validateAndSanitizeUpload({
        buffer: product2_5Mb,
        mimeType: "image/png",
        fileName: "apron.png",
        kind: "product",
      }).ok
    ).toBe(true);

    // >5MB rejected for product
    const over5Mb = makePngBuffer(5 * 1024 * 1024 + 1);
    expect(
      validateAndSanitizeUpload({
        buffer: over5Mb,
        mimeType: "image/png",
        fileName: "huge-apron.png",
        kind: "product",
      }).ok
    ).toBe(false);
  });

  it("rejects SVG for product uploads and accepts PNG/WebP/JPEG for products", () => {
    const svgForProduct = validateAndSanitizeUpload({
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'),
      mimeType: "image/svg+xml",
      fileName: "product.svg",
      kind: "product",
    });
    expect(svgForProduct.ok).toBe(false);

    const jpegForProduct = validateAndSanitizeUpload({
      buffer: makeJpegBuffer(),
      mimeType: "image/jpeg",
      fileName: "apron.jpg",
      kind: "product",
    });
    expect(jpegForProduct.ok).toBe(true);
    if (jpegForProduct.ok) {
      expect(jpegForProduct.contentType).toBe("image/jpeg");
      expect(jpegForProduct.ext).toBe("jpg");
    }
  });
});

describe("storageAdapter (local fallback)", () => {
  const testKey = "test-uploads/unit-test-logo.png";
  const localPath = path.resolve(process.cwd(), "public", "uploads", testKey);

  afterEach(async () => {
    await fs.rm(path.resolve(process.cwd(), "public", "uploads", "test-uploads"), {
      recursive: true,
      force: true,
    });
  });

  it("stores and deletes objects under public/uploads when R2 env vars are unset", async () => {
    const data = makePngBuffer(32);
    const saved = await storageAdapter.putObject(testKey, data, "image/png");
    expect(saved.key).toBe(testKey);
    expect(saved.url).toBe(`/api/uploads/${testKey}`);

    const readBack = await fs.readFile(localPath);
    expect(readBack.equals(data)).toBe(true);

    await storageAdapter.deleteObject(testKey);
    await expect(fs.stat(localPath)).rejects.toThrow();
  });

  it("rejects path traversal keys", async () => {
    await expect(
      storageAdapter.putObject("../../outside.png", makePngBuffer(), "image/png")
    ).rejects.toThrow();
  });

  it("uses S3-compatible SigV4 REST requests when R2 env vars are configured", async () => {
    const originalEnv = {
      R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
      R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
      R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
      R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
      R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
    };

    process.env.R2_ACCOUNT_ID = "acc123";
    process.env.R2_ACCESS_KEY_ID = "key123";
    process.env.R2_SECRET_ACCESS_KEY = "secret123";
    process.env.R2_BUCKET_NAME = "anamika-assets";
    process.env.R2_PUBLIC_URL = "https://cdn.anamikagarments.in";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "",
    });
    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    try {
      const putRes = await storageAdapter.putObject("branding/logo.png", makePngBuffer(16), "image/png");
      expect(putRes).toEqual({
        key: "branding/logo.png",
        url: "https://cdn.anamikagarments.in/branding/logo.png",
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [putUrl, putInit] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(putUrl).toBe("https://acc123.r2.cloudflarestorage.com/anamika-assets/branding/logo.png");
      expect(putInit.method).toBe("PUT");
      const putHeaders = putInit.headers as Record<string, string>;
      expect(putHeaders.Authorization).toMatch(/^AWS4-HMAC-SHA256 Credential=key123\/\d{8}\/auto\/s3\/aws4_request/);
      expect(putHeaders["x-amz-content-sha256"]).toMatch(/^[0-9a-f]{64}$/);

      await storageAdapter.deleteObject("branding/logo.png");
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const [delUrl, delInit] = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(delUrl).toBe("https://acc123.r2.cloudflarestorage.com/anamika-assets/branding/logo.png");
      expect(delInit.method).toBe("DELETE");
    } finally {
      globalThis.fetch = originalFetch;
      for (const [k, v] of Object.entries(originalEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });
});

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimitStore();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T10:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests up to limit, blocks excess, and resets after windowMs", () => {
    const key = "login:127.0.0.1";
    const r1 = checkRateLimit(key, 3, 60_000);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit(key, 3, 60_000);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(key, 3, 60_000);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    const r4 = checkRateLimit(key, 3, 60_000);
    expect(r4.allowed).toBe(false);
    expect(r4.remaining).toBe(0);

    // Different key is unaffected
    const other = checkRateLimit("login:10.0.0.2", 3, 60_000);
    expect(other.allowed).toBe(true);
    expect(other.remaining).toBe(2);

    // Advance past window
    vi.advanceTimersByTime(60_001);
    const afterReset = checkRateLimit(key, 3, 60_000);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(2);
  });
});
