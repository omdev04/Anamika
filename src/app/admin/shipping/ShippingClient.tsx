"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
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
  const [label, setLabel] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function handleAddPickup(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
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
    const json = await res.json();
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
    setMessage("Pickup warehouse added.");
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
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleAddPickup}
          className="rounded-2xl border border-brand-border bg-white p-5"
        >
          <h2 className="font-heading text-base font-bold text-brand-primary">
            Add Pickup Warehouse Address
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Warehouse Label"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Contact Name"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="text"
              required
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="Address Line 1"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm sm:col-span-2"
            />
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="text"
              required
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="State"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="text"
              required
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="Pincode"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <button
              type="submit"
              disabled={dbOffline}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Save Pickup
            </button>
          </div>
        </form>
      )}

      {pickups.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pickups.map((p) => (
            <div key={p.id} className="rounded-2xl border border-brand-border bg-white p-4">
              <p className="font-heading text-sm font-bold text-brand-primary">
                {p.label} {p.isDefault ? "(Default)" : ""}
              </p>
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
