import crypto from "node:crypto";

/**
 * Verifies the `CRON_SECRET` via `Authorization: Bearer <secret>` or `x-cron-secret`
 * using constant-time comparison. Returns false if `CRON_SECRET` is unset or invalid.
 */
export function verifyCronSecret(req: Request): boolean {
  const expected = process.env.CRON_SECRET?.trim() || "";
  if (!expected) {
    return false;
  }

  const authHeader = req.headers.get("authorization")?.trim() || "";
  const cronHeader = req.headers.get("x-cron-secret")?.trim() || "";

  let provided = "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    provided = authHeader.slice(7).trim();
  } else if (cronHeader) {
    provided = cronHeader;
  }

  if (!provided) {
    return false;
  }

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}
