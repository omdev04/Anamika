"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gstin: string | null;
}

export interface AccountOrderSummary {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  grandTotal: number;
  itemCount: number;
  createdAt: string;
  hasInvoice: boolean;
}

export interface AccountAddress {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

export interface AccountWishlistItem {
  id: string;
  variantId: string;
  sku: string;
  variantTitle: string;
  price: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  inStock: boolean;
}

interface AccountClientProps {
  initialProfile: AccountProfile;
  initialOrders: AccountOrderSummary[];
  initialAddresses: AccountAddress[];
  initialWishlist: AccountWishlistItem[];
}

type TabKey = "orders" | "profile" | "addresses" | "wishlist";

const ORDER_STATUS_BADGE: Record<string, string> = {
  CONFIRMED: "bg-brand-mint text-brand-secondary",
  PROCESSING: "bg-amber-50 text-amber-800 border border-amber-200",
  READY_TO_SHIP: "bg-sky-50 text-sky-800 border border-sky-200",
  SHIPPED: "bg-indigo-50 text-indigo-800 border border-indigo-200",
  DELIVERED: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  CANCELLATION_REQUESTED: "bg-orange-50 text-orange-800 border border-orange-200",
  CANCELLED: "bg-rose-50 text-rose-800 border border-rose-200",
};

export function AccountClient({
  initialProfile,
  initialOrders,
  initialAddresses,
  initialWishlist,
}: AccountClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("orders");
  const [signingOut, setSigningOut] = useState(false);

  // Profile state
  const [profile, setProfile] = useState(initialProfile);
  const [profileName, setProfileName] = useState(initialProfile.name);
  const [profilePhone, setProfilePhone] = useState(initialProfile.phone ?? "");
  const [profileGstin, setProfileGstin] = useState(initialProfile.gstin ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Addresses state
  const [addresses, setAddresses] = useState(initialAddresses);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    fullName: initialProfile.name,
    phone: initialProfile.phone ?? "",
    addressLine1: "",
    addressLine2: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: initialAddresses.length === 0,
  });
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);

  // Wishlist state
  const [wishlist, setWishlist] = useState(initialWishlist);
  const [removingVariantId, setRemovingVariantId] = useState<string | null>(null);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/account/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileFeedback(null);
    setProfileSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName.trim(),
          phone: profilePhone.trim() || null,
          gstin: profileGstin.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        profile?: AccountProfile;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.profile) {
        setProfileFeedback({
          type: "error",
          text: json.error || "Unable to update profile.",
        });
        return;
      }
      setProfile(json.profile);
      setProfileFeedback({
        type: "success",
        text: json.message || "Profile saved.",
      });
    } catch {
      setProfileFeedback({
        type: "error",
        text: "Network error while saving profile.",
      });
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleAddAddress(e: FormEvent) {
    e.preventDefault();
    setAddrError(null);
    setAddrSaving(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addrForm),
      });
      const json = (await res.json()) as {
        address?: AccountAddress;
        error?: string;
      };
      if (!res.ok || !json.address) {
        setAddrError(json.error || "Unable to save address.");
        return;
      }

      const saved = json.address;
      setAddresses((prev) => {
        const cleaned = saved.isDefault
          ? prev.map((a) => ({ ...a, isDefault: false }))
          : prev;
        return [saved, ...cleaned];
      });
      setShowAddAddress(false);
      setAddrForm({
        fullName: profile.name,
        phone: profile.phone ?? "",
        addressLine1: "",
        addressLine2: "",
        landmark: "",
        city: "",
        state: "",
        pincode: "",
        isDefault: false,
      });
    } catch {
      setAddrError("Network error while saving address.");
    } finally {
      setAddrSaving(false);
    }
  }

  async function handleSetDefaultAddress(id: string) {
    setAddrError(null);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isDefault: true }),
      });
      if (!res.ok) return;
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === id }))
      );
    } catch {
      setAddrError("Unable to update default address.");
    }
  }

  async function handleDeleteAddress(id: string) {
    setAddrError(null);
    try {
      const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch {
      setAddrError("Unable to delete address.");
    }
  }

  async function handleRemoveWishlist(variantId: string) {
    setRemovingVariantId(variantId);
    try {
      const res = await fetch(
        `/api/account/wishlist?variantId=${encodeURIComponent(variantId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setWishlist((prev) => prev.filter((w) => w.variantId !== variantId));
      }
    } finally {
      setRemovingVariantId(null);
    }
  }

  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: "orders", label: "Orders", count: initialOrders.length },
    { key: "profile", label: "Profile" },
    { key: "addresses", label: "Addresses", count: addresses.length },
    { key: "wishlist", label: "Wishlist", count: wishlist.length },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-4 border-b border-brand-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="rounded-full bg-brand-mint px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-brand-secondary">
            My Account
          </span>
          <h1 className="mt-2 truncate font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
            Welcome, {profile.name}
          </h1>
          <p className="mt-1 truncate text-sm text-brand-muted">{profile.email}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-brand-border bg-white px-5 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>

      {/* Responsive Tab Bar */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 font-heading text-xs font-semibold transition ${
                isActive
                  ? "bg-brand-primary text-white"
                  : "border border-brand-border bg-white text-brand-primary hover:border-brand-primary"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-brand-mint text-brand-primary"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {activeTab === "orders" && (
        <section className="mt-6 space-y-4">
          {initialOrders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center">
              <Package
                className="mx-auto h-10 w-10 text-brand-secondary"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-heading text-lg font-bold text-brand-primary">
                No Orders Yet
              </h2>
              <p className="mt-1 text-sm text-brand-muted">
                When you place an order, it will appear here with live tracking and GST invoices.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
              >
                Browse Apparel
              </Link>
            </div>
          ) : (
            initialOrders.map((order) => {
              const badgeClass =
                ORDER_STATUS_BADGE[order.orderStatus] ??
                "bg-slate-100 text-slate-700";
              return (
                <article
                  key={order.id}
                  className="flex flex-col gap-4 rounded-2xl border border-brand-border bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/account/orders/${order.orderNumber}`}
                        className="font-mono text-base font-bold text-brand-primary hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <span
                        className={`rounded-full px-3 py-0.5 font-heading text-[11px] font-semibold uppercase tracking-wider ${badgeClass}`}
                      >
                        {order.orderStatus.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-brand-muted">
                      Placed on{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      · {order.itemCount} {order.itemCount === 1 ? "item" : "items"} ·{" "}
                      {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span className="mr-2 font-heading text-base font-bold tabular-nums text-brand-primary">
                      {formatInr(order.grandTotal)}
                    </span>
                    <Link
                      href={`/account/orders/${order.orderNumber}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-4 font-heading text-xs font-semibold text-brand-button-text"
                    >
                      View Details
                    </Link>
                    {(order.hasInvoice ||
                      order.paymentStatus === "PAID" ||
                      order.orderStatus === "CONFIRMED" ||
                      order.orderStatus === "DELIVERED") && (
                      <a
                        href={`/api/orders/${encodeURIComponent(order.orderNumber)}/invoice`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-brand-border px-4 font-heading text-xs font-semibold text-brand-primary hover:border-brand-primary"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Invoice</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <section className="mt-6 max-w-xl rounded-3xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-brand-secondary" aria-hidden="true" />
            <h2 className="font-heading text-lg font-bold text-brand-primary">
              Profile &amp; GST Details
            </h2>
          </div>

          {profileFeedback && (
            <div
              role="status"
              className={`mt-4 rounded-2xl px-4 py-3 text-xs font-medium ${
                profileFeedback.type === "success"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {profileFeedback.text}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="prof-name"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm text-brand-text outline-none focus:border-brand-secondary"
              />
            </div>

            <div>
              <label
                htmlFor="prof-email"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={profile.email}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg/50 px-3.5 text-sm text-brand-muted"
              />
            </div>

            <div>
              <label
                htmlFor="prof-phone"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                Mobile Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 text-sm text-brand-text outline-none focus:border-brand-secondary"
              />
            </div>

            <div>
              <label
                htmlFor="prof-gstin"
                className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-primary"
              >
                GSTIN (Optional, for Institutional Invoices)
              </label>
              <input
                id="prof-gstin"
                type="text"
                maxLength={15}
                value={profileGstin}
                onChange={(e) => setProfileGstin(e.target.value.toUpperCase())}
                placeholder="27AABCU9603R1ZM"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border px-3.5 font-mono text-sm uppercase text-brand-text outline-none focus:border-brand-secondary"
              />
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-60"
            >
              {profileSaving && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{profileSaving ? "Saving..." : "Save Profile"}</span>
            </button>
          </form>
        </section>
      )}

      {/* Addresses Tab */}
      {activeTab === "addresses" && (
        <section className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-brand-primary">
              Saved Delivery Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{showAddAddress ? "Cancel" : "Add New Address"}</span>
            </button>
          </div>

          {addrError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
            >
              {addrError}
            </div>
          )}

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6"
            >
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
                New Delivery Address
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="addr-name"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    Recipient Full Name
                  </label>
                  <input
                    id="addr-name"
                    type="text"
                    required
                    value={addrForm.fullName}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, fullName: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-phone"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    Phone Number
                  </label>
                  <input
                    id="addr-phone"
                    type="tel"
                    required
                    value={addrForm.phone}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="addr-line1"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    Address Line 1
                  </label>
                  <input
                    id="addr-line1"
                    type="text"
                    required
                    value={addrForm.addressLine1}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, addressLine1: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-line2"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    Address Line 2 (Optional)
                  </label>
                  <input
                    id="addr-line2"
                    type="text"
                    value={addrForm.addressLine2}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, addressLine2: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-landmark"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    Landmark (Optional)
                  </label>
                  <input
                    id="addr-landmark"
                    type="text"
                    value={addrForm.landmark}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, landmark: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-city"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    City
                  </label>
                  <input
                    id="addr-city"
                    type="text"
                    required
                    value={addrForm.city}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, city: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-state"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    State
                  </label>
                  <input
                    id="addr-state"
                    type="text"
                    required
                    value={addrForm.state}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, state: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="addr-pincode"
                    className="block font-heading text-xs font-semibold text-brand-primary"
                  >
                    6-Digit Pincode
                  </label>
                  <input
                    id="addr-pincode"
                    type="text"
                    required
                    pattern="\d{6}"
                    maxLength={6}
                    value={addrForm.pincode}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, pincode: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 font-mono text-sm"
                  />
                </div>
                <label className="flex min-h-[44px] items-center gap-2.5 text-sm text-brand-text sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    onChange={(e) =>
                      setAddrForm((f) => ({ ...f, isDefault: e.target.checked }))
                    }
                    className="h-5 w-5 rounded border-brand-border accent-brand-primary"
                  />
                  <span>Set as default delivery address</span>
                </label>
              </div>
              <div className="mt-5">
                <button
                  type="submit"
                  disabled={addrSaving}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
                >
                  {addrSaving ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center">
              <MapPin
                className="mx-auto h-10 w-10 text-brand-secondary"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm text-brand-muted">
                No saved addresses yet. Add one for faster checkout.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {addresses.map((addr) => (
                <article
                  key={addr.id}
                  className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-5"
                >
                  <div className="space-y-1 text-sm text-brand-text">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading font-bold text-brand-primary">
                        {addr.fullName}
                      </p>
                      {addr.isDefault && (
                        <span className="rounded-full bg-brand-mint px-2.5 py-0.5 font-heading text-[11px] font-semibold text-brand-secondary">
                          Default
                        </span>
                      )}
                    </div>
                    <p>{addr.addressLine1}</p>
                    {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                    {addr.landmark && (
                      <p className="text-xs text-brand-muted">
                        Landmark: {addr.landmark}
                      </p>
                    )}
                    <p>
                      {addr.city}, {addr.state} -{" "}
                      <span className="font-mono">{addr.pincode}</span>
                    </p>
                    <p className="pt-1 text-xs text-brand-muted">
                      Phone: {addr.phone}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-border pt-3">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="inline-flex min-h-[44px] items-center rounded-full border border-brand-border px-4 font-heading text-xs font-semibold text-brand-primary hover:border-brand-primary"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-rose-200 px-4 font-heading text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Wishlist Tab */}
      {activeTab === "wishlist" && (
        <section className="mt-6">
          {wishlist.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center">
              <Heart
                className="mx-auto h-10 w-10 text-brand-secondary"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-heading text-lg font-bold text-brand-primary">
                Your Wishlist Is Empty
              </h2>
              <p className="mt-1 text-sm text-brand-muted">
                Save medical aprons, OT scrubs, and name plates for quick reordering.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand-primary-button px-6 font-heading text-xs font-semibold text-brand-button-text"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {wishlist.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-4"
                >
                  <div>
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="font-heading text-base font-bold text-brand-primary hover:underline"
                    >
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-xs text-brand-muted">
                      {item.variantTitle} · <span className="font-mono">{item.sku}</span>
                    </p>
                    <p className="mt-2 font-heading text-sm font-bold tabular-nums text-brand-primary">
                      {formatInr(item.price)}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-brand-primary-button px-4 font-heading text-xs font-semibold text-brand-button-text"
                    >
                      View Product
                    </Link>
                    <button
                      type="button"
                      disabled={removingVariantId === item.variantId}
                      onClick={() => handleRemoveWishlist(item.variantId)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-brand-border px-4 font-heading text-xs font-semibold text-brand-muted hover:border-rose-300 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
