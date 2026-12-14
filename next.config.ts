import type { NextConfig } from "next";

if (!process.env.DATABASE_URL && process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER) {
  const user = encodeURIComponent(process.env.DB_USER.trim());
  const password = process.env.DB_PASSWORD ?? "";
  const auth = password ? `${user}:${encodeURIComponent(password)}` : user;
  const port = process.env.DB_PORT?.trim() || "3306";
  process.env.DATABASE_URL = `mysql://${auth}@${process.env.DB_HOST.trim()}:${port}/${encodeURIComponent(process.env.DB_NAME.trim())}`;
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["pdfkit"],
};

export default nextConfig;
