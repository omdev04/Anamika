import { z } from "zod";

export interface NamePlateCategoryMapping {
  category: string;
  colourName: string;
  colourHex: string;
  textHex: string;
}

export interface NamePlateConfig {
  categories: NamePlateCategoryMapping[];
  materials: Record<string, number>;
  fittings: Record<string, number>;
  glassShieldSurcharge: number;
  maxNameLength: number;
  maxDesignationLength: number;
  codAllowed: boolean;
  stockTracking: boolean;
}

export interface NamePlateInput {
  category: string;
  printedName: string;
  designation?: string;
  material: string;
  fitting: string;
  glassShield: boolean;
}

export interface NamePlatePriceBreakdown {
  basePrice: number;
  fittingSurcharge: number;
  glassSurcharge: number;
  unitPrice: number;
  plateColour: string;
  plateColourHex: string;
}

export const NAMEPLATE_SETTING_KEY = "nameplate_config";

export const DEFAULT_NAMEPLATE_CONFIG: NamePlateConfig = {
  categories: [
    { category: "Doctor", colourName: "Black", colourHex: "#111827", textHex: "#FFFFFF" },
    { category: "Matron", colourName: "Black", colourHex: "#111827", textHex: "#FFFFFF" },
    { category: "Assistant Matron", colourName: "Purple", colourHex: "#6D28D9", textHex: "#FFFFFF" },
    { category: "Tutor", colourName: "Russia Pink", colourHex: "#C2597E", textHex: "#FFFFFF" },
    { category: "PSY Nursing", colourName: "Yellow", colourHex: "#FACC15", textHex: "#111827" },
    { category: "PAED Nursing", colourName: "Baby Pink", colourHex: "#F9A8D4", textHex: "#111827" },
    { category: "PHN", colourName: "Cherry Red", colourHex: "#9F1239", textHex: "#FFFFFF" },
    { category: "IC", colourName: "Red", colourHex: "#DC2626", textHex: "#FFFFFF" },
    { category: "SN", colourName: "Blue", colourHex: "#1D4ED8", textHex: "#FFFFFF" },
    { category: "LHV/ANM", colourName: "Green", colourHex: "#15803D", textHex: "#FFFFFF" },
    { category: "Student", colourName: "White", colourHex: "#FFFFFF", textHex: "#111827" },
    { category: "वैज्ञानिक अधिकारी (Scientific Officer)", colourName: "Blue", colourHex: "#1D4ED8", textHex: "#FFFFFF" },
    { category: "औषध निर्माण अधिकारी (Pharmacist)", colourName: "White", colourHex: "#FFFFFF", textHex: "#111827" },
    { category: "प्रयोगशाळा तंत्रज्ञ (Laboratory Technician)", colourName: "Yellow", colourHex: "#FACC15", textHex: "#111827" },
  ],
  materials: {
    "Brass Coated": 350,
    Acrylic: 150,
    "Acrylic Coated": 250,
  },
  fittings: {
    "Safety Pin": 0,
    Magnetic: 50,
  },
  glassShieldSurcharge: 50,
  maxNameLength: 35,
  maxDesignationLength: 30,
  codAllowed: false,
  stockTracking: false,
};

export class NamePlateValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "NamePlateValidationError";
  }
}

const hexSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

const namePlateConfigOverrideSchema = z.object({
  categories: z
    .array(
      z.object({
        category: z.string().trim().min(1).max(80),
        colourName: z.string().trim().min(1).max(60),
        colourHex: hexSchema,
        textHex: hexSchema.optional(),
      })
    )
    .min(1)
    .optional(),
  materials: z.record(z.string().trim().min(1), z.number().finite().min(0)).optional(),
  fittings: z.record(z.string().trim().min(1), z.number().finite().min(0)).optional(),
  glassShieldSurcharge: z.number().finite().min(0).optional(),
  maxNameLength: z.number().int().min(5).max(80).optional(),
  maxDesignationLength: z.number().int().min(5).max(80).optional(),
});

/**
 * Merges a parsed StoreSetting JSON payload onto DEFAULT_NAMEPLATE_CONFIG.
 * Enforces made-to-order / prepaid-only invariants (codAllowed: false, stockTracking: false).
 */
export function mergeNamePlateConfig(raw: unknown): NamePlateConfig {
  const parsed = namePlateConfigOverrideSchema.safeParse(raw);
  if (!parsed.success) {
    return DEFAULT_NAMEPLATE_CONFIG;
  }

  const data = parsed.data;
  return {
    categories: data.categories
      ? data.categories.map((c) => ({
          category: c.category,
          colourName: c.colourName,
          colourHex: c.colourHex,
          textHex: c.textHex ?? getContrastTextHex(c.colourHex),
        }))
      : DEFAULT_NAMEPLATE_CONFIG.categories,
    materials:
      data.materials && Object.keys(data.materials).length > 0
        ? data.materials
        : DEFAULT_NAMEPLATE_CONFIG.materials,
    fittings:
      data.fittings && Object.keys(data.fittings).length > 0
        ? data.fittings
        : DEFAULT_NAMEPLATE_CONFIG.fittings,
    glassShieldSurcharge:
      data.glassShieldSurcharge ?? DEFAULT_NAMEPLATE_CONFIG.glassShieldSurcharge,
    maxNameLength: data.maxNameLength ?? DEFAULT_NAMEPLATE_CONFIG.maxNameLength,
    maxDesignationLength:
      data.maxDesignationLength ?? DEFAULT_NAMEPLATE_CONFIG.maxDesignationLength,
    codAllowed: false,
    stockTracking: false,
  };
}

export function getContrastTextHex(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#FFFFFF";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Relative luminance (sRGB approximation)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#111827" : "#FFFFFF";
}

export function getNamePlateCategoryMapping(
  category: string,
  config: NamePlateConfig = DEFAULT_NAMEPLATE_CONFIG
): NamePlateCategoryMapping | undefined {
  const trimmed = category.trim();
  return config.categories.find((entry) => entry.category === trimmed);
}

/**
 * Validates and normalizes user input for a personalised Name Plate.
 * Throws NamePlateValidationError on blank name, length overflow, or invalid option keys.
 */
export function validateNamePlateInput(
  input: unknown,
  config: NamePlateConfig = DEFAULT_NAMEPLATE_CONFIG
): NamePlateInput {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new NamePlateValidationError("Name plate configuration payload must be an object");
  }

  const raw = input as Record<string, unknown>;

  if (typeof raw.category !== "string" || !raw.category.trim()) {
    throw new NamePlateValidationError("Category is required");
  }
  const category = raw.category.trim();
  const mapping = getNamePlateCategoryMapping(category, config);
  if (!mapping) {
    throw new NamePlateValidationError(`Unsupported name plate category: ${category}`);
  }

  if (typeof raw.printedName !== "string") {
    throw new NamePlateValidationError("Printed name is required");
  }
  const printedName = raw.printedName.trim();
  if (!printedName) {
    throw new NamePlateValidationError("Printed name cannot be blank");
  }
  if (printedName.length > config.maxNameLength) {
    throw new NamePlateValidationError(
      `Printed name must not exceed ${config.maxNameLength} characters`
    );
  }

  let designation = "";
  if (raw.designation !== undefined && raw.designation !== null) {
    if (typeof raw.designation !== "string") {
      throw new NamePlateValidationError("Designation must be a text string");
    }
    designation = raw.designation.trim();
    if (designation.length > config.maxDesignationLength) {
      throw new NamePlateValidationError(
        `Designation must not exceed ${config.maxDesignationLength} characters`
      );
    }
  }

  if (typeof raw.material !== "string" || !raw.material.trim()) {
    throw new NamePlateValidationError("Material is required");
  }
  const material = raw.material.trim();
  if (!Object.prototype.hasOwnProperty.call(config.materials, material)) {
    throw new NamePlateValidationError(`Unsupported material: ${material}`);
  }

  if (typeof raw.fitting !== "string" || !raw.fitting.trim()) {
    throw new NamePlateValidationError("Fitting type is required");
  }
  const fitting = raw.fitting.trim();
  if (!Object.prototype.hasOwnProperty.call(config.fittings, fitting)) {
    throw new NamePlateValidationError(`Unsupported fitting: ${fitting}`);
  }

  let glassShield = false;
  if (raw.glassShield !== undefined) {
    if (typeof raw.glassShield !== "boolean") {
      throw new NamePlateValidationError("glassShield must be a boolean");
    }
    glassShield = raw.glassShield;
  }

  return {
    category: mapping.category,
    printedName,
    designation,
    material,
    fitting,
    glassShield,
  };
}

/**
 * Calculates deterministic INR price breakdown and mapped plate colour for a validated Name Plate.
 */
export function calculateNamePlatePrice(
  input: NamePlateInput,
  config: NamePlateConfig = DEFAULT_NAMEPLATE_CONFIG
): NamePlatePriceBreakdown {
  const validated = validateNamePlateInput(input, config);
  const mapping = getNamePlateCategoryMapping(validated.category, config);

  if (!mapping) {
    throw new NamePlateValidationError(`Unsupported name plate category: ${validated.category}`);
  }

  const basePrice = config.materials[validated.material];
  const fittingSurcharge = config.fittings[validated.fitting];
  const glassSurcharge = validated.glassShield ? config.glassShieldSurcharge : 0;
  const unitPrice = Math.round((basePrice + fittingSurcharge + glassSurcharge) * 100) / 100;

  return {
    basePrice,
    fittingSurcharge,
    glassSurcharge,
    unitPrice,
    plateColour: mapping.colourName,
    plateColourHex: mapping.colourHex,
  };
}
