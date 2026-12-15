import { decryptSecret } from "@/lib/crypto";
import type { ShippingProviderAdapter } from "../provider";
import { NimbusPostProvider } from "../nimbuspost";
import { ShiprocketAdapter } from "./shiprocket";
import { CustomRestShippingAdapter, type CustomProviderMapping } from "./custom";

export interface StoredProviderRecord {
  id: string;
  name: string;
  providerType: string;
  environment: string;
  baseUrl: string | null;
  authType: string;
  encryptedCredentials: string;
  customMappingJson: string | null;
  webhookSecret: string | null;
}

const DEFAULT_BASE_URLS: Record<string, { PRODUCTION: string; SANDBOX: string }> = {
  NIMBUSPOST: {
    PRODUCTION: "https://api.nimbuspost.com/v1",
    SANDBOX: "https://api.nimbuspost.com/v1",
  },
  SHIPROCKET: {
    PRODUCTION: "https://apiv2.shiprocket.in/v1/external",
    SANDBOX: "https://apiv2.shiprocket.in/v1/external",
  },
  DELHIVERY: {
    PRODUCTION: "https://track.delhivery.com",
    SANDBOX: "https://staging-express.delhivery.com",
  },
  DTDC: {
    PRODUCTION: "https://pxapi.dtdc.in",
    SANDBOX: "https://pxapi.dtdc.in",
  },
  BLUEDART: {
    PRODUCTION: "https://apigateway.bluedart.com",
    SANDBOX: "https://apigateway-sandbox.bluedart.com",
  },
  XPRESSBEES: {
    PRODUCTION: "https://shipment.xpressbees.com/api",
    SANDBOX: "https://shipment.xpressbees.com/api",
  },
};

export function createAdapterFromRecord(record: StoredProviderRecord): ShippingProviderAdapter {
  let creds: Record<string, string> = {};
  try {
    creds = JSON.parse(decryptSecret(record.encryptedCredentials)) as Record<string, string>;
  } catch {
    creds = {};
  }

  const envKey = record.environment === "SANDBOX" ? "SANDBOX" : "PRODUCTION";
  const resolvedBaseUrl =
    record.baseUrl?.trim() ||
    DEFAULT_BASE_URLS[record.providerType]?.[envKey] ||
    "";

  if (record.providerType === "NIMBUSPOST") {
    return new NimbusPostProvider({
      email: creds.email ?? "",
      password: creds.password ?? "",
      webhookSecret: record.webhookSecret ?? creds.webhookSecret ?? "",
      baseUrl: resolvedBaseUrl || "https://api.nimbuspost.com/v1",
    });
  }

  if (record.providerType === "SHIPROCKET") {
    return new ShiprocketAdapter(
      {
        email: creds.email ?? "",
        password: creds.password ?? "",
        baseUrl: resolvedBaseUrl || "https://apiv2.shiprocket.in/v1/external",
      },
      record.name
    );
  }

  let mapping: CustomProviderMapping | undefined;
  if (record.customMappingJson) {
    try {
      mapping = JSON.parse(record.customMappingJson) as CustomProviderMapping;
    } catch {
      mapping = undefined;
    }
  }

  return new CustomRestShippingAdapter({
    providerType: record.providerType,
    name: record.name,
    baseUrl: resolvedBaseUrl,
    authType: record.authType as "BEARER" | "API_KEY_HEADER" | "BASIC" | "TOKEN_LOGIN" | "CUSTOM",
    credentials: {
      token: creds.token,
      apiKey: creds.apiKey,
      apiKeyHeader: creds.apiKeyHeader,
      username: creds.username ?? creds.email,
      password: creds.password,
    },
    mapping,
  });
}
