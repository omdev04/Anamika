"use client";

import { useState, type FormEvent } from "react";
import { MapPin, Plus } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface ShipmentRow {
  id: string;
  orderNumber: string;
  provider: string;
  awb: string | null;
  courierName: string | null;
  status: string;
  createdAt: string;
}

export interface PickupRow {
  id: string;
  label: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export function ShippingClient({
  initialShipments,
  initialPickups,
  canWrite,
  dbOffline,
}: {
  initialShipments: ShipmentRow[];
  initialPickups: PickupRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [pickups, setPickups] = useState(initialPickups);
  const [modalOpen, setModalOpen] = useState(false);

  const [label, setLabel] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleAddPickup(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_PICKUP",
          label,
          contactName,
          phone,
          addressLine1,
          city,
          state,
          pincode,
          isDefault: pickups.length === 0,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Failed to add pickup address");
        return;
      }
      setPickups((prev) => [json.pickup, ...prev]);
      setLabel("");
      setContactName("");
      setPhone("");
      setAddressLine1("");
      setCity("");
      setState("");
      setPincode("");
      setModalOpen(false);
      setMessage("Pickup warehouse added.");
    } finally {
      setSaving(false);
    }
  }

  const columns: DataTableColumn<ShipmentRow>[] = [
    { key: "order", label: "Order #", render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span> },
    { key: "awb", label: "AWB", render: (r) => <span className="font-mono text-xs">{r.awb ?? "Pending"}</span> },
    { key: "courier", label: "Courier", render: (r) => <span>{r.courierName ?? r.provider}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status}</span> },
    {
      key: "date",
      label: "Created",
      render: (r) => <span>{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm font-medium text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Manage NimbusPost pickup warehouse addresses and monitor active shipments.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Pickup Warehouse
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Pickup Warehouse Address"
        subtitle="Couriers will collect packed parcels from this registered address."
      >
        <form onSubmit={handleAddPickup} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pk-label" className="block text-sm font-semibold text-brand-primary">
                Warehouse Label *
              </label>
              <input
                id="pk-label"
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Pune Main Store"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pk-contact" className="block text-sm font-semibold text-brand-primary">
                Contact Person *
              </label>
              <input
                id="pk-contact"
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full Name"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pk-phone" className="block text-sm font-semibold text-brand-primary">
              Phone Number *
            </label>
            <input
              id="pk-phone"
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pk-addr" className="block text-sm font-semibold text-brand-primary">
              Street Address *
            </label>
            <input
              id="pk-addr"
              type="text"
              required
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="Shop / Building / Street"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pk-city" className="block text-sm font-semibold text-brand-primary">
                City *
              </label>
              <input
                id="pk-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pk-state" className="block text-sm font-semibold text-brand-primary">
                State *
              </label>
              <input
                id="pk-state"
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pk-pin" className="block text-sm font-semibold text-brand-primary">
                Pincode *
              </label>
              <input
                id="pk-pin"
                type="text"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 font-mono text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Warehouse"}
            </button>
          </div>
        </form>
      </AdminModal>

      {pickups.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pickups.map((p) => (
            <div key={p.id} className="rounded-2xl border border-brand-border bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-heading text-sm font-bold text-brand-primary">
                  <MapPin className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                  {p.label}
                </span>
                {p.isDefault && (
                  <span className="rounded-md bg-brand-mint px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                    Default
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-brand-muted">
                {p.city}, {p.state} — {p.pincode}
              </p>
            </div>
          ))}
        </div>
      )}

      <DataTable
        rows={initialShipments}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search order # or AWB..."
        searchMatcher={(r, q) =>
          r.orderNumber.toLowerCase().includes(q) || (r.awb ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No shipments booked yet."
      />
    </div>
  );
}
