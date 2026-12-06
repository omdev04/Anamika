import { NextResponse } from "next/server";
import { getProductDetailBySlug } from "@/modules/catalogue/service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
): Promise<NextResponse> {
  const { slug } = await context.params;
  const product = await getProductDetailBySlug(slug);

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ product });
}
