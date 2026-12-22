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
    return "/images/name-plates-showcase.jpg";
  }
  if (haystack.includes("sweater") || haystack.includes("cardigan") || haystack.includes("knit")) {
    return "/images/categories/sweaters.webp";
  }
  if (haystack.includes("surgical cap") || haystack.includes("cap")) {
    return "/images/products/surgical-cap.jpg";
  }
  if (haystack.includes("scrub") || haystack.includes("ot dress") || haystack.includes("ot-dress")) {
    return "/images/categories/scrubs-ot-dress.png";
  }
  if (haystack.includes("socks")) {
    return "/images/products/medical-socks.jpg";
  }
  if (haystack.includes("id card holder")) {
    return "/images/products/id-card-holder.jpg";
  }
  if (haystack.includes("lanyard") || haystack.includes("id card") || haystack.includes("accessor")) {
    return "/images/categories/accessories.webp";
  }
  if (haystack.includes("dress material") || haystack.includes("fabric") || haystack.includes("cloth")) {
    return haystack.includes("female")
      ? "/images/products/fabric-female.jpg"
      : "/images/products/fabric-gents.jpg";
  }
  if (haystack.includes("nursing") || haystack.includes("salwar")) {
    return "/images/categories/nursing-uniforms.png";
  }
  return "/images/categories/doctor-aprons.png";
}
