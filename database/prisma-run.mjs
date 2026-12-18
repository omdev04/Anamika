import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const rootDir = path.resolve(import.meta.dirname, "..");
const envPath = path.join(rootDir, ".env");

if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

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
  const query = needsSsl ? "?sslaccept=strict" : "";
  process.env.DATABASE_URL = `mysql://${auth}@${host}:${port}/${encodeURIComponent(process.env.DB_NAME.trim())}${query}`;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node database/prisma-run.mjs <prisma-args... | seed>");
  process.exit(1);
}

if (args[0] === "seed") {
  const { createRequire } = await import("node:module");
  const { pathToFileURL } = await import("node:url");
  const require = createRequire(import.meta.url);
  const esbuild = require("esbuild");
  const outFile = path.join(import.meta.dirname, ".seed-run.mjs");
  await esbuild.build({
    entryPoints: [path.join(rootDir, "prisma", "seed.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: outFile,
    external: ["@prisma/client"],
  });
  try {
    const { PrismaClient } = require("@prisma/client");
    const { seedDatabase } = await import(pathToFileURL(outFile).href);
    const client = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
    try {
      await seedDatabase(client);
      console.log("Database seeded successfully.");
    } finally {
      await client.$disconnect();
    }
  } finally {
    if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
  }
  process.exit(0);
}

const prismaEntry = path.join(rootDir, "node_modules", "prisma", "build", "index.js");
const res = spawnSync(process.execPath, [prismaEntry, ...args], {
  cwd: rootDir,
  env: process.env,
  stdio: "inherit",
});

process.exit(res.status ?? 1);
