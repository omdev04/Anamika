/**
 * Maps a product's category slug/name or title to a studio-lit fallback image
 * in `public/images/` when no custom product image has been uploaded yet.
 */
export function getProductFallbackImage(params: {
  categorySlug?: string | null;
  categoryName?: string | null;
  productName?: string | null;
}): string {
  const haystack = `${params.categorySlug ?? ""} ${params.categoryName ?? ""} ${params.productName ?? ""}`.toLowerCase();

  if (haystack.includes("name-plate") || haystack.includes("name plate") || haystack.includes("nameplate")) {
    return "/images/prod-nameplate.jpg";
  }
  if (haystack.includes("scrub") || haystack.includes("ot dress") || haystack.includes("ot-dress") || haystack.includes("surgical cap")) {
    return "/images/prod-scrubs.jpg";
  }
  if (haystack.includes("nursing") || haystack.includes("salwar") || haystack.includes("uniform") || haystack.includes("dress material")) {
    return "/images/prod-nursing.jpg";
  }
  if (
    haystack.includes("sweater") ||
    haystack.includes("lanyard") ||
    haystack.includes("id card") ||
    haystack.includes("socks") ||
    haystack.includes("accessor")
  ) {
    return "/images/prod-accessories.jpg";
  }
  return "/images/prod-apron.jpg";
}
