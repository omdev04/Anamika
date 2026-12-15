import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  PrismaClient,
  PublishStatus,
  AttributeType,
  BrandingStatus,
  StockMovementType,
} from "@prisma/client";
import { DEFAULT_THEME_TOKENS } from "../src/modules/branding/tokens";
import { DEFAULT_NAMEPLATE_CONFIG } from "../src/modules/catalogue/nameplate-core";

const ROLES = [
  { code: "OWNER", name: "Owner", description: "Full system access including billing, RBAC, and branding", isSystem: true },
  { code: "STORE_MANAGER", name: "Store Manager", description: "Manage orders, catalogue, inventory, and enquiries", isSystem: true },
  { code: "ORDER_OPERATOR", name: "Order Operator", description: "Process orders, invoices, and NimbusPost shipments", isSystem: true },
  { code: "CATALOGUE_MANAGER", name: "Catalogue Manager", description: "Manage products, variants, attributes, and pricing", isSystem: true },
  { code: "BRANDING_MANAGER", name: "Branding Manager", description: "Manage storefront theme, branding, banners, and CMS pages", isSystem: true },
  { code: "READ_ONLY_ANALYST", name: "Read-Only Analyst", description: "View reports, orders, and analytics without mutations", isSystem: true },
] as const;

const PERMISSIONS = [
  { code: "catalogue:read", module: "catalogue", description: "View products, categories, and attributes" },
  { code: "catalogue:write", module: "catalogue", description: "Create and edit products, variants, and attributes" },
  { code: "inventory:read", module: "inventory", description: "View stock levels and movements" },
  { code: "inventory:write", module: "inventory", description: "Adjust stock and manage reservations" },
  { code: "orders:read", module: "orders", description: "View customer orders and invoices" },
  { code: "orders:write", module: "orders", description: "Update order statuses and process cancellations" },
  { code: "shipping:write", module: "shipping", description: "Book and cancel shipments via NimbusPost" },
  { code: "payments:read", module: "payments", description: "View payment transactions and webhook logs" },
  { code: "payments:refund", module: "payments", description: "Initiate refunds and reconcile COD" },
  { code: "enquiries:read", module: "enquiries", description: "View bulk enquiries" },
  { code: "enquiries:write", module: "enquiries", description: "Update bulk enquiry status and add notes" },
  { code: "cms:write", module: "cms", description: "Manage banners, FAQs, pages, and testimonials" },
  { code: "branding:read", module: "branding", description: "View store branding and theme settings" },
  { code: "branding:write", module: "branding", description: "Edit draft branding and publish storefront theme" },
  { code: "settings:read", module: "settings", description: "View store settings and masked credentials" },
  { code: "settings:write", module: "settings", description: "Modify store settings and integration credentials" },
  { code: "rbac:manage", module: "rbac", description: "Manage admin users, roles, and permissions" },
  { code: "reports:read", module: "reports", description: "View GST, sales, and inventory reports" },
] as const;

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  OWNER: PERMISSIONS.map((p) => p.code),
  STORE_MANAGER: [
    "catalogue:read", "catalogue:write", "inventory:read", "inventory:write",
    "orders:read", "orders:write", "shipping:write", "payments:read",
    "enquiries:read", "enquiries:write", "cms:write", "branding:read", "reports:read",
  ],
  ORDER_OPERATOR: ["orders:read", "orders:write", "shipping:write", "inventory:read"],
  CATALOGUE_MANAGER: ["catalogue:read", "catalogue:write", "inventory:read", "inventory:write"],
  BRANDING_MANAGER: ["branding:read", "branding:write", "cms:write"],
  READ_ONLY_ANALYST: ["catalogue:read", "inventory:read", "orders:read", "payments:read", "enquiries:read", "branding:read", "reports:read"],
};

const CATEGORIES = [
  { name: "Doctor Aprons", slug: "doctor-aprons", description: "Pure cotton, cotton-mix, designer, dental, student and industrial medical aprons", sortOrder: 1 },
  { name: "Nursing Uniforms", slug: "nursing-uniforms", description: "Stitched female and gents nursing uniforms in camel and clinical white", sortOrder: 2 },
  { name: "Scrubs & OT Dress", slug: "scrubs-ot-dress", description: "Breathable surgical scrub suits, OT dresses and surgical caps", sortOrder: 3 },
  { name: "Sweaters", slug: "sweaters", description: "Hospital uniform woollen-blend sweaters for clinical staff", sortOrder: 4 },
  { name: "Name Plates", slug: "name-plates", description: "Custom engraved medical name plates with pin, magnetic, or glass shield", sortOrder: 5 },
  { name: "Accessories", slug: "accessories", description: "ID card holders, ID card laces, socks and clinical utility accessories", sortOrder: 6 },
  { name: "Uniform Fabric", slug: "uniform-fabric", description: "Female and gents unstitched uniform dress material cloth", sortOrder: 7 },
] as const;

const PROFESSIONS = [
  { name: "Doctors", slug: "doctors", description: "Physicians, surgeons, and resident doctors", sortOrder: 1 },
  { name: "Nursing Staff", slug: "nursing-staff", description: "Registered nurses, matrons, and ward staff", sortOrder: 2 },
  { name: "Paramedical/OT", slug: "paramedical-ot", description: "Operation theatre technicians and paramedics", sortOrder: 3 },
  { name: "Dental", slug: "dental", description: "Dentists and dental clinic staff", sortOrder: 4 },
  { name: "Students", slug: "students", description: "MBBS, nursing, and paramedical students", sortOrder: 5 },
  { name: "Industrial", slug: "industrial", description: "Laboratory and industrial safety personnel", sortOrder: 6 },
] as const;

const ATTRIBUTES: Array<{
  name: string;
  slug: string;
  type: AttributeType;
  sortOrder: number;
  values: Array<{ value: string; slug: string; hexCode?: string; sortOrder: number }>;
}> = [
  {
    name: "Size",
    slug: "size",
    type: AttributeType.SELECT,
    sortOrder: 1,
    values: [
      { value: "30", slug: "30", sortOrder: 1 },
      { value: "32", slug: "32", sortOrder: 2 },
      { value: "34", slug: "34", sortOrder: 3 },
      { value: "36", slug: "36", sortOrder: 4 },
      { value: "38", slug: "38", sortOrder: 5 },
      { value: "40", slug: "40", sortOrder: 6 },
      { value: "42", slug: "42", sortOrder: 7 },
      { value: "44", slug: "44", sortOrder: 8 },
      { value: "46", slug: "46", sortOrder: 9 },
      { value: "48", slug: "48", sortOrder: 10 },
      { value: "S", slug: "s", sortOrder: 11 },
      { value: "M", slug: "m", sortOrder: 12 },
      { value: "L", slug: "l", sortOrder: 13 },
      { value: "XL", slug: "xl", sortOrder: 14 },
      { value: "XXL", slug: "xxl", sortOrder: 15 },
      { value: "S/M", slug: "s-m", sortOrder: 16 },
      { value: "L/XL", slug: "l-xl", sortOrder: 17 },
      { value: "2XL", slug: "2xl", sortOrder: 18 },
      { value: "2XL/3XL", slug: "2xl-3xl", sortOrder: 19 },
      { value: "3XL-5XL", slug: "3xl-5xl", sortOrder: 20 },
      { value: "4XL/5XL", slug: "4xl-5xl", sortOrder: 21 },
      { value: "L-2XL", slug: "l-2xl", sortOrder: 22 },
      { value: "M-L", slug: "m-l", sortOrder: 23 },
      { value: "XL-XXL", slug: "xl-xxl", sortOrder: 24 },
      { value: "XXXL-4XL", slug: "xxxl-4xl", sortOrder: 25 },
      { value: "Universal", slug: "universal", sortOrder: 26 },
      { value: "Free Size", slug: "free-size", sortOrder: 27 },
      { value: "Standard", slug: "standard", sortOrder: 28 },
      { value: "3.5m", slug: "3-5m", sortOrder: 29 },
      { value: "4m", slug: "4m", sortOrder: 30 },
      { value: "5m", slug: "5m", sortOrder: 31 },
      { value: "3.5m Cut", slug: "3-5m-cut", sortOrder: 32 },
    ],
  },
  {
    name: "Colour",
    slug: "colour",
    type: AttributeType.COLOR_SWATCH,
    sortOrder: 2,
    values: [
      { value: "White", slug: "white", hexCode: "#FFFFFF", sortOrder: 1 },
      { value: "Midnight Navy", slug: "midnight-navy", hexCode: "#0B1F3A", sortOrder: 2 },
      { value: "Clinical Teal", slug: "clinical-teal", hexCode: "#0F766E", sortOrder: 3 },
      { value: "Peacock Green", slug: "peacock-green", hexCode: "#005F69", sortOrder: 4 },
      { value: "Camel", slug: "camel", hexCode: "#C19A6B", sortOrder: 5 },
      { value: "Maroon", slug: "maroon", hexCode: "#800000", sortOrder: 6 },
      { value: "Wine", slug: "wine", hexCode: "#722F37", sortOrder: 7 },
      { value: "Red", slug: "red", hexCode: "#DC2626", sortOrder: 8 },
      { value: "Blue", slug: "blue", hexCode: "#2563EB", sortOrder: 9 },
      { value: "Sky Blue", slug: "sky-blue", hexCode: "#87CEEB", sortOrder: 10 },
      { value: "Royal Blue", slug: "royal-blue", hexCode: "#4169E1", sortOrder: 11 },
      { value: "Bottle Green", slug: "bottle-green", hexCode: "#006A4E", sortOrder: 12 },
      { value: "Olive Green", slug: "olive-green", hexCode: "#556B2F", sortOrder: 13 },
      { value: "Grey", slug: "grey", hexCode: "#6B7280", sortOrder: 14 },
      { value: "Black", slug: "black", hexCode: "#111827", sortOrder: 15 },
      { value: "Burgundy", slug: "burgundy", hexCode: "#800020", sortOrder: 16 },
      { value: "Yellow", slug: "yellow", hexCode: "#FACC15", sortOrder: 17 },
      { value: "Pink", slug: "pink", hexCode: "#EC4899", sortOrder: 18 },
      { value: "Baby Pink", slug: "baby-pink", hexCode: "#F9A8D4", sortOrder: 19 },
      { value: "Purple", slug: "purple", hexCode: "#7C3AED", sortOrder: 20 },
      { value: "Navy Blue", slug: "navy-blue", hexCode: "#1E3A8A", sortOrder: 21 },
      { value: "Green", slug: "green", hexCode: "#16A34A", sortOrder: 22 },
    ],
  },
  {
    name: "Material",
    slug: "material",
    type: AttributeType.SELECT,
    sortOrder: 3,
    values: [
      { value: "Pure Cotton", slug: "pure-cotton", sortOrder: 1 },
      { value: "Cotton Mix", slug: "cotton-mix", sortOrder: 2 },
      { value: "Poly-Cotton", slug: "poly-cotton", sortOrder: 3 },
      { value: "Woollen Blend", slug: "woollen-blend", sortOrder: 4 },
      { value: "Acrylic", slug: "acrylic", sortOrder: 5 },
      { value: "Metal/PVC", slug: "metal-pvc", sortOrder: 6 },
      { value: "Glass", slug: "glass", sortOrder: 7 },
    ],
  },
  {
    name: "Fitting",
    slug: "fitting",
    type: AttributeType.SELECT,
    sortOrder: 4,
    values: [
      { value: "Regular Fit", slug: "regular-fit", sortOrder: 1 },
      { value: "Slim Fit", slug: "slim-fit", sortOrder: 2 },
      { value: "Unisex", slug: "unisex", sortOrder: 3 },
      { value: "Ladies Fit", slug: "ladies-fit", sortOrder: 4 },
    ],
  },
];

export const NAMEPLATE_CATEGORY_MAPPINGS = DEFAULT_NAMEPLATE_CONFIG.categories;

interface VariantAttrRef {
  attributeSlug: string;
  valueSlug: string;
}

interface SeedProductDef {
  name: string;
  slug: string;
  categorySlug: string;
  professionSlugs: string[];
  materialSlug: string;
  fittingSlug: string;
  shortDescription: string;
  basePrice: string;
  status: PublishStatus;
  isCustomisable?: boolean;
  codAllowed?: boolean;
  isFeatured?: boolean;
  variants: Array<{
    sku: string;
    title: string;
    price: string;
    stock: number;
    attributeValues: VariantAttrRef[];
  }>;
}

const INITIAL_PRODUCTS: SeedProductDef[] = [
  // 1. Regular Female Designer Apron – Half Sleeves, Touch Button (30-44, 48; no 46)
  {
    name: "Regular Female Designer Apron – Half Sleeves, Touch Button",
    slug: "half-sleeve-designer-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Tailored female designer half-sleeve apron with convenient touch button closure.",
    basePrice: "520.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { size: "30", price: "520.00" },
      { size: "32", price: "520.00" },
      { size: "34", price: "540.00" },
      { size: "36", price: "540.00" },
      { size: "38", price: "550.00" },
      { size: "40", price: "550.00" },
      { size: "42", price: "560.00" },
      { size: "44", price: "560.00" },
      { size: "48", price: "600.00" },
    ].map(({ size, price }) => ({
      sku: `AG-ADS-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 2. Full Sleeves Female Designer Apron (32-44)
  {
    name: "Full Sleeves Female Designer Apron",
    slug: "full-sleeves-female-designer-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Full-sleeve tailored female designer apron for clinical consultations.",
    basePrice: "530.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "32", price: "530.00" },
      { size: "34", price: "550.00" },
      { size: "36", price: "550.00" },
      { size: "38", price: "560.00" },
      { size: "40", price: "560.00" },
      { size: "42", price: "600.00" },
      { size: "44", price: "600.00" },
    ].map(({ size, price }) => ({
      sku: `AG-ADS-FS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 3. Full Sleeves Regular Cloth Male Apron – Big Button (34-48; no 32)
  {
    name: "Full Sleeves Regular Cloth Male Apron – Big Button",
    slug: "full-sleeves-regular-male-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Full-sleeve regular cloth male doctor apron with durable big button closure.",
    basePrice: "550.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "34", price: "550.00" },
      { size: "36", price: "550.00" },
      { size: "38", price: "560.00" },
      { size: "40", price: "560.00" },
      { size: "42", price: "600.00" },
      { size: "44", price: "600.00" },
      { size: "46", price: "650.00" },
      { size: "48", price: "650.00" },
    ].map(({ size, price }) => ({
      sku: `AG-ARM-FS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 4. Full Sleeves Knee-Length Cotton Medico Industrial Apron
  {
    name: "Full Sleeves Knee-Length Cotton Medico Industrial Apron",
    slug: "industrial-safety-coat",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "industrial"],
    materialSlug: "pure-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Knee-length full-sleeve cotton apron for doctors, nursing, paramedical and industrial use.",
    basePrice: "600.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { sku: "AG-IND-KNE-ML", title: "White / M-L", price: "600.00", sizeSlug: "m-l" },
      { sku: "AG-IND-KNE-XLXXL", title: "White / XL-XXL", price: "650.00", sizeSlug: "xl-xxl" },
      { sku: "AG-IND-KNE-3X4X", title: "White / XXXL-4XL", price: "700.00", sizeSlug: "xxxl-4xl" },
    ].map(({ sku, title, price, sizeSlug }) => ({
      sku,
      title,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: sizeSlug },
      ],
    })),
  },
  // 5. Female Pure Cotton Apron – Half Sleeves (32-44)
  {
    name: "Female Pure Cotton Apron – Half Sleeves",
    slug: "half-sleeve-pure-cotton-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "100% breathable pure cotton half-sleeve female doctor apron with 3 utility pockets.",
    basePrice: "600.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { size: "32", price: "600.00" },
      { size: "34", price: "650.00" },
      { size: "36", price: "650.00" },
      { size: "38", price: "680.00" },
      { size: "40", price: "680.00" },
      { size: "42", price: "700.00" },
      { size: "44", price: "700.00" },
    ].map(({ size, price }) => ({
      sku: `AG-APC-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 6. Gents Pure Cotton Apron – Half Sleeves, Big Button (32-44)
  {
    name: "Gents Pure Cotton Apron – Half Sleeves, Big Button",
    slug: "gents-pure-cotton-apron-half-sleeves",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "100% pure cotton half-sleeve gents doctor apron with big button front.",
    basePrice: "600.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "32", price: "600.00" },
      { size: "34", price: "650.00" },
      { size: "36", price: "650.00" },
      { size: "38", price: "680.00" },
      { size: "40", price: "680.00" },
      { size: "42", price: "700.00" },
      { size: "44", price: "700.00" },
    ].map(({ size, price }) => ({
      sku: `AG-GPC-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 35,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 7. Female Cotton Mix Apron – Half Sleeves (30-48)
  {
    name: "Female Cotton Mix Apron – Half Sleeves",
    slug: "half-sleeve-cotton-mix-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "students", "paramedical-ot"],
    materialSlug: "cotton-mix",
    fittingSlug: "ladies-fit",
    shortDescription: "Wrinkle-resistant cotton-mix half-sleeve female apron built for long clinical shifts.",
    basePrice: "320.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { size: "30", price: "320.00" },
      { size: "32", price: "320.00" },
      { size: "34", price: "340.00" },
      { size: "36", price: "340.00" },
      { size: "38", price: "360.00" },
      { size: "40", price: "360.00" },
      { size: "42", price: "380.00" },
      { size: "44", price: "380.00" },
      { size: "46", price: "400.00" },
      { size: "48", price: "400.00" },
    ].map(({ size, price }) => ({
      sku: `AG-ACM-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 50,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 8. Gents Cotton Mix Apron – Half Sleeves, Big Button (30-48)
  {
    name: "Gents Cotton Mix Apron – Half Sleeves, Big Button",
    slug: "gents-cotton-mix-apron-half-sleeves",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "students", "paramedical-ot"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Durable cotton-mix half-sleeve gents apron with big button closure.",
    basePrice: "320.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "30", price: "320.00" },
      { size: "32", price: "320.00" },
      { size: "34", price: "340.00" },
      { size: "36", price: "340.00" },
      { size: "38", price: "360.00" },
      { size: "40", price: "360.00" },
      { size: "42", price: "380.00" },
      { size: "44", price: "380.00" },
      { size: "46", price: "400.00" },
      { size: "48", price: "400.00" },
    ].map(({ size, price }) => ({
      sku: `AG-GCM-HS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 45,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 9. Dental Apron – Ladies & Gents (Long Sleeves, Button)
  {
    name: "Dental Apron – Ladies & Gents (Long Sleeves, Button)",
    slug: "dental-apron-long-sleeves",
    categorySlug: "doctor-aprons",
    professionSlugs: ["dental", "doctors"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription: "Long sleeves with button closure — uniform design for both ladies and gents dental professionals.",
    basePrice: "610.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "36", price: "610.00" },
      { size: "38", price: "610.00" },
      { size: "40", price: "630.00" },
      { size: "42", price: "650.00" },
      { size: "44", price: "650.00" },
    ].map(({ size, price }) => ({
      sku: `AG-DEN-LS-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 10. Student Apron – Half Sleeves, Button
  {
    name: "Student Apron – Half Sleeves, Button",
    slug: "medical-student-lab-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["students"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Half-sleeve student lab apron with button closure for MBBS, nursing and allied health practicals.",
    basePrice: "280.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { size: "30", price: "280.00" },
      { size: "32", price: "280.00" },
      { size: "34", price: "300.00" },
      { size: "36", price: "300.00" },
      { size: "38", price: "320.00" },
      { size: "40", price: "320.00" },
    ].map(({ size, price }) => ({
      sku: `AG-STU-LAB-${size}`,
      title: `White / Size ${size}`,
      price,
      stock: 60,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 11. Female Nursing Uniform (Top + Salwar)
  {
    name: "Female Nursing Uniform (Top + Salwar)",
    slug: "stitched-nursing-uniform",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Stitched female nursing uniform Top + Salwar set in Camel and Clinical White.",
    basePrice: "1050.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      ...["Camel", "White"].flatMap((colour) =>
        [
          { label: "S/M", slug: "s-m", price: "1050.00" },
          { label: "L-2XL", slug: "l-2xl", price: "1100.00" },
          { label: "3XL-5XL", slug: "3xl-5xl", price: "1150.00" },
        ].map(({ label, slug, price }) => ({
          sku: `AG-FNUR-${colour === "Camel" ? "CML" : "WHT"}-${slug.toUpperCase()}`,
          title: `${colour} / ${label}`,
          price,
          stock: 30,
          attributeValues: [
            { attributeSlug: "colour", valueSlug: colour.toLowerCase() },
            { attributeSlug: "size", valueSlug: slug },
          ],
        }))
      ),
    ],
  },
  // 12. Gents Nursing Uniform – Shirt (Collar)
  {
    name: "Gents Nursing Uniform – Shirt (Collar)",
    slug: "gents-nursing-uniform-shirt",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Camel gents nursing collar shirt. Pair with matching Gents Nursing Pant for ₹1,710 set.",
    basePrice: "950.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: ["34", "36", "38", "40", "42", "44"].map((size) => ({
      sku: `AG-GNUR-SHIRT-${size}`,
      title: `Camel / Size ${size}`,
      price: "950.00",
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "camel" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 13. Gents Nursing Uniform – Pant
  {
    name: "Gents Nursing Uniform – Pant",
    slug: "gents-nursing-uniform-pant",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Camel gents nursing trouser (42 inches pant length). Sold alone (₹860) or in Shirt + Pant set (₹1,710).",
    basePrice: "860.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: ["30", "32", "34", "36", "38", "40"].map((size) => ({
      sku: `AG-GNUR-PANT-${size}`,
      title: `Camel / Size ${size}`,
      price: "860.00",
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "camel" },
        { attributeSlug: "size", valueSlug: size },
      ],
    })),
  },
  // 14. Scrub Suit / OT Dress (Top + Pyjama)
  {
    name: "Scrub Suit / OT Dress (Top + Pyjama)",
    slug: "scrub-suit-ot-dress",
    categorySlug: "scrubs-ot-dress",
    professionSlugs: ["doctors", "paramedical-ot", "nursing-staff", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "unisex",
    shortDescription: "Stitched-to-order OT scrub top and pyjama set in 5 clinical colours for Ladies and Gents.",
    basePrice: "950.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    isFeatured: true,
    variants: [
      { colour: "Peacock Green", colourSlug: "peacock-green", code: "PKG" },
      { colour: "Grey", colourSlug: "grey", code: "GRY" },
      { colour: "Blue", colourSlug: "blue", code: "BLU" },
      { colour: "Midnight Navy", colourSlug: "midnight-navy", code: "NVY" },
      { colour: "Wine", colourSlug: "wine", code: "WIN" },
    ].flatMap(({ colour, colourSlug, code }) =>
      [
        { label: "S/M", slug: "s-m", price: "950.00", stock: 35 },
        { label: "L/XL", slug: "l-xl", price: "1000.00", stock: 35 },
        { label: "2XL/3XL", slug: "2xl-3xl", price: "1050.00", stock: 25 },
        { label: "4XL/5XL", slug: "4xl-5xl", price: "1150.00", stock: 20 },
      ].map(({ label, slug, price, stock }) => ({
        sku: `AG-SCR-${code}-${slug.toUpperCase()}`,
        title: `${colour} / ${label}`,
        price,
        stock,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: colourSlug },
          { attributeSlug: "size", valueSlug: slug },
        ],
      }))
    ),
  },
  // 15. Sweater (Navy Blue only)
  {
    name: "Hospital Uniform Sweater",
    slug: "hospital-uniform-sweater",
    categorySlug: "sweaters",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot"],
    materialSlug: "woollen-blend",
    fittingSlug: "unisex",
    shortDescription: "Navy Blue woollen-blend hospital uniform sweater for Ladies and Gents.",
    basePrice: "1050.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { label: "S/M", slug: "s-m", price: "1050.00" },
      { label: "L/XL", slug: "l-xl", price: "1050.00" },
      { label: "2XL", slug: "2xl", price: "1100.00" },
    ].map(({ label, slug, price }) => ({
      sku: `AG-SWT-NVY-${slug.toUpperCase()}`,
      title: `Midnight Navy / ${label}`,
      price,
      stock: 25,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "midnight-navy" },
        { attributeSlug: "size", valueSlug: slug },
      ],
    })),
  },
  // 16. ID Card Holder (₹25)
  {
    name: "ID Card Holder",
    slug: "id-card-holder",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students", "industrial"],
    materialSlug: "metal-pvc",
    fittingSlug: "unisex",
    shortDescription: "Protective hospital ID badge holder in White, Black, and Red.",
    basePrice: "25.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "White", colourSlug: "white", code: "WHT" },
      { colour: "Black", colourSlug: "black", code: "BLK" },
      { colour: "Red", colourSlug: "red", code: "RED" },
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-IDH-${code}`,
      title: `${colour} / Universal`,
      price: "25.00",
      stock: 250,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "universal" },
      ],
    })),
  },
  // 17. ID Card Lace (₹150, customisable)
  {
    name: "ID Card Lace",
    slug: "id-card-lanyard-with-holder",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students", "industrial"],
    materialSlug: "metal-pvc",
    fittingSlug: "unisex",
    shortDescription: "Hospital ID card lace available in all colours with optional custom name or logo printing.",
    basePrice: "150.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    variants: [
      { colour: "Midnight Navy", colourSlug: "midnight-navy", code: "NVY" },
      { colour: "Clinical Teal", colourSlug: "clinical-teal", code: "TEL" },
      { colour: "Maroon", colourSlug: "maroon", code: "MRN" },
      { colour: "Red", colourSlug: "red", code: "RED" },
      { colour: "Black", colourSlug: "black", code: "BLK" },
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-ACC-LAN-${code}`,
      title: `${colour} / Standard`,
      price: "150.00",
      stock: 200,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "standard" },
      ],
    })),
  },
  // 18. Custom Engraved Name Plate (Safety Pin or Magnetic +₹50)
  {
    name: "Custom Engraved Name Plate",
    slug: "custom-engraved-name-plate",
    categorySlug: "name-plates",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "dental", "students"],
    materialSlug: "acrylic",
    fittingSlug: "unisex",
    shortDescription: "Profession-coded engraved name plate in Acrylic (₹150), Acrylic Coated (₹250) or Brass Coated (₹350) with Safety Pin or Magnetic (+₹50).",
    basePrice: "150.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    codAllowed: false,
    isFeatured: true,
    variants: [
      {
        sku: "AG-NP-STD-PIN",
        title: "Acrylic / Safety Pin",
        price: "150.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "acrylic" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
      {
        sku: "AG-NP-STD-MAG",
        title: "Acrylic / Magnetic",
        price: "200.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "acrylic" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
      {
        sku: "AG-NP-GLS-MAG",
        title: "Glass Finish / Magnetic",
        price: "250.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "glass" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
    ],
  },
  // 19. Socks (₹75 per pair, White & Camel)
  {
    name: "Medical Uniform Socks",
    slug: "medical-uniform-socks",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription: "Breathable free-size uniform socks for daily hospital shifts (₹75 per pair).",
    basePrice: "75.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "White", colourSlug: "white", code: "WHT" },
      { colour: "Camel", colourSlug: "camel", code: "CML" },
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-SCK-${code}-FS`,
      title: `${colour} / Free Size`,
      price: "75.00",
      stock: 150,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "free-size" },
      ],
    })),
  },
  // 20. Female Dress Material (Uniform Cloth - 5m @ ₹150/m = ₹750)
  {
    name: "Female Dress Material (Uniform Cloth)",
    slug: "female-dress-material",
    categorySlug: "uniform-fabric",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Standard 5-metre unstitched female uniform dress material (₹150/metre · ₹750 per 5m piece).",
    basePrice: "750.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "Camel", colourSlug: "camel", code: "CML" },
      { colour: "White", colourSlug: "white", code: "WHT" },
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-FAB-FEM-${code}-5M`,
      title: `${colour} / 5m`,
      price: "750.00",
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "5m" },
      ],
    })),
  },
  // 21. Gents Dress Material (Uniform Cloth - ₹250/m: 3.5m=875, 4m=1000, 5m=1250)
  {
    name: "Gents Dress Material (Uniform Cloth)",
    slug: "gents-dress-material",
    categorySlug: "uniform-fabric",
    professionSlugs: ["nursing-staff", "doctors"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Camel gents uniform cloth at ₹250 per metre. Choose 3.5m (₹875), 4m (₹1,000), or 5m (₹1,250).",
    basePrice: "875.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { sku: "AG-FAB-GNT-CML-35M", title: "Camel / 3.5m", price: "875.00", sizeSlug: "3-5m" },
      { sku: "AG-FAB-GNT-CML-4M", title: "Camel / 4m", price: "1000.00", sizeSlug: "4m" },
      { sku: "AG-FAB-GNT-CML-5M", title: "Camel / 5m", price: "1250.00", sizeSlug: "5m" },
    ].map(({ sku, title, price, sizeSlug }) => ({
      sku,
      title,
      price,
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "camel" },
        { attributeSlug: "size", valueSlug: sizeSlug },
      ],
    })),
  },
  // 22. Surgical Cap (₹75, "Buy together" on Scrub Suit page)
  {
    name: "Surgical Cap",
    slug: "surgical-cap",
    categorySlug: "scrubs-ot-dress",
    professionSlugs: ["doctors", "paramedical-ot", "nursing-staff"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription:
      "Lightweight breathable OT surgical cap (5.5 inch width × 11 inch length) with adjustable back tie-string (no elastic). Ideal companion with Scrub Suit / OT Dress.",
    basePrice: "75.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      { colour: "Yellow", colourSlug: "yellow", code: "YLW" },
      { colour: "Pink", colourSlug: "pink", code: "PNK" },
      { colour: "Baby Pink", colourSlug: "baby-pink", code: "BPK" },
      { colour: "Purple", colourSlug: "purple", code: "PRP" },
      { colour: "Blue", colourSlug: "blue", code: "BLU" },
      { colour: "Navy Blue", colourSlug: "navy-blue", code: "NVY" },
      { colour: "Green", colourSlug: "green", code: "GRN" },
    ].map(({ colour, colourSlug, code }) => ({
      sku: `AG-OT-CAP-${code}`,
      title: `${colour} / 5.5"×11" Tie-Back`,
      price: "75.00",
      stock: 100,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: colourSlug },
        { attributeSlug: "size", valueSlug: "standard" },
      ],
    })),
  },
];

function createSeedPasswordHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export async function seedDatabase(client: PrismaClient): Promise<void> {
  // 1. Seed Permissions
  const permissionMap = new Map<string, string>();
  for (const perm of PERMISSIONS) {
    const record = await client.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: { code: perm.code, module: perm.module, description: perm.description },
    });
    permissionMap.set(perm.code, record.id);
  }

  // 2. Seed 6 RBAC Roles & RolePermissions
  const roleMap = new Map<string, string>();
  for (const role of ROLES) {
    const record = await client.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description, isSystem: role.isSystem },
      create: { code: role.code, name: role.name, description: role.description, isSystem: role.isSystem },
    });
    roleMap.set(role.code, record.id);

    const permCodes = ROLE_PERMISSION_MAP[role.code] ?? [];
    for (const permCode of permCodes) {
      const permId = permissionMap.get(permCode);
      if (!permId) continue;
      await client.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: record.id, permissionId: permId } },
        update: {},
        create: { roleId: record.id, permissionId: permId },
      });
    }
  }

  // 3. Seed Default Owner User
  const ownerEmail = "owner@anamikagarments.in";
  const ownerUser = await client.user.upsert({
    where: { email: ownerEmail },
    update: { name: "Anamika Owner" },
    create: {
      email: ownerEmail,
      name: "Anamika Owner",
      passwordHash: createSeedPasswordHash(process.env.SEED_OWNER_PASSWORD || "ChangeMeImmediately!2026"),
    },
  });

  const ownerRoleId = roleMap.get("OWNER");
  if (ownerRoleId) {
    await client.userRole.upsert({
      where: { userId_roleId: { userId: ownerUser.id, roleId: ownerRoleId } },
      update: {},
      create: { userId: ownerUser.id, roleId: ownerRoleId },
    });
  }

  // 4. Seed 6 Categories
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await client.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: { name: cat.name, slug: cat.slug, description: cat.description, sortOrder: cat.sortOrder },
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 5. Seed 6 Professions
  const professionMap = new Map<string, string>();
  for (const prof of PROFESSIONS) {
    const record = await client.profession.upsert({
      where: { slug: prof.slug },
      update: { name: prof.name, description: prof.description, sortOrder: prof.sortOrder },
      create: { name: prof.name, slug: prof.slug, description: prof.description, sortOrder: prof.sortOrder },
    });
    professionMap.set(prof.slug, record.id);
  }

  // 6. Seed Reusable Attributes & Values
  const attributeMap = new Map<string, string>();
  const attributeValueMap = new Map<string, string>();
  for (const attr of ATTRIBUTES) {
    const attrRecord = await client.attribute.upsert({
      where: { slug: attr.slug },
      update: { name: attr.name, type: attr.type, sortOrder: attr.sortOrder },
      create: { name: attr.name, slug: attr.slug, type: attr.type, sortOrder: attr.sortOrder },
    });
    attributeMap.set(attr.slug, attrRecord.id);

    for (const val of attr.values) {
      const valRecord = await client.attributeValue.upsert({
        where: { attributeId_slug: { attributeId: attrRecord.id, slug: val.slug } },
        update: { value: val.value, hexCode: val.hexCode ?? null, sortOrder: val.sortOrder },
        create: {
          attributeId: attrRecord.id,
          value: val.value,
          slug: val.slug,
          hexCode: val.hexCode ?? null,
          sortOrder: val.sortOrder,
        },
      });
      attributeValueMap.set(`${attr.slug}:${val.slug}`, valRecord.id);
    }
  }

  // 7. Seed 15 Initial Products (9 PUBLISHED + 6 DRAFT)
  for (const prod of INITIAL_PRODUCTS) {
    const product = await client.product.upsert({
      where: { slug: prod.slug },
      update: {
        name: prod.name,
        shortDescription: prod.shortDescription,
        basePrice: prod.basePrice,
        status: prod.status,
        isCustomisable: prod.isCustomisable ?? false,
        codAllowed: prod.codAllowed ?? true,
        isFeatured: prod.isFeatured ?? false,
      },
      create: {
        name: prod.name,
        slug: prod.slug,
        shortDescription: prod.shortDescription,
        basePrice: prod.basePrice,
        status: prod.status,
        isCustomisable: prod.isCustomisable ?? false,
        codAllowed: prod.codAllowed ?? true,
        isFeatured: prod.isFeatured ?? false,
      },
    });

    const catId = categoryMap.get(prod.categorySlug);
    if (catId) {
      await client.productCategory.upsert({
        where: { productId_categoryId: { productId: product.id, categoryId: catId } },
        update: { isPrimary: true },
        create: { productId: product.id, categoryId: catId, isPrimary: true },
      });
    }

    for (const profSlug of prod.professionSlugs) {
      const profId = professionMap.get(profSlug);
      if (!profId) continue;
      await client.productProfession.upsert({
        where: { productId_professionId: { productId: product.id, professionId: profId } },
        update: {},
        create: { productId: product.id, professionId: profId },
      });
    }

    // Link product-level attributes & values (material, fitting, plus variant attributes)
    const productAttrSlugs = new Set<string>(["material", "fitting"]);
    const productAttrValKeys = new Set<string>([
      `material:${prod.materialSlug}`,
      `fitting:${prod.fittingSlug}`,
    ]);

    for (const v of prod.variants) {
      for (const ref of v.attributeValues) {
        productAttrSlugs.add(ref.attributeSlug);
        productAttrValKeys.add(`${ref.attributeSlug}:${ref.valueSlug}`);
      }
    }

    let attrSort = 1;
    for (const attrSlug of productAttrSlugs) {
      const attributeId = attributeMap.get(attrSlug);
      if (!attributeId) continue;
      await client.productAttribute.upsert({
        where: { productId_attributeId: { productId: product.id, attributeId } },
        update: { sortOrder: attrSort },
        create: { productId: product.id, attributeId, sortOrder: attrSort },
      });
      attrSort += 1;
    }

    for (const valKey of productAttrValKeys) {
      const attributeValueId = attributeValueMap.get(valKey);
      if (!attributeValueId) continue;
      await client.productAttributeValue.upsert({
        where: { productId_attributeValueId: { productId: product.id, attributeValueId } },
        update: {},
        create: { productId: product.id, attributeValueId },
      });
    }

    for (const v of prod.variants) {
      const variant = await client.productVariant.upsert({
        where: { sku: v.sku },
        update: { title: v.title, price: v.price, productId: product.id },
        create: {
          productId: product.id,
          sku: v.sku,
          title: v.title,
          price: v.price,
        },
      });

      for (const ref of v.attributeValues) {
        const attributeValueId = attributeValueMap.get(`${ref.attributeSlug}:${ref.valueSlug}`);
        if (!attributeValueId) continue;
        await client.variantAttributeValue.upsert({
          where: { variantId_attributeValueId: { variantId: variant.id, attributeValueId } },
          update: {},
          create: { variantId: variant.id, attributeValueId },
        });
      }

      const existingInventory = await client.inventory.findUnique({
        where: { variantId: variant.id },
      });

      if (!existingInventory) {
        await client.inventory.create({
          data: {
            variantId: variant.id,
            quantityOnHand: v.stock,
            reservedQuantity: 0,
          },
        });

        await client.stockMovement.create({
          data: {
            variantId: variant.id,
            type: StockMovementType.INITIAL,
            quantityDelta: v.stock,
            referenceType: "SEED",
            notes: "Initial seed stock",
            createdById: ownerUser.id,
          },
        });
      }
    }
  }

  // 8. Seed StoreSettings (including 11 Name Plate category-colour mappings)
  const storeSettings = [
    {
      key: "nameplate_config",
      description: "11 Name Plate category-colour mappings and surcharges",
      valueJson: JSON.stringify(DEFAULT_NAMEPLATE_CONFIG),
    },
    {
      key: "gst_config",
      description: "GST invoicing settings",
      valueJson: JSON.stringify({ enabled: false, defaultRate: 5, hsnApron: "6211" }),
    },
    {
      key: "shipping_config",
      description: "Free shipping threshold and flat rate",
      valueJson: JSON.stringify({ freeShippingThreshold: 0, flatRate: 79 }),
    },
  ];

  for (const setting of storeSettings) {
    await client.storeSetting.upsert({
      where: { key: setting.key },
      update: { valueJson: setting.valueJson, description: setting.description },
      create: setting,
    });
  }

  // 9. Seed Default Published StoreBranding & StoreThemeSettings
  const existingBranding = await client.storeBranding.findFirst({
    where: { status: BrandingStatus.PUBLISHED },
  });
  if (!existingBranding) {
    await client.storeBranding.create({
      data: {
        status: BrandingStatus.PUBLISHED,
        storeName: "Anamika Garments",
        tagline: "Style | Comfort | Confidence",
        logoUrl: "/images/logo-light.png",
        faviconUrl: "/favicon.png",
        supportEmail: "anamika.cloth@gmail.com",
        publishedAt: new Date(),
      },
    });
  }

  const existingTheme = await client.storeThemeSettings.findFirst({
    where: { status: BrandingStatus.PUBLISHED },
  });
  if (!existingTheme) {
    await client.storeThemeSettings.create({
      data: {
        status: BrandingStatus.PUBLISHED,
        tokensJson: JSON.stringify(DEFAULT_THEME_TOKENS),
        headingFont: "Poppins",
        bodyFont: "Lato",
        monoFont: "Spline Sans Mono",
        publishedAt: new Date(),
      },
    });
  }

  // 10. Seed Testimonials, FAQs & Initial Product Reviews (for Storefront & Admin CMS/Reviews)
  if ("testimonial" in client && client.testimonial) {
    const existingTestimonial = await client.testimonial.findFirst();
    if (!existingTestimonial) {
      const seedTestimonials = [
        {
          authorName: "Dr. Sneha Kulkarni",
          authorRole: "Consultant Physician",
          institution: "Pune",
          quote:
            "The pure cotton half-sleeve aprons hold their crisp structure even after repeated hospital washes. Pockets are deep enough for stethoscopes and notes.",
          rating: 5,
          sortOrder: 1,
          status: PublishStatus.PUBLISHED,
        },
        {
          authorName: "Matron Kavita Deshmukh",
          authorRole: "Nursing Superintendent",
          institution: "Nashik",
          quote:
            "We ordered 65 stitched nursing uniforms and role-coded name plates for our ward team. Consistent sizing across S to 4XL and timely GST billing.",
          rating: 5,
          sortOrder: 2,
          status: PublishStatus.PUBLISHED,
        },
        {
          authorName: "Dr. Rohan Mehta",
          authorRole: "Dental & Implant Clinic",
          institution: "Mumbai",
          quote:
            "The OT scrub suits are breathable for 10-hour clinic days, and the brass-coated magnetic name plates look sharp without damaging coats.",
          rating: 5,
          sortOrder: 3,
          status: PublishStatus.PUBLISHED,
        },
      ];
      for (const item of seedTestimonials) {
        await client.testimonial.create({ data: item });
      }
    }
  }

  if ("faq" in client && client.faq) {
    const existingFaq = await client.faq.findFirst();
    if (!existingFaq) {
      const seedFaqs = [
        {
          question: "How do I choose the right size before ordering?",
          answer:
            "Every garment product page includes a Size Chart modal and you can also view full chest, shoulder, and length measurements on our Size Chart page. Because we have a strict no-replacement / no-return policy, please measure before placing your order.",
          category: "Sizing & Policy",
          sortOrder: 1,
          status: PublishStatus.PUBLISHED,
        },
        {
          question: "Can I order a custom name plate with magnetic backing?",
          answer:
            "Yes. Our Name Plate Studio lets you choose from 11 healthcare role colours (Doctors, Matron, SN, Student, etc.), Brass Coated or Acrylic finishes, Safety Pin or Magnetic fitting, and an optional protective Glass Shield.",
          category: "Name Plates",
          sortOrder: 2,
          status: PublishStatus.PUBLISHED,
        },
        {
          question: "Do you accept Cash on Delivery (COD)?",
          answer:
            "COD is available on eligible standard apparel orders depending on pincode serviceability and order limits. Personalised Name Plates are made-to-order and require prepaid payment via Razorpay.",
          category: "Payments & COD",
          sortOrder: 3,
          status: PublishStatus.PUBLISHED,
        },
        {
          question: "How do hospitals and medical colleges place bulk orders?",
          answer:
            "Use our Bulk Orders page to submit your institution name, required garments, quantities, and custom logo/name embroidery needs. Our institutional desk responds with a GST-ready quotation.",
          category: "Bulk Orders",
          sortOrder: 4,
          status: PublishStatus.PUBLISHED,
        },
      ];
      for (const item of seedFaqs) {
        await client.faq.create({ data: item });
      }
    }
  }

  if ("review" in client && client.review) {
    const existingReview = await client.review.findFirst();
    if (!existingReview) {
      const reviewSeeds = [
        {
          slug: "half-sleeve-pure-cotton-apron",
          authorName: "Dr. Aditya Joshi",
          rating: 5,
          title: "Crisp cotton feel for long OPD hours",
          comment:
            "Ordered size 40 after checking the size chart. Breathable pure cotton fabric and clean stitching.",
          isVerified: true,
          status: PublishStatus.PUBLISHED,
        },
        {
          slug: "scrub-suit-ot-dress",
          authorName: "Dr. Meera Nair",
          rating: 5,
          title: "Great fit and colourfast material",
          comment:
            "The L/XL scrub set fits comfortably during 10-hour OT shifts and washes cleanly without fading.",
          isVerified: true,
          status: PublishStatus.PUBLISHED,
        },
        {
          slug: "stitched-nursing-uniform-camel",
          authorName: "Sister Priya Shinde",
          rating: 5,
          title: "Neat tailoring and durable pockets",
          comment:
            "The camel top and salwar set is well-stitched and matches hospital dress code standards.",
          isVerified: true,
          status: PublishStatus.PUBLISHED,
        },
        {
          slug: "name-plate",
          authorName: "Dr. Vikramaditya Rao",
          rating: 5,
          title: "Magnetic clasp holds firmly on coat",
          comment:
            "Brass-coated finish looks professional and the magnetic backing avoids pin holes on my apron.",
          isVerified: true,
          status: PublishStatus.PUBLISHED,
        },
        {
          slug: "half-sleeve-designer-apron-toch-button",
          authorName: "Ananya Verma",
          rating: 4,
          title: "Smart Toch button closure",
          comment:
            "Very convenient snap buttons and good pocket depth for internship rounds.",
          isVerified: false,
          status: PublishStatus.DRAFT,
        },
      ];

      for (const item of reviewSeeds) {
        const prod = await client.product.findUnique({ where: { slug: item.slug } });
        if (prod) {
          await client.review.create({
            data: {
              productId: prod.id,
              authorName: item.authorName,
              rating: item.rating,
              title: item.title,
              comment: item.comment,
              isVerified: item.isVerified,
              status: item.status,
            },
          });
        }
      }
    }
  }
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  const client = new PrismaClient();
  seedDatabase(client)
    .then(async () => {
      await client.$disconnect();
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await client.$disconnect();
      process.exit(1);
    });
}
