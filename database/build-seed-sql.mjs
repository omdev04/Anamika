import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

const rootDir = path.resolve(import.meta.dirname, "..");
const outFile = path.join(import.meta.dirname, ".seed-bundle.mjs");

await esbuild.build({
  entryPoints: [path.join(rootDir, "prisma", "seed.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: outFile,
  external: ["@prisma/client"],
});

const { seedDatabase } = await import(pathToFileURL(outFile).href);
fs.unlinkSync(outFile);

// Map Prisma model delegate names to MySQL table names
const MODEL_TO_TABLE = {
  role: "roles",
  permission: "permissions",
  rolePermission: "role_permissions",
  user: "users",
  userRole: "user_roles",
  category: "categories",
  profession: "professions",
  attribute: "attributes",
  attributeValue: "attribute_values",
  product: "products",
  productCategory: "product_categories",
  productProfession: "product_professions",
  productAttribute: "product_attributes",
  productAttributeValue: "product_attribute_values",
  productVariant: "product_variants",
  variantAttributeValue: "variant_attribute_values",
  inventory: "inventory",
  stockMovement: "stock_movements",
  storeSetting: "store_settings",
  storeBranding: "store_branding",
  storeThemeSettings: "store_theme_settings",
  testimonial: "testimonials",
  faq: "faqs",
  review: "reviews",
};

// Track created records in memory so lookups return realistic IDs
const store = new Map();
const sqlStatements = [];

function esc(val) {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "1" : "0";
  if (typeof val === "number") return String(val);
  if (val instanceof Date) {
    return `'${val.toISOString().slice(0, 23).replace("T", " ")}'`;
  }
  if (typeof val === "object") {
    val = JSON.stringify(val);
  }
  return `'${String(val)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")}'`;
}

function getRows(table) {
  if (!store.has(table)) store.set(table, []);
  return store.get(table);
}

function emitInsert(table, row, ignore = false) {
  const cols = Object.keys(row).map((c) => `\`${c}\``).join(", ");
  const vals = Object.values(row).map(esc).join(", ");
  const verb = ignore ? "INSERT IGNORE INTO" : "INSERT INTO";
  sqlStatements.push(`${verb} \`${table}\` (${cols}) VALUES (${vals});`);
}

// Columns with @updatedAt that Prisma auto-populates
const HAS_UPDATED_AT = new Set([
  "roles",
  "users",
  "categories",
  "professions",
  "attributes",
  "attribute_values",
  "products",
  "product_variants",
  "inventory",
  "store_settings",
  "store_branding",
  "store_theme_settings",
]);

const HAS_CREATED_AT = new Set([
  "roles",
  "permissions",
  "users",
  "user_roles",
  "categories",
  "professions",
  "attributes",
  "attribute_values",
  "products",
  "product_variants",
  "stock_movements",
  "store_branding",
  "store_theme_settings",
]);

function normalizeRow(table, data) {
  const now = new Date();
  const row = { ...data };
  if (!row.id && table !== "role_permissions" && table !== "user_roles" && table !== "product_categories" && table !== "product_professions" && table !== "product_attributes" && table !== "product_attribute_values" && table !== "variant_attribute_values") {
    row.id = `seed_${table}_${crypto.randomUUID().slice(0, 12)}`;
  }
  if (HAS_CREATED_AT.has(table) && !row.createdAt) {
    row.createdAt = now;
  }
  if (HAS_UPDATED_AT.has(table) && !row.updatedAt) {
    row.updatedAt = now;
  }
  return row;
}

function matchesWhere(row, where) {
  if (!where) return true;
  for (const [k, v] of Object.entries(where)) {
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date)) {
      // Composite unique like roleId_permissionId: { roleId, permissionId }
      for (const [ck, cv] of Object.entries(v)) {
        if (row[ck] !== cv) return false;
      }
    } else if (row[k] !== v) {
      return false;
    }
  }
  return true;
}

const mockClient = new Proxy(
  {},
  {
    get(_target, prop) {
      if (prop === "$transaction") {
        return async (fn) => fn(mockClient);
      }
      const table = MODEL_TO_TABLE[String(prop)];
      if (!table) {
        return {
          findFirst: async () => null,
          findUnique: async () => null,
          create: async ({ data }) => data,
          upsert: async ({ create }) => create,
        };
      }
      return {
        findFirst: async ({ where } = {}) => {
          return getRows(table).find((r) => matchesWhere(r, where)) ?? null;
        },
        findUnique: async ({ where } = {}) => {
          return getRows(table).find((r) => matchesWhere(r, where)) ?? null;
        },
        create: async ({ data }) => {
          const row = normalizeRow(table, data);
          getRows(table).push(row);
          emitInsert(table, row, true);
          return row;
        },
        upsert: async ({ where, create }) => {
          const existing = getRows(table).find((r) => matchesWhere(r, where));
          if (existing) return existing;
          const row = normalizeRow(table, create);
          getRows(table).push(row);
          emitInsert(table, row, true);
          return row;
        },
      };
    },
  },
);

await seedDatabase(mockClient);

const seedHeader = [
  "-- Anamika Garments Seed Data (MySQL / InnoDB)",
  "-- Generated from prisma/seed.ts",
  "SET FOREIGN_KEY_CHECKS = 0;",
  "",
].join("\n");

const seedFooter = "\nSET FOREIGN_KEY_CHECKS = 1;\n";
const seedSql = seedHeader + sqlStatements.join("\n") + seedFooter;

fs.writeFileSync(path.join(import.meta.dirname, "seed.sql"), seedSql, "utf8");

const schemaSql = fs.readFileSync(path.join(import.meta.dirname, "schema.sql"), "utf8");
const fullSql = [
  "-- Anamika Garments Full Database Schema & Seed (MySQL / InnoDB)",
  "CREATE DATABASE IF NOT EXISTS `anamika_garments` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
  "USE `anamika_garments`;",
  "",
  schemaSql,
  "",
  seedSql,
].join("\n");

fs.writeFileSync(path.join(import.meta.dirname, "anamika_garments.sql"), fullSql, "utf8");

const tidbSql = [
  "-- Anamika Garments Full Database Schema & Seed for TiDB Cloud (Database: anamika)",
  "CREATE DATABASE IF NOT EXISTS `anamika` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
  "USE `anamika`;",
  "",
  schemaSql,
  "",
  seedSql,
].join("\n");

fs.writeFileSync(path.join(import.meta.dirname, "tidb_anamika_seed.sql"), tidbSql, "utf8");

console.log(`Generated database/seed.sql (${sqlStatements.length} INSERT statements), database/anamika_garments.sql, and database/tidb_anamika_seed.sql`);
