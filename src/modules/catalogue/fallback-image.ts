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
    return "/uploads/products/product-1797960750476-8b7c3baa-20d6-4f29-8d9b-ad17c1ff16e3.webp";
  }
  if (haystack.includes("surgical cap") || haystack.includes("cap")) {
    return "/images/products/surgical-cap.jpg";
  }
  if (haystack.includes("scrub") || haystack.includes("ot dress") || haystack.includes("ot-dress")) {
    return "/uploads/products/product-1797962020017-b1d029ea-f9d3-46cb-94ad-0af7574b2969.png";
  }
  if (haystack.includes("socks")) {
    return "/images/products/medical-socks.jpg";
  }
  if (haystack.includes("id card holder")) {
    return "/images/products/id-card-holder.jpg";
  }
  if (haystack.includes("lanyard") || haystack.includes("id card") || haystack.includes("accessor")) {
    return "/uploads/products/product-1797960812232-13f40845-8f5d-4486-9862-9f3f50fd02e4.webp";
  }
  if (haystack.includes("dress material") || haystack.includes("fabric") || haystack.includes("cloth")) {
    return haystack.includes("female")
      ? "/images/products/fabric-female.jpg"
      : "/images/products/fabric-gents.jpg";
  }
  if (haystack.includes("nursing") || haystack.includes("salwar")) {
    return "/uploads/products/product-1797961990894-f0e1bcba-5957-4cd4-b0d1-99ad8baff18a.png";
  }
  return "/uploads/products/product-1797961935326-b662d02a-0c54-4494-a6b6-740ea969bb19.png";
}
