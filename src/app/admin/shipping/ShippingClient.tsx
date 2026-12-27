"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  FileText,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface ShipmentRow {
  id: string;
  orderNumber: string;
  provider: string;
  awb: string | null;
  courierName: string | null;
  status: string;
  labelUrl?: string | null;
  manifestUrl?: string | null;
  trackingUrl?: string | null;
  pickupRequestId?: string | null;
  ndrStatus?: string | null;
  freightCharge?: number | null;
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

export interface ProviderConfigRow {
  id: string;
  name: string;
  providerType: string;
  environment: string;
  baseUrl: string | null;
  authType: string;
  isEnabled: boolean;
  isDefault: boolean;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
  lastTestMessage: string | null;
}

export interface ReadyOrderRow {
  id: string;
  orderNumber: string;
  grandTotal: number;
  destinationPincode: string;
  destinationCity: string;
  estimatedWeightGrams: number;
}

interface QuoteItem {
  providerConfigId?: string;
  providerType?: string;
  providerName?: string;
  courierId: string;
  courierName: string;
  estimatedDeliveryDays?: number;
  freightCharge: number;
}

export function ShippingClient({
  initialShipments,
  initialPickups,
  initialProviders = [],
  readyOrders = [],
  canWrite,
  dbOffline,
}: {
  initialShipments: ShipmentRow[];
  initialPickups: PickupRow[];
  initialProviders?: ProviderConfigRow[];
  readyOrders?: ReadyOrderRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"dispatch" | "shipments" | "providers" | "warehouses">(
    "shipments"
  );
  const [shipments, setShipments] = useState(initialShipments);
  const [pickups, setPickups] = useState(initialPickups);
  const [providers, setProviders] = useState(initialProviders);
  const [ordersToShip, setOrdersToShip] = useState(readyOrders);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Warehouse Modal
  const [pickupModalOpen, setPickupModalOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [savingPickup, setSavingPickup] = useState(false);

  // Provider Modal
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [provName, setProvName] = useState("");
  const [provType, setProvType] = useState("NIMBUSPOST");
  const [provEnv, setProvEnv] = useState<"PRODUCTION" | "SANDBOX">("PRODUCTION");
  const [provAuth, setProvAuth] = useState("TOKEN_LOGIN");
  const [provBaseUrl, setProvBaseUrl] = useState("");
  const [provEmail, setProvEmail] = useState("");
  const [provPassword, setProvPassword] = useState("");
  const [provToken, setProvToken] = useState("");
  const [provApiKey, setProvApiKey] = useState("");
  const [provWebhookSecret, setProvWebhookSecret] = useState("");
  const [provCustomMapping, setProvCustomMapping] = useState("");
  const [openApiSpec, setOpenApiSpec] = useState("");
  const [provDefault, setProvDefault] = useState(false);
  const [savingProvider, setSavingProvider] = useState(false);

  // Rate Comparison & Dispatch
  const [selectedOrderId, setSelectedOrderId] = useState(readyOrders[0]?.id ?? "");
  const [selectedPickupId, setSelectedPickupId] = useState(initialPickups[0]?.id ?? "");
  const [weightGrams, setWeightGrams] = useState(
    String(readyOrders[0]?.estimatedWeightGrams ?? 500)
  );
  const [lengthCm, setLengthCm] = useState("28");
  const [breadthCm, setBreadthCm] = useState("22");
  const [heightCm, setHeightCm] = useState("6");
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [selectedQuoteKey, setSelectedQuoteKey] = useState<string>("");
  const [rateErrors, setRateErrors] = useState<Array<{ providerName: string; error: string }>>([]);
  const [comparingRates, setComparingRates] = useState(false);
  const [bookingShipment, setBookingShipment] = useState(false);

  const selectedOrder = ordersToShip.find((o) => o.id === selectedOrderId);
  const selectedPickup = pickups.find((p) => p.id === selectedPickupId);

  async function handleAddPickup(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSavingPickup(true);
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
      if (!selectedPickupId) setSelectedPickupId(json.pickup.id);
      setLabel("");
      setContactName("");
      setPhone("");
      setAddressLine1("");
      setCity("");
      setState("");
      setPincode("");
      setPickupModalOpen(false);
      setMessage("Pickup warehouse added.");
    } finally {
      setSavingPickup(false);
    }
  }

  async function handleCreateProvider(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSavingProvider(true);
    try {
      const credentials: Record<string, string> = {};
      if (provEmail) credentials.email = provEmail;
      if (provPassword) credentials.password = provPassword;
      if (provToken) credentials.token = provToken;
      if (provApiKey) credentials.apiKey = provApiKey;

      const res = await fetch("/api/admin/shipping/providers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: provName,
          providerType: provType,
          environment: provEnv,
          authType: provAuth,
          baseUrl: provBaseUrl || null,
          credentials,
          customMappingJson: provCustomMapping || null,
          webhookSecret: provWebhookSecret || null,
          isEnabled: true,
          isDefault: provDefault || providers.length === 0,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Failed to add shipping provider");
        return;
      }
      setProviders((prev) => [
        {
          ...json.provider,
          lastTestedAt: null,
          lastTestStatus: null,
          lastTestMessage: null,
        },
        ...prev,
      ]);
      setProviderModalOpen(false);
      setProvName("");
      setProvEmail("");
      setProvPassword("");
      setProvToken("");
      setProvApiKey("");
      setMessage(`Added shipping provider "${json.provider.name}". Click Test Connection to verify.`);
    } finally {
      setSavingProvider(false);
    }
  }

  async function handleImportOpenApi() {
    setMessage(null);
    const res = await fetch("/api/admin/shipping/rates", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ specJson: openApiSpec }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage(json.error || "Failed to parse OpenAPI JSON spec");
      return;
    }
    if (json.baseUrl) setProvBaseUrl(json.baseUrl);
    if (json.mapping) setProvCustomMapping(JSON.stringify(json.mapping, null, 2));
    setMessage("OpenAPI endpoints imported into custom mapping.");
  }

  async function handleProviderAction(
    id: string,
    action: "TEST_CONNECTION" | "SET_DEFAULT" | "TOGGLE_ENABLED",
    isEnabled?: boolean
  ) {
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/shipping/providers", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, action, isEnabled }),
      });
      const json = await res.json().catch(() => ({}));
      if (action === "TEST_CONNECTION") {
        setProviders((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  lastTestStatus: json.ok ? "OK" : "FAILED",
                  lastTestMessage: json.message || json.error,
                  lastTestedAt: new Date().toISOString(),
                }
              : p
          )
        );
        setMessage(json.ok ? `Connection OK (${json.latencyMs}ms): ${json.message}` : `Connection failed: ${json.message}`);
      } else if (action === "SET_DEFAULT" && res.ok) {
        setProviders((prev) =>
          prev.map((p) => ({ ...p, isDefault: p.id === id, isEnabled: p.id === id ? true : p.isEnabled }))
        );
        setMessage("Default shipping provider updated.");
      } else if (action === "TOGGLE_ENABLED" && res.ok) {
        setProviders((prev) =>
          prev.map((p) => (p.id === id ? { ...p, isEnabled: json.isEnabled } : p))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProvider(id: string) {
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/shipping/providers?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProviders((prev) => prev.filter((p) => p.id !== id));
        setMessage("Shipping provider removed.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCompareRates() {
    if (!selectedOrder || !selectedPickup) {
      setMessage("Select a paid prepaid order and a pickup warehouse first.");
      return;
    }
    setComparingRates(true);
    setMessage(null);
    setQuotes([]);
    setRateErrors([]);
    try {
      const res = await fetch("/api/admin/shipping/rates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          originPincode: selectedPickup.pincode,
          destinationPincode: selectedOrder.destinationPincode,
          weightGrams: Number(weightGrams) || 500,
          lengthCm: Number(lengthCm) || 28,
          breadthCm: Number(breadthCm) || 22,
          heightCm: Number(heightCm) || 6,
          orderAmount: selectedOrder.grandTotal,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Rate comparison failed.");
        return;
      }
      const list = (json.quotes ?? []) as QuoteItem[];
      setQuotes(list);
      setRateErrors(json.providerErrors ?? []);
      if (json.recommendedQuote) {
        setSelectedQuoteKey(
          `${json.recommendedQuote.providerConfigId}:${json.recommendedQuote.courierId}`
        );
      }
    } finally {
      setComparingRates(false);
    }
  }

  async function handleConfirmBookShipment() {
    if (!selectedOrder) return;
    const chosen = quotes.find((q) => `${q.providerConfigId}:${q.courierId}` === selectedQuoteKey);
    const defaultProv = providers.find((p) => p.isDefault && p.isEnabled) || providers.find((p) => p.isEnabled);
    const providerConfigId = chosen?.providerConfigId || defaultProv?.id;
    if (!providerConfigId) {
      setMessage("No enabled shipping provider available. Configure one in Shipping Providers tab.");
      return;
    }

    setBookingShipment(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/shipping/shipments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          providerConfigId,
          pickupAddressId: selectedPickupId || undefined,
          courierId: chosen?.courierId,
          courierName: chosen?.courierName,
          freightCharge: chosen?.freightCharge,
          weightGrams: Number(weightGrams) || 500,
          lengthCm: Number(lengthCm) || 28,
          breadthCm: Number(breadthCm) || 22,
          heightCm: Number(heightCm) || 6,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Failed to book shipment.");
        return;
      }
      const created = json.shipment;
      setShipments((prev) => [
        {
          id: created.id,
          orderNumber: selectedOrder.orderNumber,
          provider: created.provider,
          awb: created.awb,
          courierName: created.courierName,
          status: created.status,
          labelUrl: created.labelUrl,
          trackingUrl: created.trackingUrl,
          freightCharge: created.freightCharge ? Number(created.freightCharge) : null,
          createdAt: created.createdAt,
        },
        ...prev,
      ]);
      setOrdersToShip((prev) => prev.filter((o) => o.id !== selectedOrder.id));
      setQuotes([]);
      setActiveTab("shipments");
      setMessage(`Shipment booked! AWB: ${created.awb}`);
    } finally {
      setBookingShipment(false);
    }
  }

  async function handleLifecycleAction(
    shipmentId: string,
    action: "FETCH_LABEL" | "GENERATE_MANIFEST" | "REQUEST_PICKUP" | "SYNC_TRACKING" | "CANCEL" | "NDR" | "RTO"
  ) {
    setBusyId(shipmentId);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/shipping/shipments", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ shipmentId, action, ndrAction: action === "NDR" ? "REATTEMPT" : undefined }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || `${action} failed.`);
        return;
      }
      if (action === "FETCH_LABEL" && json.labelUrl) {
        setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, labelUrl: json.labelUrl } : s)));
        window.open(json.labelUrl, "_blank", "noopener,noreferrer");
      } else if (action === "GENERATE_MANIFEST" && json.manifestUrl) {
        setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, manifestUrl: json.manifestUrl } : s)));
        window.open(json.manifestUrl, "_blank", "noopener,noreferrer");
      } else if (action === "SYNC_TRACKING" && json.shipment) {
        setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, status: json.shipment.status } : s)));
      } else if (action === "CANCEL") {
        setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, status: "CANCELLED" } : s)));
      } else if (action === "RTO") {
        setShipments((prev) => prev.map((s) => (s.id === shipmentId ? { ...s, status: "RTO" } : s)));
      }
      setMessage(json.message || `${action} completed.`);
    } finally {
      setBusyId(null);
    }
  }

  const columns: DataTableColumn<ShipmentRow>[] = [
    { key: "order", label: "Order #", render: (r) => <span className="font-mono font-semibold">{r.orderNumber}</span> },
    {
      key: "awb",
      label: "AWB & Provider",
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold text-brand-primary">{r.awb ?? "Pending"}</p>
          <p className="text-[11px] text-brand-muted">{r.courierName ?? r.provider}</p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className="inline-flex rounded-full bg-brand-mint px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
          {r.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Operations",
      render: (r) =>
        canWrite ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => handleLifecycleAction(r.id, "FETCH_LABEL")}
              className="rounded-lg border border-brand-border px-2 py-1 text-[11px] font-semibold hover:bg-brand-mint"
            >
              Label
            </button>
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => handleLifecycleAction(r.id, "GENERATE_MANIFEST")}
              className="rounded-lg border border-brand-border px-2 py-1 text-[11px] font-semibold hover:bg-brand-mint"
            >
              Manifest
            </button>
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => handleLifecycleAction(r.id, "REQUEST_PICKUP")}
              className="rounded-lg border border-brand-border px-2 py-1 text-[11px] font-semibold hover:bg-brand-mint"
            >
              Pickup
            </button>
            <button
              type="button"
              disabled={busyId === r.id}
              onClick={() => handleLifecycleAction(r.id, "SYNC_TRACKING")}
              className="rounded-lg border border-brand-border px-2 py-1 text-[11px] font-semibold hover:bg-brand-mint"
            >
              Track
            </button>
            {r.status !== "CANCELLED" && r.status !== "DELIVERED" && (
              <>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleLifecycleAction(r.id, "NDR")}
                  className="rounded-lg border border-amber-200 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-50"
                >
                  NDR
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleLifecycleAction(r.id, "CANCEL")}
                  className="rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        ) : (
          <span className="text-xs text-brand-muted">Read-only</span>
        ),
    },
    {
      key: "date",
      label: "Created",
      render: (r) => <span className="text-xs">{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm font-medium text-brand-primary">
          {message}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-brand-border bg-white p-2">
        {[
          { key: "shipments", label: `Shipments (${shipments.length})`, icon: Truck },
          { key: "dispatch", label: `Rate Compare & Book (${ordersToShip.length})`, icon: PackageCheck },
          { key: "providers", label: `Shipping Providers (${providers.length})`, icon: Server },
          { key: "warehouses", label: `Pickup Warehouses (${pickups.length})`, icon: MapPin },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
                active
                  ? "bg-brand-primary text-white shadow-xs"
                  : "text-brand-text hover:bg-brand-mint hover:text-brand-primary"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Rate Comparison & Explicit Prepaid Booking */}
      {activeTab === "dispatch" && (
        <section className="space-y-5 rounded-2xl border border-brand-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-4">
            <div>
              <h2 className="font-heading text-base font-bold text-brand-primary">
                Prepaid Rate Comparison &amp; Shipment Booking
              </h2>
              <p className="text-xs text-brand-muted">
                Compares live rates across all enabled providers for verified Razorpay PAID orders only (no COD).
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Prepaid Only Enforced
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-semibold text-brand-primary">
              Paid Order Ready to Ship
              <select
                value={selectedOrderId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedOrderId(id);
                  const ord = ordersToShip.find((o) => o.id === id);
                  if (ord) setWeightGrams(String(ord.estimatedWeightGrams));
                }}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              >
                {ordersToShip.length === 0 ? (
                  <option value="">No unshipped paid orders</option>
                ) : (
                  ordersToShip.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} — ₹{o.grandTotal} ({o.destinationCity} {o.destinationPincode})
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block text-xs font-semibold text-brand-primary">
              Pickup Warehouse
              <select
                value={selectedPickupId}
                onChange={(e) => setSelectedPickupId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
              >
                {pickups.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.city} - {p.pincode})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-4 gap-2">
              <label className="block text-[11px] font-semibold text-brand-primary">
                Weight (g)
                <input
                  type="number"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-2 text-xs"
                />
              </label>
              <label className="block text-[11px] font-semibold text-brand-primary">
                L (cm)
                <input
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-2 text-xs"
                />
              </label>
              <label className="block text-[11px] font-semibold text-brand-primary">
                B (cm)
                <input
                  type="number"
                  value={breadthCm}
                  onChange={(e) => setBreadthCm(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-2 text-xs"
                />
              </label>
              <label className="block text-[11px] font-semibold text-brand-primary">
                H (cm)
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-2 text-xs"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={comparingRates || !selectedOrder || !selectedPickup || dbOffline}
              onClick={handleCompareRates}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-primary bg-white px-5 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              <span>{comparingRates ? "Checking Providers..." : "Compare Live Prepaid Rates"}</span>
            </button>

            {canWrite && selectedOrder && (
              <button
                type="button"
                disabled={bookingShipment || dbOffline}
                onClick={handleConfirmBookShipment}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-6 text-xs font-semibold text-brand-button-text disabled:opacity-50"
              >
                <Truck className="h-4 w-4" />
                <span>{bookingShipment ? "Booking AWB..." : "Confirm & Book Shipment"}</span>
              </button>
            )}
          </div>

          {rateErrors.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {rateErrors.map((err, i) => (
                <p key={i}>
                  <strong>{err.providerName}:</strong> {err.error}
                </p>
              ))}
            </div>
          )}

          {quotes.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {quotes.map((q, idx) => {
                const key = `${q.providerConfigId}:${q.courierId}`;
                const selected = selectedQuoteKey === key;
                return (
                  <label
                    key={key}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                      selected
                        ? "border-brand-primary bg-brand-mint/40"
                        : "border-brand-border hover:border-brand-primary/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="courierQuote"
                      checked={selected}
                      onChange={() => setSelectedQuoteKey(key)}
                      className="mt-1 h-4 w-4 accent-brand-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-heading text-sm font-bold text-brand-primary">
                          {q.courierName}
                        </p>
                        <span className="font-heading text-sm font-bold tracking-tight text-brand-primary tabular-nums">
                          ₹{q.freightCharge.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-brand-muted">
                        via {q.providerName} ({q.providerType})
                        {q.estimatedDeliveryDays ? ` • ${q.estimatedDeliveryDays}d EDD` : ""}
                      </p>
                      {idx === 0 && (
                        <span className="mt-1.5 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Lowest Prepaid Rate
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Shipments List & Lifecycle */}
      {activeTab === "shipments" && (
        <DataTable
          rows={shipments}
          columns={columns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search order #, AWB, or courier..."
          searchMatcher={(r, q) =>
            r.orderNumber.toLowerCase().includes(q) ||
            (r.awb ?? "").toLowerCase().includes(q) ||
            (r.courierName ?? "").toLowerCase().includes(q)
          }
        />
      )}

      {/* TAB 3: Shipping Providers Management */}
      {activeTab === "providers" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white p-5">
            <div>
              <h2 className="font-heading text-base font-bold text-brand-primary">
                Connected Shipping Providers
              </h2>
              <p className="text-xs text-brand-muted">
                Connect NimbusPost, Shiprocket, Delhivery, DTDC, Blue Dart, Xpressbees, or any Custom/OpenAPI carrier.
              </p>
            </div>
            {canWrite && (
              <button
                type="button"
                disabled={dbOffline}
                onClick={() => setProviderModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>Add Shipping Provider</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {providers.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-brand-primary">{p.name}</h3>
                      <span className="rounded-full bg-brand-mint px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                        {p.providerType}
                      </span>
                      <span className="rounded-full border border-brand-border px-2 py-0.5 text-[10px] font-mono">
                        {p.environment}
                      </span>
                      {p.isDefault && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          DEFAULT
                        </span>
                      )}
                    </div>
                    {p.lastTestMessage && (
                      <p
                        className={`mt-1.5 text-xs ${
                          p.lastTestStatus === "OK" ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {p.lastTestStatus}: {p.lastTestMessage}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.isEnabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {p.isEnabled ? "Enabled" : "Disabled"}
                  </span>
                </div>

                {canWrite && (
                  <div className="flex flex-wrap gap-2 border-t border-brand-border pt-3">
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleProviderAction(p.id, "TEST_CONNECTION")}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-brand-border px-3.5 text-xs font-semibold hover:bg-brand-mint"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Test API</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleProviderAction(p.id, "TOGGLE_ENABLED", !p.isEnabled)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-brand-border px-3.5 text-xs font-semibold hover:bg-brand-mint"
                    >
                      {p.isEnabled ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{p.isEnabled ? "Disable" : "Enable"}</span>
                    </button>
                    {!p.isDefault && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleProviderAction(p.id, "SET_DEFAULT")}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-brand-primary px-3.5 text-xs font-semibold text-brand-primary hover:bg-brand-mint"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleDeleteProvider(p.id)}
                      className="ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-full border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Pickup Warehouses */}
      {activeTab === "warehouses" && (
        <section className="rounded-2xl border border-brand-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-secondary" />
              <h2 className="font-heading text-base font-bold text-brand-primary">
                Pickup Warehouses ({pickups.length})
              </h2>
            </div>
            {canWrite && (
              <button
                type="button"
                disabled={dbOffline}
                onClick={() => setPickupModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>Add Pickup Warehouse</span>
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pickups.map((p) => (
              <div key={p.id} className="rounded-xl border border-brand-border bg-brand-bg/50 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-brand-primary">{p.label}</p>
                  {p.isDefault && (
                    <span className="rounded-full bg-brand-mint px-2.5 py-0.5 text-[10px] font-semibold text-brand-primary">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-1 text-brand-muted">
                  {p.city}, {p.state} – {p.pincode}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add Provider Modal */}
      <AdminModal
        open={providerModalOpen}
        onClose={() => setProviderModalOpen(false)}
        maxWidthClass="max-w-2xl"
        title="Connect Shipping Provider"
        subtitle="Credentials are encrypted with AES-256-GCM and never exposed to the browser."
      >
        <form onSubmit={handleCreateProvider} className="space-y-4 pb-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-brand-primary">
              Display Name *
              <input
                type="text"
                required
                value={provName}
                onChange={(e) => setProvName(e.target.value)}
                placeholder="e.g. NimbusPost Production"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Provider Type *
              <select
                value={provType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setProvType(nextType);
                  if (nextType === "NIMBUSPOST" || nextType === "SHIPROCKET") {
                    setProvAuth("TOKEN_LOGIN");
                  } else if (nextType === "DELHIVERY") {
                    setProvAuth("BEARER");
                  } else {
                    setProvAuth("API_KEY_HEADER");
                  }
                }}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              >
                <option value="NIMBUSPOST">NimbusPost</option>
                <option value="SHIPROCKET">Shiprocket</option>
                <option value="DELHIVERY">Delhivery</option>
                <option value="DTDC">DTDC</option>
                <option value="BLUEDART">Blue Dart</option>
                <option value="XPRESSBEES">Xpressbees</option>
                <option value="CUSTOM">Custom / OpenAPI REST</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Environment
              <select
                value={provEnv}
                onChange={(e) => setProvEnv(e.target.value as "PRODUCTION" | "SANDBOX")}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              >
                <option value="PRODUCTION">Production</option>
                <option value="SANDBOX">Sandbox</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-brand-primary">
              Authentication Method
              <select
                value={provAuth}
                onChange={(e) => setProvAuth(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
              >
                <option value="TOKEN_LOGIN">Email &amp; Password Login</option>
                <option value="BEARER">Bearer Token</option>
                <option value="API_KEY_HEADER">API Key Header</option>
                <option value="BASIC">Basic Auth</option>
                <option value="CUSTOM">Custom Token</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-semibold text-brand-primary">
            API Base URL {provType === "NIMBUSPOST" || provType === "SHIPROCKET" ? "(optional)" : "*"}
            <input
              type="url"
              required={provType !== "NIMBUSPOST" && provType !== "SHIPROCKET"}
              value={provBaseUrl}
              onChange={(e) => setProvBaseUrl(e.target.value)}
              placeholder={
                provType === "SHIPROCKET"
                  ? "https://apiv2.shiprocket.in/v1/external"
                  : provType === "NIMBUSPOST"
                    ? "https://api.nimbuspost.com/v1"
                    : "https://api.carrier.in/v1"
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 font-mono text-xs"
            />
          </label>

          {/* Dynamic Credential Fields Based on Auth Method */}
          {(provAuth === "TOKEN_LOGIN" || provAuth === "BASIC") && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-brand-primary">
                Account Email / Username *
                <input
                  type="text"
                  required
                  value={provEmail}
                  onChange={(e) => setProvEmail(e.target.value)}
                  placeholder="anamika.cloth@gmail.com"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-brand-primary">
                API Password *
                <input
                  type="password"
                  required
                  value={provPassword}
                  onChange={(e) => setProvPassword(e.target.value)}
                  placeholder="Enter API password"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
                />
              </label>
            </div>
          )}

          {(provAuth === "BEARER" || provAuth === "CUSTOM") && (
            <label className="block text-xs font-semibold text-brand-primary">
              Bearer / Auth Token *
              <input
                type="password"
                required
                value={provToken}
                onChange={(e) => setProvToken(e.target.value)}
                placeholder="Paste provider API token"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
              />
            </label>
          )}

          {provAuth === "API_KEY_HEADER" && (
            <label className="block text-xs font-semibold text-brand-primary">
              API Key *
              <input
                type="password"
                required
                value={provApiKey}
                onChange={(e) => setProvApiKey(e.target.value)}
                placeholder="Enter provider API key"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
              />
            </label>
          )}

          <label className="block text-xs font-semibold text-brand-primary">
            Webhook Secret (optional)
            <input
              type="password"
              value={provWebhookSecret}
              onChange={(e) => setProvWebhookSecret(e.target.value)}
              placeholder="Optional HMAC / webhook verification secret"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
            />
          </label>

          {provType !== "NIMBUSPOST" && provType !== "SHIPROCKET" && (
            <div className="space-y-2 rounded-xl border border-brand-border bg-brand-bg/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-brand-primary">
                  Custom Endpoints / OpenAPI 3.x Spec Import
                </span>
                <button
                  type="button"
                  onClick={handleImportOpenApi}
                  disabled={!openApiSpec.trim()}
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-primary px-2.5 py-1 text-[11px] font-semibold text-brand-primary disabled:opacity-50"
                >
                  <FileText className="h-3 w-3" />
                  Import OpenAPI JSON
                </button>
              </div>
              <textarea
                rows={2}
                value={openApiSpec}
                onChange={(e) => setOpenApiSpec(e.target.value)}
                placeholder="Paste OpenAPI 3.x JSON here to auto-extract endpoints..."
                className="w-full rounded-lg border border-brand-border bg-white p-2 font-mono text-[11px]"
              />
              <textarea
                rows={3}
                value={provCustomMapping}
                onChange={(e) => setProvCustomMapping(e.target.value)}
                placeholder='{"endpoints":{"rateCheck":{"method":"POST","path":"/rates"},"bookShipment":{"method":"POST","path":"/shipments"}}}'
                className="w-full rounded-lg border border-brand-border bg-white p-2 font-mono text-[11px]"
              />
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-brand-primary">
            <input
              type="checkbox"
              checked={provDefault}
              onChange={(e) => setProvDefault(e.target.checked)}
              className="h-4 w-4 accent-brand-primary"
            />
            Set as Default Shipping Provider
          </label>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setProviderModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProvider}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {savingProvider ? "Saving..." : "Save Provider"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Add Pickup Warehouse Modal */}
      <AdminModal
        open={pickupModalOpen}
        onClose={() => setPickupModalOpen(false)}
        title="Add Pickup Warehouse"
        subtitle="Configure the dispatch origin address used for rate checks and AWB booking."
      >
        <form onSubmit={handleAddPickup} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Warehouse Label (e.g. Main Store)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              required
              placeholder="Contact Name"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              required
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              required
              placeholder="Address Line 1"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              required
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              required
              placeholder="State"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
          </div>
          <input
            required
            placeholder="Pincode"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
          />
          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setPickupModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPickup}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {savingPickup ? "Saving..." : "Save Warehouse"}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
