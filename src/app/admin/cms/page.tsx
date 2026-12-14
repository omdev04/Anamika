import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { CmsClient, type CmsOverview } from "./CmsClient";

export default async function AdminCmsPage() {
  const ctx = await getAdminPageContext("/admin/cms", "branding:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "cms:write") : false;

  const initialData: CmsOverview = {
    banners: [],
    faqs: [],
    pages: [],
    testimonials: [],
  };

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [banners, faqs, pages, testimonials] = await Promise.all([
        prisma.banner.findMany({ orderBy: { sortOrder: "asc" }, take: 50 }),
        prisma.faq.findMany({ orderBy: { sortOrder: "asc" }, take: 50 }),
        prisma.page.findMany({ orderBy: { updatedAt: "desc" }, take: 50 }),
        prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" }, take: 50 }),
      ]);
      initialData.banners = banners.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        imageUrl: b.imageUrl,
        ctaLabel: b.ctaLabel,
        ctaUrl: b.ctaUrl,
        placement: b.placement,
        sortOrder: b.sortOrder,
        status: b.status,
      }));
      initialData.faqs = faqs.map((f) => ({
        id: f.id,
        question: f.question,
        category: f.category,
        status: f.status,
      }));
      initialData.pages = pages.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        status: p.status,
      }));
      initialData.testimonials = testimonials.map((t) => ({
        id: t.id,
        authorName: t.authorName,
        institution: t.institution,
        status: t.status,
      }));
    } catch {
      // Keep empty fallback
    }
  }

  return (
    <AdminShell
      title="CMS & Content Pages"
      subtitle="Manage storefront banners, FAQs, policy pages, and testimonials"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <CmsClient initialData={initialData} canWrite={canWrite} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
