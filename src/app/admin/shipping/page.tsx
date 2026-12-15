import { OrderStatus, PaymentMethod, PaymentStatus, ShipmentStatus } from "@prisma/client";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminPageContext } from "@/lib/admin-page-context";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/modules/auth/rbac";
import {
  ShippingClient,
  type PickupRow,
  type ProviderConfigRow,
  type ReadyOrderRow,
  type ShipmentRow,
} from "./ShippingClient";

export default async function AdminShippingPage() {
  const ctx = await getAdminPageContext("/admin/shipping", "orders:read");
  const canWrite = ctx.user ? hasPermission(ctx.user, "shipping:write") : false;

  let shipments: ShipmentRow[] = [];
  let pickups: PickupRow[] = [];
  let providers: ProviderConfigRow[] = [];
  let readyOrders: ReadyOrderRow[] = [];

  if (!ctx.dbOffline && ctx.authorized) {
    try {
      const [sRows, pRows, provRows, ordRows] = await Promise.all([
        prisma.shipment.findMany({
          orderBy: { createdAt: "desc" },
          take: 150,
          include: { order: { select: { orderNumber: true } } },
        }),
        prisma.pickupAddress.findMany({
          orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        }),
        prisma.shippingProviderConfig.findMany({
          orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        }),
        prisma.order.findMany({
          where: {
            paymentMethod: PaymentMethod.RAZORPAY,
            paymentStatus: PaymentStatus.PAID,
            orderStatus: { notIn: [OrderStatus.CANCELLED, OrderStatus.DELIVERED] },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
          include: {
            shipments: {
              where: { status: { notIn: [ShipmentStatus.CANCELLED, ShipmentStatus.RTO] } },
              select: { id: true },
            },
            items: { select: { quantity: true } },
          },
        }),
      ]);

      shipments = sRows.map((s) => ({
        id: s.id,
        orderNumber: s.order.orderNumber,
        provider: s.provider,
        awb: s.awb,
        courierName: s.courierName,
        status: s.status,
        labelUrl: s.labelUrl,
        manifestUrl: s.manifestUrl,
        trackingUrl: s.trackingUrl,
        pickupRequestId: s.pickupRequestId,
        ndrStatus: s.ndrStatus,
        freightCharge: s.freightCharge ? Number(s.freightCharge) : null,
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

      providers = provRows.map((pr) => ({
        id: pr.id,
        name: pr.name,
        providerType: pr.providerType,
        environment: pr.environment,
        baseUrl: pr.baseUrl,
        authType: pr.authType,
        isEnabled: pr.isEnabled,
        isDefault: pr.isDefault,
        lastTestedAt: pr.lastTestedAt?.toISOString() ?? null,
        lastTestStatus: pr.lastTestStatus,
        lastTestMessage: pr.lastTestMessage,
      }));

      readyOrders = ordRows
        .filter((o) => o.shipments.length === 0)
        .map((o) => {
          let pincode = "";
          let city = "";
          try {
            const addr = JSON.parse(o.shippingAddressJson) as Record<string, string>;
            pincode = addr.pincode || "";
            city = addr.city || "";
          } catch {
            pincode = "";
          }
          const totalItems = o.items.reduce((acc, it) => acc + it.quantity, 0);
          return {
            id: o.id,
            orderNumber: o.orderNumber,
            grandTotal: Number(o.grandTotal),
            destinationPincode: pincode,
            destinationCity: city,
            estimatedWeightGrams: Math.max(250, totalItems * 350),
          };
        });
    } catch {
      shipments = [];
      pickups = [];
      providers = [];
      readyOrders = [];
    }
  }

  return (
    <AdminShell
      title="Universal Shipping Engine"
      subtitle="Multi-provider rate comparison, prepaid AWB booking, labels, manifests, NDR/RTO & tracking"
      branding={ctx.branding}
      user={ctx.user}
      dbOffline={ctx.dbOffline}
      authorized={ctx.authorized}
    >
      <ShippingClient
        initialShipments={shipments}
        initialPickups={pickups}
        initialProviders={providers}
        readyOrders={readyOrders}
        canWrite={canWrite}
        dbOffline={ctx.dbOffline}
      />
    </AdminShell>
  );
}
