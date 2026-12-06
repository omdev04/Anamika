import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { ReviewsClient, type ReviewRow } from "./ReviewsClient";

export default async function AdminReviewsPage() {
  const ctx = await getAdminPageContext("/admin/reviews", "catalogue:read");
  const canWrite = ctx.user
    ? hasPermission(ctx.user, "catalogue:write") || hasPermission(ctx.user, "cms:write")
    : false;

  let rows: ReviewRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const reviews = await prisma.review.findMany({
        orderBy: { createdAt: "desc" },
        take: 150,
        include: { product: { select: { name: true } } },
      });
      rows = reviews.map((r) => ({
        id: r.id,
        productName: r.product.name,
        authorName: r.authorName,
        rating: r.rating,
        comment: r.comment,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }));
    } catch {
      rows = [];
    }
  }

  return (
    <AdminShell
      title="Product Reviews"
      subtitle="Moderate verified customer reviews before publishing to product pages"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <ReviewsClient initialRows={rows} canWrite={canWrite} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
