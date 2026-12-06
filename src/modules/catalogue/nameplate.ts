import { prisma } from "@/lib/db";
import {
  DEFAULT_NAMEPLATE_CONFIG,
  NAMEPLATE_SETTING_KEY,
  mergeNamePlateConfig,
  type NamePlateConfig,
} from "./nameplate-core";

export {
  DEFAULT_NAMEPLATE_CONFIG,
  NAMEPLATE_SETTING_KEY,
  NamePlateValidationError,
  calculateNamePlatePrice,
  getContrastTextHex,
  getNamePlateCategoryMapping,
  mergeNamePlateConfig,
  validateNamePlateInput,
  type NamePlateCategoryMapping,
  type NamePlateConfig,
  type NamePlateInput,
  type NamePlatePriceBreakdown,
} from "./nameplate-core";

/**
 * Loads Name Plate configuration from StoreSetting (`nameplate_config`),
 * falling back gracefully to DEFAULT_NAMEPLATE_CONFIG when DATABASE_URL is unset,
 * the setting row is missing/malformed, or MySQL is unreachable.
 */
export async function getNamePlateConfig(): Promise<NamePlateConfig> {
  if (!process.env.DATABASE_URL && !process.env.VITEST) {
    return DEFAULT_NAMEPLATE_CONFIG;
  }

  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { key: NAMEPLATE_SETTING_KEY },
    });

    if (!setting?.valueJson) {
      return DEFAULT_NAMEPLATE_CONFIG;
    }

    const parsedJson = JSON.parse(setting.valueJson) as unknown;
    return mergeNamePlateConfig(parsedJson);
  } catch {
    return DEFAULT_NAMEPLATE_CONFIG;
  }
}
