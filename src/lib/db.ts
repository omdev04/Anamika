import { PrismaClient } from "@prisma/client";

/**
 * Builds a MySQL connection string from discrete DB_* env variables when
 * DATABASE_URL is not explicitly set, and populates process.env.DATABASE_URL.
 */
export function resolveDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const host = process.env.DB_HOST?.trim();
  const port = process.env.DB_PORT?.trim() || "3306";
  const name = process.env.DB_NAME?.trim();
  const user = process.env.DB_USER?.trim();
  const password = process.env.DB_PASSWORD ?? "";

  if (!host || !name || !user) {
    return undefined;
  }

  const auth = password
    ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}`
    : encodeURIComponent(user);
  const needsSsl =
    process.env.DB_SSL?.trim().toLowerCase() !== "false" &&
    (process.env.DB_SSL?.trim().toLowerCase() === "true" ||
      port === "4000" ||
      host.endsWith(".tidbcloud.com") ||
      host.endsWith(".aivencloud.com") ||
      host.endsWith(".psdb.cloud"));
  const query = needsSsl ? "?sslaccept=strict" : "";
  const url = `mysql://${auth}@${host}:${port}/${encodeURIComponent(name)}${query}`;
  process.env.DATABASE_URL = url;
  return url;
}

const resolvedUrl = resolveDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Global-cached PrismaClient singleton to prevent exhausting MySQL connections
 * during Next.js development hot reloads.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasourceUrl: resolvedUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
