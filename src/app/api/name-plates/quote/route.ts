import { NextResponse } from "next/server";
import { z } from "zod";
import {
  NamePlateValidationError,
  calculateNamePlatePrice,
  getNamePlateCategoryMapping,
  getNamePlateConfig,
  validateNamePlateInput,
} from "@/modules/catalogue/nameplate";

const quantitySchema = z.number().int().min(1).max(500);

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  try {
    const config = await getNamePlateConfig();
    const validated = validateNamePlateInput(body, config);

    let quantity = 1;
    if (
      typeof body === "object" &&
      body !== null &&
      "quantity" in body &&
      (body as Record<string, unknown>).quantity !== undefined
    ) {
      const parsedQty = quantitySchema.safeParse((body as Record<string, unknown>).quantity);
      if (!parsedQty.success) {
        return NextResponse.json(
          { error: "Quantity must be an integer between 1 and 500" },
          { status: 400 }
        );
      }
      quantity = parsedQty.data;
    }

    const breakdown = calculateNamePlatePrice(validated, config);
    const mapping = getNamePlateCategoryMapping(validated.category, config);
    const lineTotal = Math.round(breakdown.unitPrice * quantity * 100) / 100;

    return NextResponse.json({
      input: validated,
      quantity,
      breakdown: {
        ...breakdown,
        plateTextHex: mapping?.textHex ?? "#FFFFFF",
        lineTotal,
      },
      constraints: {
        codAllowed: config.codAllowed,
        stockTracking: config.stockTracking,
        prepaidOnly: !config.codAllowed,
      },
    });
  } catch (error) {
    if (error instanceof NamePlateValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}
