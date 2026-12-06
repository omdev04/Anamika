import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import { ShippingClient, type PickupRow, type ShipmentRow } from "./ShippingClient";

export default async function AdminShippingPage() {
  const ctx = await getAdminPageContext("/admin/shipping", "orders:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "shipping:write") : false;

  let shipments: ShipmentRow[] = [];
  let pickups: PickupRow[] = [];

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [sRows, pRows] = await Promise.all([
        prisma.shipment.findMany({
          orderBy: { createdAt: "desc" },
          take: 150,
          include: { order: { select: { orderNumber: true } } },
        }),
        prisma.pickupAddress.findMany({
          orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        }),
      ]);
      shipments = sRows.map((s) => ({
        id: s.id,
        orderNumber: s.order.orderNumber,
        provider: s.provider,
        awb: s.awb,
        courierName: s.courierName,
        status: s.status,
        createdAt: s.createdAt.toISOString(),
      }));
      pickups = pRows.map((p) => ({
        id: p.id,
        label: p.label,
        city: p.city,
        state: p.state,
        pincode: p.pincode,
        isDefault: p.isDefault,
      }));
    } catch {
      shipments = [];
      pickups = [];
    }
  }

  return (
    <AdminShell
      title="Shipping & Logistics"
      subtitle="NimbusPost shipments, AWB tracking, and warehouse pickup addresses"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <ShippingClient
        initialShipments={shipments}
        initialPickups={pickups}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
