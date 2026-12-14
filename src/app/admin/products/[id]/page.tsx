import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { prisma } from "@/lib/db";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { hasPermission } from "@/modules/auth/rbac";
import { ProductDetailClient } from "./ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getAdminPageContext("/admin/products", "products:read");
  const { id } = await params;

  const product =
    !ctx.dbOffline && ctx.authorized
      ? await prisma.product.findUnique({
          where: { id },
          include: {
            variants: {
              include: { inventory: true },
              orderBy: { createdAt: "asc" },
            },
            images: { orderBy: { sortOrder: "asc" } },
          },
        })
      : null;

  if (ctx.authorized && !ctx.dbOffline && !product) {
    notFound();
  }

  return (
    <AdminShell
      title={product ? `Product: ${product.name}` : "Product Variants & Photos"}
      subtitle="Manage size-wise & colour-wise prices, stock levels, and product photos"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      {product && (
        <ProductDetailClient
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            status: product.status,
          }}
          initialVariants={product.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            title: v.title,
            price: Number(v.price),
            quantityOnHand: v.inventory?.quantityOnHand ?? 0,
          }))}
          initialImages={product.images.map((img) => ({
            id: img.id,
            url: img.url,
            altText: img.altText,
            isPrimary: img.isPrimary,
          }))}
          canWrite={ctx.user ? hasPermission(ctx.user, "products:write") : false}
        />
      )}
    </AdminShell>
  );
}
