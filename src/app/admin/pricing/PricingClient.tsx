"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface CouponRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  usedCount: number;
  status: string;
}

export interface PriceRuleRow {
  id: string;
  name: string;
  minQuantity: number;
  discountType: string;
  discountValue: number;
  isActive: boolean;
}

export function PricingClient({
  initialCoupons,
  initialRules,
  canWrite,
  dbOffline,
}: {
  initialCoupons: CouponRow[];
  initialRules: PriceRuleRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [coupons, setCoupons] = useState(initialCoupons);
  const [rules] = useState(initialRules);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/pricing", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "COUPON",
        code,
        discountType,
        discountValue: Number(discountValue),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to create coupon");
      return;
    }
    setCoupons((prev) => [
      {
        id: json.coupon.id,
        code: json.coupon.code,
        discountType: json.coupon.discountType,
        discountValue: Number(json.coupon.discountValue),
        usedCount: json.coupon.usedCount ?? 0,
        status: json.coupon.status,
      },
      ...prev,
    ]);
    setCode("");
    setMessage(`Coupon ${json.coupon.code} created.`);
  }

  const couponCols: DataTableColumn<CouponRow>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono font-bold">{r.code}</span> },
    {
      key: "discount",
      label: "Discount",
      render: (r) => (
        <span>
          {r.discountType === "PERCENTAGE" ? `${r.discountValue}%` : `INR ${r.discountValue}`}
        </span>
      ),
    },
    { key: "used", label: "Used", align: "right", render: (r) => <span>{r.usedCount}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status}</span> },
  ];

  const ruleCols: DataTableColumn<PriceRuleRow>[] = [
    { key: "name", label: "Rule Name", render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: "minQty", label: "Min Qty", align: "right", render: (r) => <span>{r.minQuantity}</span> },
    {
      key: "discount",
      label: "Discount",
      render: (r) => (
        <span>
          {r.discountType === "PERCENTAGE" ? `${r.discountValue}%` : `INR ${r.discountValue}`}
        </span>
      ),
    },
    {
      key: "active",
      label: "State",
      render: (r) => <span>{r.isActive ? "Active" : "Paused"}</span>,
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
          onSubmit={handleCreateCoupon}
          className="rounded-2xl border border-brand-border bg-white p-5"
        >
          <h2 className="font-heading text-base font-bold text-brand-primary">Create Coupon</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="DOCTOR10"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 font-mono text-sm uppercase"
            />
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_AMOUNT")}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-3 text-sm"
            >
              <option value="PERCENTAGE">PERCENTAGE</option>
              <option value="FIXED_AMOUNT">FIXED_AMOUNT</option>
            </select>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <button
              type="submit"
              disabled={dbOffline}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add Coupon
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="font-heading text-base font-bold text-brand-primary">Promo Coupons</h2>
        <DataTable
          rows={coupons}
          columns={couponCols}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search coupons..."
          searchMatcher={(r, q) => r.code.toLowerCase().includes(q)}
          emptyMessage="No coupons configured."
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-base font-bold text-brand-primary">Bulk Price Rules</h2>
        <DataTable
          rows={rules}
          columns={ruleCols}
          getRowKey={(r) => r.id}
          emptyMessage="No bulk price rules configured."
        />
      </section>
    </div>
  );
}
