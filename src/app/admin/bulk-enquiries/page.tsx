import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { BulkEnquiriesClient, type BulkEnquiryRow } from "./BulkEnquiriesClient";

export default async function AdminBulkEnquiriesPage() {
  const ctx = await getAdminPageContext("/admin/bulk-enquiries", "enquiries:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "enquiries:write") : false;

  let rows: BulkEnquiryRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const enquiries = await prisma.bulkEnquiry.findMany({
        orderBy: { createdAt: "desc" },
        take: 150,
        include: {
          enquiryNotes: {
            orderBy: { createdAt: "desc" },
            include: { author: { select: { id: true, name: true } } },
          },
        },
      });
      rows = enquiries.map((e) => ({
        id: e.id,
        organisationName: e.organisationName,
        contactName: e.contactName,
        email: e.email,
        phone: e.phone,
        city: e.city,
        estimatedQty: e.estimatedQty,
        productInterest: e.productInterest,
        notes: e.notes,
        status: e.status,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
        enquiryNotes: e.enquiryNotes.map((n) => ({
          id: n.id,
          note: n.note,
          createdAt: n.createdAt.toISOString(),
          authorName: n.author?.name ?? "Admin",
        })),
      }));
    } catch {
      rows = [];
    }
  }

  return (
    <AdminShell
      title="Institutional & Bulk Enquiries"
      subtitle="Hospital, medical college, and diagnostic chain quote pipeline"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <BulkEnquiriesClient initialRows={rows} canWrite={canWrite} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
