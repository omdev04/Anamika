import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    storeSetting: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

import {
  DEFAULT_NAMEPLATE_CONFIG,
  NamePlateValidationError,
  calculateNamePlatePrice,
  getNamePlateConfig,
  validateNamePlateInput,
  type NamePlateConfig,
} from "@/modules/catalogue/nameplate";
import { POST as quoteRoutePost } from "@/app/api/name-plates/quote/route";

describe("Name Plate Personalisation & Surcharge Engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("Category-to-colour mappings", () => {
    const expectedMappings: Array<[string, string]> = [
      ["Doctor", "Black"],
      ["Matron", "Black"],
      ["Assistant Matron", "Purple"],
      ["Tutor", "Russia Pink"],
      ["PSY Nursing", "Yellow"],
      ["PAED Nursing", "Baby Pink"],
      ["PHN", "Cherry Red"],
      ["IC", "Red"],
      ["SN", "Blue"],
      ["LHV/ANM", "Green"],
      ["Student", "White"],
      ["वैज्ञानिक अधिकारी (Scientific Officer)", "Blue"],
      ["औषध निर्माण अधिकारी (Pharmacist)", "White"],
      ["प्रयोगशाळा तंत्रज्ञ (Laboratory Technician)", "Yellow"],
    ];

    it("defines all 14 category-to-colour mappings in DEFAULT_NAMEPLATE_CONFIG", () => {
      expect(DEFAULT_NAMEPLATE_CONFIG.categories).toHaveLength(14);
      expect(DEFAULT_NAMEPLATE_CONFIG.fittings["Magnetic"]).toBe(50);
      expect(DEFAULT_NAMEPLATE_CONFIG.maxNameLength).toBe(35);
      expect(DEFAULT_NAMEPLATE_CONFIG.maxDesignationLength).toBe(30);
      expect(DEFAULT_NAMEPLATE_CONFIG.codAllowed).toBe(false);
      expect(DEFAULT_NAMEPLATE_CONFIG.stockTracking).toBe(false);

      for (const [category, expectedColour] of expectedMappings) {
        const result = calculateNamePlatePrice({
          category,
          printedName: "Anamika Sharma",
          designation: "Clinical",
          material: "Acrylic",
          fitting: "Safety Pin",
          glassShield: false,
        });

        expect(result.plateColour).toBe(expectedColour);
        expect(result.plateColourHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    });
  });

  describe("Price & surcharge breakdown", () => {
    it("calculates Brass Coated (350) + Magnetic + Glass Shield: true accurately", () => {
      const result = calculateNamePlatePrice({
        category: "Doctor",
        printedName: "Dr. R. Verma",
        designation: "Senior Consultant",
        material: "Brass Coated",
        fitting: "Magnetic",
        glassShield: true,
      });

      const expectedFitting = DEFAULT_NAMEPLATE_CONFIG.fittings["Magnetic"];
      const expectedGlass = DEFAULT_NAMEPLATE_CONFIG.glassShieldSurcharge;

      expect(expectedFitting).toBeGreaterThan(0);
      expect(expectedGlass).toBeGreaterThan(0);
      expect(result).toEqual({
        basePrice: 350,
        fittingSurcharge: expectedFitting,
        glassSurcharge: expectedGlass,
        unitPrice: 350 + expectedFitting + expectedGlass,
        plateColour: "Black",
        plateColourHex: expect.stringMatching(/^#[0-9A-Fa-f]{6}$/),
      });
    });

    it("calculates Acrylic (150) and Acrylic Coated (250) with Safety Pin (0) and no Glass Shield (0)", () => {
      const acrylic = calculateNamePlatePrice({
        category: "SN",
        printedName: "Nurse Kavita",
        material: "Acrylic",
        fitting: "Safety Pin",
        glassShield: false,
      });

      expect(acrylic.basePrice).toBe(150);
      expect(acrylic.fittingSurcharge).toBe(0);
      expect(acrylic.glassSurcharge).toBe(0);
      expect(acrylic.unitPrice).toBe(150);
      expect(acrylic.plateColour).toBe("Blue");

      const acrylicCoated = calculateNamePlatePrice({
        category: "PAED Nursing",
        printedName: "Nurse Priya",
        material: "Acrylic Coated",
        fitting: "Safety Pin",
        glassShield: false,
      });

      expect(acrylicCoated.basePrice).toBe(250);
      expect(acrylicCoated.fittingSurcharge).toBe(0);
      expect(acrylicCoated.glassSurcharge).toBe(0);
      expect(acrylicCoated.unitPrice).toBe(250);
      expect(acrylicCoated.plateColour).toBe("Baby Pink");
    });

    it("uses custom surcharges when a custom config is provided", () => {
      const customConfig: NamePlateConfig = {
        ...DEFAULT_NAMEPLATE_CONFIG,
        fittings: {
          "Safety Pin": 0,
          Magnetic: 120,
        },
        glassShieldSurcharge: 75,
      };

      const result = calculateNamePlatePrice(
        {
          category: "Student",
          printedName: "Aarav Patel",
          material: "Brass Coated",
          fitting: "Magnetic",
          glassShield: true,
        },
        customConfig
      );

      expect(result.basePrice).toBe(350);
      expect(result.fittingSurcharge).toBe(120);
      expect(result.glassSurcharge).toBe(75);
      expect(result.unitPrice).toBe(545);
      expect(result.plateColour).toBe("White");
    });
  });

  describe("Input validation", () => {
    it("throws NamePlateValidationError when printedName is blank or whitespace", () => {
      expect(() =>
        validateNamePlateInput({
          category: "Doctor",
          printedName: "",
          material: "Acrylic",
          fitting: "Safety Pin",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);

      expect(() =>
        validateNamePlateInput({
          category: "Doctor",
          printedName: "    ",
          material: "Acrylic",
          fitting: "Safety Pin",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);
    });

    it("throws NamePlateValidationError when printedName exceeds maxNameLength (35)", () => {
      const validName = "A".repeat(35);
      const tooLongName = "A".repeat(36);

      const validated = validateNamePlateInput({
        category: "Doctor",
        printedName: validName,
        material: "Acrylic",
        fitting: "Safety Pin",
        glassShield: false,
      });
      expect(validated.printedName).toBe(validName);

      expect(() =>
        validateNamePlateInput({
          category: "Doctor",
          printedName: tooLongName,
          material: "Acrylic",
          fitting: "Safety Pin",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);
    });

    it("throws NamePlateValidationError when designation exceeds maxDesignationLength (30)", () => {
      const validDesignation = "D".repeat(30);
      const tooLongDesignation = "D".repeat(31);

      const validated = validateNamePlateInput({
        category: "Doctor",
        printedName: "Dr. Meera",
        designation: validDesignation,
        material: "Acrylic",
        fitting: "Safety Pin",
        glassShield: false,
      });
      expect(validated.designation).toBe(validDesignation);

      expect(() =>
        validateNamePlateInput({
          category: "Doctor",
          printedName: "Dr. Meera",
          designation: tooLongDesignation,
          material: "Acrylic",
          fitting: "Safety Pin",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);
    });

    it("throws NamePlateValidationError for unknown category, material, or fitting", () => {
      expect(() =>
        validateNamePlateInput({
          category: "Unknown Role",
          printedName: "Dr. Meera",
          material: "Acrylic",
          fitting: "Safety Pin",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);

      expect(() =>
        validateNamePlateInput({
          category: "Doctor",
          printedName: "Dr. Meera",
          material: "Gold Plated",
          fitting: "Safety Pin",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);

      expect(() =>
        validateNamePlateInput({
          category: "Doctor",
          printedName: "Dr. Meera",
          material: "Acrylic",
          fitting: "Velcro",
          glassShield: false,
        })
      ).toThrow(NamePlateValidationError);
    });
  });

  describe("getNamePlateConfig", () => {
    it("loads overrides from StoreSetting key nameplate_config", async () => {
      mockPrisma.storeSetting.findUnique.mockResolvedValue({
        id: "set_1",
        key: "nameplate_config",
        valueJson: JSON.stringify({
          fittings: { "Safety Pin": 0, Magnetic: 110 },
          glassShieldSurcharge: 65,
        }),
      });

      const config = await getNamePlateConfig();

      expect(mockPrisma.storeSetting.findUnique).toHaveBeenCalledWith({
        where: { key: "nameplate_config" },
      });
      expect(config.fittings["Magnetic"]).toBe(110);
      expect(config.glassShieldSurcharge).toBe(65);
      expect(config.categories).toHaveLength(14);
      expect(config.materials["Brass Coated"]).toBe(350);
    });

    it("gracefully falls back to DEFAULT_NAMEPLATE_CONFIG when MySQL is unreachable or setting is missing", async () => {
      mockPrisma.storeSetting.findUnique.mockRejectedValue(new Error("ECONNREFUSED"));

      const configOnError = await getNamePlateConfig();
      expect(configOnError).toEqual(DEFAULT_NAMEPLATE_CONFIG);

      mockPrisma.storeSetting.findUnique.mockResolvedValue(null);
      const configWhenNull = await getNamePlateConfig();
      expect(configWhenNull).toEqual(DEFAULT_NAMEPLATE_CONFIG);
    });
  });

  describe("POST /api/name-plates/quote", () => {
    it("returns server-computed breakdown and prepaidOnly constraint for valid payload", async () => {
      mockPrisma.storeSetting.findUnique.mockResolvedValue(null);

      const req = new Request("http://localhost/api/name-plates/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "Doctor",
          printedName: "Dr. R. Verma",
          designation: "Surgery",
          material: "Brass Coated",
          fitting: "Magnetic",
          glassShield: true,
          quantity: 2,
        }),
      });

      const res = await quoteRoutePost(req);
      expect(res.status).toBe(200);

      const data = await res.json();
      const expectedUnit =
        350 +
        DEFAULT_NAMEPLATE_CONFIG.fittings["Magnetic"] +
        DEFAULT_NAMEPLATE_CONFIG.glassShieldSurcharge;

      expect(data.breakdown.basePrice).toBe(350);
      expect(data.breakdown.unitPrice).toBe(expectedUnit);
      expect(data.breakdown.lineTotal).toBe(expectedUnit * 2);
      expect(data.breakdown.plateColour).toBe("Black");
      expect(data.constraints).toEqual({
        codAllowed: false,
        stockTracking: false,
        prepaidOnly: true,
      });
    });

    it("returns 400 on blank printedName, invalid quantity, or invalid JSON", async () => {
      mockPrisma.storeSetting.findUnique.mockResolvedValue(null);

      const blankRes = await quoteRoutePost(
        new Request("http://localhost/api/name-plates/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: "Doctor",
            printedName: "   ",
            material: "Acrylic",
            fitting: "Safety Pin",
            glassShield: false,
          }),
        })
      );
      expect(blankRes.status).toBe(400);

      const badQtyRes = await quoteRoutePost(
        new Request("http://localhost/api/name-plates/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: "Doctor",
            printedName: "Dr. Rao",
            material: "Acrylic",
            fitting: "Safety Pin",
            glassShield: false,
            quantity: 0,
          }),
        })
      );
      expect(badQtyRes.status).toBe(400);

      const badJsonRes = await quoteRoutePost(
        new Request("http://localhost/api/name-plates/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{invalid",
        })
      );
      expect(badJsonRes.status).toBe(400);
    });
  });
});
