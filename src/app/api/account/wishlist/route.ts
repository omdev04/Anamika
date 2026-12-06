import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { authErrorResponse, requireAuth } from "@/modules/auth/session";

const addWishlistSchema = z.object({
  variantId: z.string().trim().min(1, "variantId is required"),
});

export async function GET(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    const wishlist = await prisma.wishlist.findUnique({
      where: { customerId: user.id },
      include: {
        items: {
          orderBy: { createdAt: "desc" },
          include: {
            variant: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    images: {
                      orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
                      take: 1,
                      select: { url: true, altText: true },
                    },
                  },
                },
                inventory: {
                  select: {
                    quantityOnHand: true,
                    reservedQuantity: true,
                    allowBackorder: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const items = (wishlist?.items ?? []).map((item) => ({
      id: item.id,
      variantId: item.variantId,
      createdAt: item.createdAt,
      sku: item.variant.sku,
      variantTitle: item.variant.title,
      price: Number(item.variant.price),
      productId: item.variant.product.id,
      productName: item.variant.product.name,
      productSlug: item.variant.product.slug,
      imageUrl: item.variant.product.images[0]?.url ?? null,
      inStock: item.variant.inventory
        ? item.variant.inventory.allowBackorder ||
          item.variant.inventory.quantityOnHand -
            item.variant.inventory.reservedQuantity >
            0
        : true,
    }));

    return NextResponse.json(
      { items },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to load wishlist" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = addWishlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid wishlist payload" },
        { status: 400 }
      );
    }

    const variant = await prisma.productVariant.findFirst({
      where: {
        id: parsed.data.variantId,
        isActive: true,
        archivedAt: null,
      },
      select: { id: true },
    });

    if (!variant) {
      return NextResponse.json(
        { error: "Product variant not found" },
        { status: 404 }
      );
    }

    const wishlist = await prisma.wishlist.upsert({
      where: { customerId: user.id },
      create: { customerId: user.id },
      update: {},
      select: { id: true },
    });

    const item = await prisma.wishlistItem.upsert({
      where: {
        wishlistId_variantId: {
          wishlistId: wishlist.id,
          variantId: variant.id,
        },
      },
      create: {
        wishlistId: wishlist.id,
        variantId: variant.id,
      },
      update: {},
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to update wishlist" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request): Promise<NextResponse> {
  try {
    const user = await requireAuth(req);
    if (user.type !== "CUSTOMER") {
      return NextResponse.json(
        { error: "Customer account required" },
        { status: 403 }
      );
    }

    const url = new URL(req.url);
    let variantId = url.searchParams.get("variantId")?.trim() || "";
    let itemId = url.searchParams.get("id")?.trim() || "";

    if (!variantId && !itemId) {
      try {
        const body = (await req.json()) as { variantId?: string; id?: string };
        variantId = body.variantId?.trim() || "";
        itemId = body.id?.trim() || "";
      } catch {
        // ignore empty body
      }
    }

    if (!variantId && !itemId) {
      return NextResponse.json(
        { error: "variantId or id is required" },
        { status: 400 }
      );
    }

    const wishlist = await prisma.wishlist.findUnique({
      where: { customerId: user.id },
      select: { id: true },
    });

    if (!wishlist) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    await prisma.wishlistItem.deleteMany({
      where: {
        wishlistId: wishlist.id,
        ...(variantId ? { variantId } : { id: itemId }),
      },
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    const authRes = authErrorResponse(err);
    if (authRes) return authRes;
    return NextResponse.json(
      { error: "Unable to remove wishlist item" },
      { status: 500 }
    );
  }
}
