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
  { name: "Doctor Aprons", slug: "doctor-aprons", description: "Pure cotton and cotton-mix medical aprons for doctors and students", sortOrder: 1 },
  { name: "Nursing Uniforms", slug: "nursing-uniforms", description: "Stitched nursing uniforms in camel, white, and clinical colours", sortOrder: 2 },
  { name: "Scrubs & OT Dress", slug: "scrubs-ot-dress", description: "Breathable surgical scrub suits and operation theatre wear", sortOrder: 3 },
  { name: "Sweaters", slug: "sweaters", description: "Hospital uniform woollen-blend sweaters for clinical staff", sortOrder: 4 },
  { name: "Name Plates", slug: "name-plates", description: "Custom engraved medical name plates with pin, magnetic, or glass finish", sortOrder: 5 },
  { name: "Accessories", slug: "accessories", description: "ID card lanyards, holders, and clinical utility accessories", sortOrder: 6 },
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
      { value: "2XL/3XL", slug: "2xl-3xl", sortOrder: 18 },
      { value: "4XL/5XL", slug: "4xl-5xl", sortOrder: 19 },
      { value: "Standard", slug: "standard", sortOrder: 20 },
      { value: "3.5m Cut", slug: "3-5m-cut", sortOrder: 21 },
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
      { value: "Camel", slug: "camel", hexCode: "#C19A6B", sortOrder: 4 },
      { value: "Maroon", slug: "maroon", hexCode: "#800000", sortOrder: 5 },
      { value: "Sky Blue", slug: "sky-blue", hexCode: "#87CEEB", sortOrder: 6 },
      { value: "Royal Blue", slug: "royal-blue", hexCode: "#4169E1", sortOrder: 7 },
      { value: "Bottle Green", slug: "bottle-green", hexCode: "#006A4E", sortOrder: 8 },
      { value: "Olive Green", slug: "olive-green", hexCode: "#556B2F", sortOrder: 9 },
      { value: "Grey", slug: "grey", hexCode: "#6B7280", sortOrder: 10 },
      { value: "Black", slug: "black", hexCode: "#111827", sortOrder: 11 },
      { value: "Burgundy", slug: "burgundy", hexCode: "#800020", sortOrder: 12 },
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

export const NAMEPLATE_CATEGORY_MAPPINGS = [
  { key: "DOCTOR", label: "Doctor", backgroundHex: "#FFFFFF", textHex: "#0B1F3A" },
  { key: "SURGEON", label: "Surgeon", backgroundHex: "#0F766E", textHex: "#FFFFFF" },
  { key: "RESIDENT_DOCTOR", label: "Resident Doctor", backgroundHex: "#E6F4F1", textHex: "#0B1F3A" },
  { key: "NURSING_SUPERINTENDENT", label: "Nursing Superintendent", backgroundHex: "#0B1F3A", textHex: "#FFFFFF" },
  { key: "STAFF_NURSE", label: "Staff Nurse", backgroundHex: "#C19A6B", textHex: "#FFFFFF" },
  { key: "OT_TECHNICIAN", label: "OT Technician", backgroundHex: "#006A4E", textHex: "#FFFFFF" },
  { key: "LAB_TECHNICIAN", label: "Lab Technician", backgroundHex: "#4169E1", textHex: "#FFFFFF" },
  { key: "PHARMACIST", label: "Pharmacist", backgroundHex: "#800000", textHex: "#FFFFFF" },
  { key: "DENTAL_SURGEON", label: "Dental Surgeon", backgroundHex: "#87CEEB", textHex: "#0B1F3A" },
  { key: "MEDICAL_STUDENT", label: "Medical Student", backgroundHex: "#6B7280", textHex: "#FFFFFF" },
  { key: "ADMIN_STAFF", label: "Admin / Reception", backgroundHex: "#111827", textHex: "#FFFFFF" },
] as const;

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
  // 9 Confirmed Products (PUBLISHED)
  {
    name: "Half Sleeve Pure Cotton Doctor Apron",
    slug: "half-sleeve-pure-cotton-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "100% breathable pure cotton half-sleeve doctor apron with 3 utility pockets.",
    basePrice: "650.00",
    status: PublishStatus.PUBLISHED,
    isFeatured: true,
    variants: [32, 34, 36, 38, 40, 42, 44].map((size) => ({
      sku: `AG-APC-HS-${size}`,
      title: `White / Size ${size}`,
      price: "650.00",
      stock: 40,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: String(size) },
      ],
    })),
  },
  {
    name: "Half Sleeve Cotton-Mix Doctor Apron",
    slug: "half-sleeve-cotton-mix-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "students", "paramedical-ot"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Wrinkle-resistant cotton-mix half-sleeve apron built for long clinical shifts.",
    basePrice: "480.00",
    status: PublishStatus.PUBLISHED,
    isFeatured: true,
    variants: [30, 32, 34, 36, 38, 40, 42, 44, 46, 48].map((size) => ({
      sku: `AG-ACM-HS-${size}`,
      title: `White / Size ${size}`,
      price: "480.00",
      stock: 50,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: String(size) },
      ],
    })),
  },
  {
    name: "Half Sleeve Designer Doctor Apron",
    slug: "half-sleeve-designer-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "slim-fit",
    shortDescription: "Tailored Mandarin-collar designer apron with concealed placket.",
    basePrice: "750.00",
    status: PublishStatus.PUBLISHED,
    isFeatured: true,
    variants: [32, 34, 36, 38, 40, 42, 44].map((size) => ({
      sku: `AG-ADS-HS-${size}`,
      title: `White / Size ${size}`,
      price: "750.00",
      stock: 25,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: String(size) },
      ],
    })),
  },
  {
    name: "Stitched Nursing Uniform",
    slug: "stitched-nursing-uniform",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "ladies-fit",
    shortDescription: "Classic stitched nursing uniform set available in Camel and Clinical White.",
    basePrice: "850.00",
    status: PublishStatus.PUBLISHED,
    isFeatured: true,
    variants: [
      ...["S", "M", "L", "XL", "XXL"].map((sz) => ({
        sku: `AG-NUR-CML-${sz}`,
        title: `Camel / ${sz}`,
        price: "850.00",
        stock: 30,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "camel" },
          { attributeSlug: "size", valueSlug: sz.toLowerCase() },
        ],
      })),
      ...["S", "M", "L", "XL", "XXL"].map((sz) => ({
        sku: `AG-NUR-WHT-${sz}`,
        title: `White / ${sz}`,
        price: "850.00",
        stock: 30,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "white" },
          { attributeSlug: "size", valueSlug: sz.toLowerCase() },
        ],
      })),
    ],
  },
  {
    name: "Scrub Suit (OT Dress)",
    slug: "scrub-suit-ot-dress",
    categorySlug: "scrubs-ot-dress",
    professionSlugs: ["doctors", "paramedical-ot", "nursing-staff", "dental"],
    materialSlug: "poly-cotton",
    fittingSlug: "unisex",
    shortDescription: "Soft poly-cotton V-neck surgical scrub top and drawstring trouser set.",
    basePrice: "950.00",
    status: PublishStatus.PUBLISHED,
    isFeatured: true,
    variants: [
      {
        sku: "AG-SCR-NAVY-SM",
        title: "Midnight Navy / S/M",
        price: "950.00",
        stock: 35,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "midnight-navy" },
          { attributeSlug: "size", valueSlug: "s-m" },
        ],
      },
      {
        sku: "AG-SCR-NAVY-LXL",
        title: "Midnight Navy / L/XL",
        price: "950.00",
        stock: 35,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "midnight-navy" },
          { attributeSlug: "size", valueSlug: "l-xl" },
        ],
      },
      {
        sku: "AG-SCR-TEAL-SM",
        title: "Clinical Teal / S/M",
        price: "950.00",
        stock: 35,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "clinical-teal" },
          { attributeSlug: "size", valueSlug: "s-m" },
        ],
      },
      {
        sku: "AG-SCR-TEAL-LXL",
        title: "Clinical Teal / L/XL",
        price: "950.00",
        stock: 35,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "clinical-teal" },
          { attributeSlug: "size", valueSlug: "l-xl" },
        ],
      },
      {
        sku: "AG-SCR-TEAL-2X3X",
        title: "Clinical Teal / 2XL/3XL",
        price: "1050.00",
        stock: 20,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "clinical-teal" },
          { attributeSlug: "size", valueSlug: "2xl-3xl" },
        ],
      },
      {
        sku: "AG-SCR-TEAL-4X5X",
        title: "Clinical Teal / 4XL/5XL",
        price: "1150.00",
        stock: 15,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "clinical-teal" },
          { attributeSlug: "size", valueSlug: "4xl-5xl" },
        ],
      },
    ],
  },
  {
    name: "Hospital Uniform Sweater",
    slug: "hospital-uniform-sweater",
    categorySlug: "sweaters",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot"],
    materialSlug: "woollen-blend",
    fittingSlug: "unisex",
    shortDescription: "Warm woollen-blend V-neck hospital uniform sweater.",
    basePrice: "799.00",
    status: PublishStatus.PUBLISHED,
    variants: ["S", "M", "L", "XL", "XXL"].map((sz) => ({
      sku: `AG-SWT-NAVY-${sz}`,
      title: `Midnight Navy / ${sz}`,
      price: "799.00",
      stock: 25,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "midnight-navy" },
        { attributeSlug: "size", valueSlug: sz.toLowerCase() },
      ],
    })),
  },
  {
    name: "ID Card Lanyard with Holder",
    slug: "id-card-lanyard-with-holder",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "students", "industrial"],
    materialSlug: "metal-pvc",
    fittingSlug: "unisex",
    shortDescription: "Heavy-duty satin lanyard with clear vertical/horizontal ID badge holder.",
    basePrice: "60.00",
    status: PublishStatus.PUBLISHED,
    variants: [
      {
        sku: "AG-ACC-LAN-NAVY",
        title: "Midnight Navy / Standard",
        price: "60.00",
        stock: 200,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "midnight-navy" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
      {
        sku: "AG-ACC-LAN-TEAL",
        title: "Clinical Teal / Standard",
        price: "60.00",
        stock: 200,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "clinical-teal" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
    ],
  },
  {
    name: "Custom Engraved Name Plate",
    slug: "custom-engraved-name-plate",
    categorySlug: "name-plates",
    professionSlugs: ["doctors", "nursing-staff", "paramedical-ot", "dental", "students"],
    materialSlug: "acrylic",
    fittingSlug: "unisex",
    shortDescription: "Personalised medical name plate with profession-coded colour and pin, magnetic, or glass finish.",
    basePrice: "150.00",
    status: PublishStatus.PUBLISHED,
    isCustomisable: true,
    codAllowed: false,
    isFeatured: true,
    variants: [
      {
        sku: "AG-NP-STD-PIN",
        title: "Standard Acrylic / Pin",
        price: "150.00",
        stock: 500,
        attributeValues: [
          { attributeSlug: "material", valueSlug: "acrylic" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
      {
        sku: "AG-NP-STD-MAG",
        title: "Standard Acrylic / Magnetic",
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
  {
    name: "Full Sleeve Pure Cotton Doctor Apron",
    slug: "full-sleeve-pure-cotton-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "dental", "students"],
    materialSlug: "pure-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Full-length pure cotton lab and consultation coat with buttoned cuffs.",
    basePrice: "720.00",
    status: PublishStatus.PUBLISHED,
    variants: [34, 36, 38, 40, 42, 44].map((size) => ({
      sku: `AG-APC-FS-${size}`,
      title: `White / Size ${size}`,
      price: "720.00",
      stock: 30,
      attributeValues: [
        { attributeSlug: "colour", valueSlug: "white" },
        { attributeSlug: "size", valueSlug: String(size) },
      ],
    })),
  },

  // 6 "To Confirm" Products (DRAFT)
  {
    name: "Full Sleeve Cotton-Mix Doctor Apron",
    slug: "full-sleeve-cotton-mix-doctor-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["doctors", "students"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Cotton-mix full-sleeve doctor apron (pricing and sizes pending final confirmation).",
    basePrice: "550.00",
    status: PublishStatus.DRAFT,
    variants: [
      {
        sku: "AG-ACM-FS-38",
        title: "White / Size 38",
        price: "550.00",
        stock: 0,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "white" },
          { attributeSlug: "size", valueSlug: "38" },
        ],
      },
    ],
  },
  {
    name: "Unstitched Nursing Uniform Fabric",
    slug: "unstitched-nursing-uniform-fabric",
    categorySlug: "nursing-uniforms",
    professionSlugs: ["nursing-staff"],
    materialSlug: "poly-cotton",
    fittingSlug: "unisex",
    shortDescription: "Unstitched suiting length for custom-tailored nursing uniforms.",
    basePrice: "600.00",
    status: PublishStatus.DRAFT,
    variants: [
      {
        sku: "AG-NUR-UNST-STD",
        title: "Camel / 3.5m Cut",
        price: "600.00",
        stock: 0,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "camel" },
          { attributeSlug: "size", valueSlug: "3-5m-cut" },
        ],
      },
    ],
  },
  {
    name: "OT Cap & Mask Reusable Set",
    slug: "ot-cap-mask-reusable-set",
    categorySlug: "scrubs-ot-dress",
    professionSlugs: ["doctors", "paramedical-ot"],
    materialSlug: "pure-cotton",
    fittingSlug: "unisex",
    shortDescription: "Autoclavable cotton surgical cap and tie-back mask set.",
    basePrice: "180.00",
    status: PublishStatus.DRAFT,
    variants: [
      {
        sku: "AG-OT-CAP-STD",
        title: "Clinical Teal / Standard",
        price: "180.00",
        stock: 0,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "clinical-teal" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
    ],
  },
  {
    name: "Stethoscope Protective Pouch",
    slug: "stethoscope-protective-pouch",
    categorySlug: "accessories",
    professionSlugs: ["doctors", "nursing-staff", "students"],
    materialSlug: "metal-pvc",
    fittingSlug: "unisex",
    shortDescription: "Padded zip case for stethoscopes and pocket diagnostic tools.",
    basePrice: "299.00",
    status: PublishStatus.DRAFT,
    variants: [
      {
        sku: "AG-ACC-STETH-BLK",
        title: "Black / Standard",
        price: "299.00",
        stock: 0,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "black" },
          { attributeSlug: "size", valueSlug: "standard" },
        ],
      },
    ],
  },
  {
    name: "Medical Student Lab Apron",
    slug: "medical-student-lab-apron",
    categorySlug: "doctor-aprons",
    professionSlugs: ["students"],
    materialSlug: "cotton-mix",
    fittingSlug: "regular-fit",
    shortDescription: "Economy student lab apron for MBBS and allied health practicals.",
    basePrice: "399.00",
    status: PublishStatus.DRAFT,
    variants: [
      {
        sku: "AG-STU-LAB-38",
        title: "White / Size 38",
        price: "399.00",
        stock: 0,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "white" },
          { attributeSlug: "size", valueSlug: "38" },
        ],
      },
    ],
  },
  {
    name: "Industrial Safety Coat",
    slug: "industrial-safety-coat",
    categorySlug: "doctor-aprons",
    professionSlugs: ["industrial"],
    materialSlug: "poly-cotton",
    fittingSlug: "regular-fit",
    shortDescription: "Heavy-duty poly-cotton industrial and laboratory protective coat.",
    basePrice: "780.00",
    status: PublishStatus.DRAFT,
    variants: [
      {
        sku: "AG-IND-COAT-L",
        title: "Midnight Navy / L",
        price: "780.00",
        stock: 0,
        attributeValues: [
          { attributeSlug: "colour", valueSlug: "midnight-navy" },
          { attributeSlug: "size", valueSlug: "l" },
        ],
      },
    ],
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
      valueJson: JSON.stringify({
        mappings: NAMEPLATE_CATEGORY_MAPPINGS,
        surcharges: { magnetic: 50, glass: 100 },
      }),
    },
    {
      key: "gst_config",
      description: "GST invoicing settings",
      valueJson: JSON.stringify({ enabled: false, defaultRate: 5, hsnApron: "6211" }),
    },
    {
      key: "shipping_config",
      description: "Free shipping threshold and flat rate",
      valueJson: JSON.stringify({ freeShippingThreshold: 1499, flatRate: 79 }),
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
        tagline: "Precision Medical & Institutional Uniforms",
        supportEmail: "orders@anamikagarments.in",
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
