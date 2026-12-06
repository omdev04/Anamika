import { NextResponse } from "next/server";
import { z } from "zod";
import { queryStorefrontProducts } from "@/modules/catalogue/service";

const querySchema = z.object({
  search: z.string().trim().max(200).optional(),
  categorySlug: z.string().trim().max(120).optional(),
  professionSlug: z.string().trim().max(120).optional(),
  size: z.string().trim().max(64).optional(),
  colour: z.string().trim().max(64).optional(),
  material: z.string().trim().max(64).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(["newest", "popular", "price_asc", "price_desc"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const rawParams = Object.fromEntries(url.searchParams.entries());
  const parsed = querySchema.safeParse(rawParams);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product query parameters" },
      { status: 400 }
    );
  }

  const result = await queryStorefrontProducts(parsed.data);
  return NextResponse.json(result);
}
