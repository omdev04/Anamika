import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { hasPermission } from "@/modules/auth/rbac";
import { listInventory } from "@/modules/inventory/service";
import { InventoryClient, type InventoryRow } from "./InventoryClient";

export default async function AdminInventoryPage() {
  const ctx = await getAdminPageContext("/admin/inventory", "inventory:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "inventory:write") : false;

  let initialRows: InventoryRow[] = [];
  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const res = await listInventory({ page: 1, pageSize: 100 });
      initialRows = res.items.map((i) => ({
        id: i.id,
        variantId: i.variantId,
        sku: i.variant.sku,
        productName: i.variant.product.name,
        variantTitle: i.variant.title,
        quantityOnHand: i.quantityOnHand,
        reservedQuantity: i.reservedQuantity,
        lowStockThreshold: i.lowStockThreshold,
      }));
    } catch {
      initialRows = [];
    }
  }

  return (
    <AdminShell
      title="Inventory & Stock Movements"
      subtitle="Monitor variant stock on hand, reservations, and low-stock alerts"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <InventoryClient
        initialRows={initialRows}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
