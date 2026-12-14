"use client";

import { useState, type FormEvent } from "react";
import { PauseCircle, PlayCircle, Plus } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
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
  const [rules, setRules] = useState(initialRules);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderAmount, setMinOrderAmount] = useState("");

  const [ruleName, setRuleName] = useState("");
  const [ruleMinQty, setRuleMinQty] = useState("15");
  const [ruleDiscountType, setRuleDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [ruleDiscountValue, setRuleDiscountValue] = useState("10");

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "COUPON",
          code,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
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
      setMinOrderAmount("");
      setCouponModalOpen(false);
      setMessage(`Coupon ${json.coupon.code} created.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRule(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "PRICE_RULE",
          name: ruleName,
          minQuantity: Number(ruleMinQty),
          discountType: ruleDiscountType,
          discountValue: Number(ruleDiscountValue),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Failed to create bulk rule");
        return;
      }
      setRules((prev) => [
        {
          id: json.priceRule.id,
          name: json.priceRule.name,
          minQuantity: json.priceRule.minQuantity,
          discountType: json.priceRule.discountType,
          discountValue: Number(json.priceRule.discountValue),
          isActive: json.priceRule.isActive,
        },
        ...prev,
      ]);
      setRuleName("");
      setRuleModalOpen(false);
      setMessage(`Bulk price rule "${json.priceRule.name}" created.`);
    } finally {
      setSaving(false);
    }
  }

  async function toggleCouponStatus(row: CouponRow) {
    const nextStatus = row.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch("/api/admin/pricing", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "COUPON", id: row.id, status: nextStatus }),
    });
    if (!res.ok) return;
    setCoupons((prev) => prev.map((c) => (c.id === row.id ? { ...c, status: nextStatus } : c)));
    setMessage(`Coupon ${row.code} is now ${nextStatus === "PUBLISHED" ? "Active" : "Paused"}.`);
  }

  async function toggleRuleState(row: PriceRuleRow) {
    const nextActive = !row.isActive;
    const res = await fetch("/api/admin/pricing", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "PRICE_RULE", id: row.id, isActive: nextActive }),
    });
    if (!res.ok) return;
    setRules((prev) => prev.map((r) => (r.id === row.id ? { ...r, isActive: nextActive } : r)));
    setMessage(`Rule "${row.name}" is now ${nextActive ? "Active" : "Paused"}.`);
  }

  const couponCols: DataTableColumn<CouponRow>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono font-bold">{r.code}</span> },
    {
      key: "discount",
      label: "Discount",
      render: (r) => (
        <span>
          {r.discountType === "PERCENTAGE" ? `${r.discountValue}%` : `₹${r.discountValue}`}
        </span>
      ),
    },
    { key: "used", label: "Used", align: "right", render: (r) => <span>{r.usedCount}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status === "PUBLISHED" ? "Active" : "Paused"}</span> },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (r) =>
        canWrite ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => toggleCouponStatus(r)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
          >
            {r.status === "PUBLISHED" ? (
              <>
                <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Activate
              </>
            )}
          </button>
        ) : null,
    },
  ];

  const ruleCols: DataTableColumn<PriceRuleRow>[] = [
    { key: "name", label: "Rule Name", render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: "minQty", label: "Min Qty", align: "right", render: (r) => <span>{r.minQuantity}</span> },
    {
      key: "discount",
      label: "Discount",
      render: (r) => (
        <span>
          {r.discountType === "PERCENTAGE" ? `${r.discountValue}%` : `₹${r.discountValue}`}
        </span>
      ),
    },
    {
      key: "active",
      label: "State",
      render: (r) => <span>{r.isActive ? "Active" : "Paused"}</span>,
    },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (r) =>
        canWrite ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => toggleRuleState(r)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
          >
            {r.isActive ? "Pause" : "Activate"}
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm font-medium text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Create promo coupons for checkout or bulk quantity discount rules.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => setCouponModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Coupon
            </button>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => setRuleModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-primary bg-white px-4 text-sm font-semibold text-brand-primary transition hover:bg-brand-mint disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Bulk Rule
            </button>
          </div>
        </div>
      )}

      <AdminModal
        open={couponModalOpen}
        onClose={() => setCouponModalOpen(false)}
        title="Create Promo Coupon"
        subtitle="Customers can apply this code during checkout."
      >
        <form onSubmit={handleCreateCoupon} className="space-y-4">
          <div>
            <label htmlFor="coupon-code" className="block text-sm font-semibold text-brand-primary">
              Coupon Code *
            </label>
            <input
              id="coupon-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. DOCTOR10"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 font-mono text-sm uppercase focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="coupon-type" className="block text-sm font-semibold text-brand-primary">
                Discount Type *
              </label>
              <select
                id="coupon-type"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_AMOUNT")}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Flat Amount (INR)</option>
              </select>
            </div>

            <div>
              <label htmlFor="coupon-val" className="block text-sm font-semibold text-brand-primary">
                Discount Value *
              </label>
              <input
                id="coupon-val"
                type="number"
                min="1"
                step="0.01"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="coupon-min" className="block text-sm font-semibold text-brand-primary">
              Minimum Order Amount (INR, optional)
            </label>
            <input
              id="coupon-min"
              type="number"
              min="0"
              step="1"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              placeholder="Leave blank for no minimum"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setCouponModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Coupon"}
            </button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title="Create Bulk Price Rule"
        subtitle="Automatic discount when ordering higher quantities."
      >
        <form onSubmit={handleCreateRule} className="space-y-4">
          <div>
            <label htmlFor="rule-name" className="block text-sm font-semibold text-brand-primary">
              Rule Name *
            </label>
            <input
              id="rule-name"
              type="text"
              required
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="e.g. Hospital Batch 15+ Discount"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="rule-min-qty" className="block text-sm font-semibold text-brand-primary">
                Min Qty *
              </label>
              <input
                id="rule-min-qty"
                type="number"
                min="1"
                required
                value={ruleMinQty}
                onChange={(e) => setRuleMinQty(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="rule-type" className="block text-sm font-semibold text-brand-primary">
                Type *
              </label>
              <select
                id="rule-type"
                value={ruleDiscountType}
                onChange={(e) => setRuleDiscountType(e.target.value as "PERCENTAGE" | "FIXED_AMOUNT")}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              >
                <option value="PERCENTAGE">Percentage</option>
                <option value="FIXED_AMOUNT">Fixed (INR)</option>
              </select>
            </div>

            <div>
              <label htmlFor="rule-val" className="block text-sm font-semibold text-brand-primary">
                Value *
              </label>
              <input
                id="rule-val"
                type="number"
                min="1"
                step="0.01"
                required
                value={ruleDiscountValue}
                onChange={(e) => setRuleDiscountValue(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setRuleModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Rule"}
            </button>
          </div>
        </form>
      </AdminModal>

      <div className="space-y-3">
        <h2 className="font-heading text-base font-bold text-brand-primary">Promo Coupons</h2>
        <DataTable
          rows={coupons}
          columns={couponCols}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search coupons..."
          searchMatcher={(r, q) => r.code.toLowerCase().includes(q)}
          emptyMessage="No coupons configured."
        />
      </div>

      <div className="space-y-3">
        <h2 className="font-heading text-base font-bold text-brand-primary">Bulk Price Rules</h2>
        <DataTable
          rows={rules}
          columns={ruleCols}
          getRowKey={(r) => r.id}
          emptyMessage="No bulk price rules configured."
        />
      </div>
    </div>
  );
}
