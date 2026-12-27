import type { NextConfig } from "next";

if (!process.env.DATABASE_URL && process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER) {
  const host = process.env.DB_HOST.trim();
  const user = encodeURIComponent(process.env.DB_USER.trim());
  const password = process.env.DB_PASSWORD ?? "";
  const auth = password ? `${user}:${encodeURIComponent(password)}` : user;
  const port = process.env.DB_PORT?.trim() || "3306";
  const needsSsl =
    process.env.DB_SSL?.trim().toLowerCase() !== "false" &&
    (process.env.DB_SSL?.trim().toLowerCase() === "true" ||
      port === "4000" ||
      host.endsWith(".tidbcloud.com") ||
      host.endsWith(".aivencloud.com") ||
      host.endsWith(".psdb.cloud"));
  const query = needsSsl
    ? "?sslaccept=strict&connection_limit=8&pool_timeout=15"
    : "?connection_limit=8&pool_timeout=15";
  process.env.DATABASE_URL = `mysql://${auth}@${host}:${port}/${encodeURIComponent(process.env.DB_NAME.trim())}${query}`;
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["pdfkit"],
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: "/api/uploads/:path*",
      },
    ];
  },
};

export default nextConfig;
