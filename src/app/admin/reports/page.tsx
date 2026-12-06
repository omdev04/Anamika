import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { generateReport, type ReportPayload } from "@/modules/reports/service";
import { ReportsClient } from "./ReportsClient";

export default async function AdminReportsPage() {
  const ctx = await getAdminPageContext("/admin/reports", "reports:read");

  let initialReport: ReportPayload = {
    type: "sales",
    title: "Sales & GST Revenue Report",
    generatedAt: new Date().toISOString(),
    summary: [
      { label: "Total Orders", value: "0" },
      { label: "Gross Revenue", value: "INR 0.00" },
      { label: "Total GST Tax", value: "INR 0.00" },
    ],
    columns: [
      { key: "date", label: "Date" },
      { key: "orderCount", label: "Orders" },
      { key: "revenue", label: "Grand Total (INR)" },
    ],
    rows: [],
  };

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      initialReport = await generateReport("sales");
    } catch {
      // Keep default empty report
    }
  }

  return (
    <AdminShell
      title="Analytics & CSV Reports"
      subtitle="Sales, GST, inventory, payments, shipping, and institutional enquiry exports"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <ReportsClient initialReport={initialReport} dbOffline={ctx.dbOffline} />
    </AdminShell>
  );
}
