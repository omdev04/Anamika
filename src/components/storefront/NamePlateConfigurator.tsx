"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { notifyCartUpdated } from "@/lib/cart-events";
import {
  AlertTriangle,
  Check,
  CreditCard,
  Layers,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { formatInr } from "@/components/storefront/ProductCard";
import {
  NamePlateValidationError,
  calculateNamePlatePrice,
  getNamePlateCategoryMapping,
  validateNamePlateInput,
  type NamePlateConfig,
  type NamePlatePriceBreakdown,
} from "@/modules/catalogue/nameplate-core";

interface NamePlateConfiguratorProps {
  config: NamePlateConfig;
  whatsappNumber?: string;
}

interface VerifiedQuoteResponse {
  input: {
    category: string;
    printedName: string;
    designation?: string;
    material: string;
    fitting: string;
    glassShield: boolean;
  };
  quantity: number;
  breakdown: NamePlatePriceBreakdown & {
    plateTextHex: string;
    lineTotal: number;
  };
  constraints: {
    codAllowed: boolean;
    stockTracking: boolean;
    prepaidOnly: boolean;
  };
}

const MATERIAL_DESCRIPTIONS: Record<string, string> = {
  "Brass Coated": "Premium metallic sheen & durability",
  Acrylic: "Lightweight matte-finish clinical plate",
  "Acrylic Coated": "Glossy protective laminated finish",
};

export function NamePlateConfigurator({
  config,
  whatsappNumber = "919876543210",
}: NamePlateConfiguratorProps) {
  const defaultCategory = config.categories[0]?.category ?? "Doctor";
  const materialKeys = Object.keys(config.materials);
  const fittingKeys = Object.keys(config.fittings);

  const [category, setCategory] = useState<string>(defaultCategory);
  const [printedName, setPrintedName] = useState<string>("");
  const [designation, setDesignation] = useState<string>("");
  const [material, setMaterial] = useState<string>(
    materialKeys.includes("Brass Coated") ? "Brass Coated" : materialKeys[0] ?? "Acrylic"
  );
  const [fitting, setFitting] = useState<string>(
    fittingKeys.includes("Safety Pin") ? "Safety Pin" : fittingKeys[0] ?? "Safety Pin"
  );
  const [glassShield, setGlassShield] = useState<boolean>(false);
  const [quantity, setQuantity] = useState<number>(1);

  const router = useRouter();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [addingToCart, setAddingToCart] = useState<boolean>(false);
  const [verifiedQuote, setVerifiedQuote] = useState<VerifiedQuoteResponse | null>(null);

  const activeMapping = useMemo(
    () => getNamePlateCategoryMapping(category, config) ?? config.categories[0],
    [category, config]
  );

  const livePricing = useMemo(() => {
    const basePrice = config.materials[material] ?? 0;
    const fittingSurcharge = config.fittings[fitting] ?? 0;
    const glassSurcharge = glassShield ? config.glassShieldSurcharge : 0;
    const unitPrice = Math.round((basePrice + fittingSurcharge + glassSurcharge) * 100) / 100;
    return {
      basePrice,
      fittingSurcharge,
      glassSurcharge,
      unitPrice,
      lineTotal: Math.round(unitPrice * quantity * 100) / 100,
      plateColour: activeMapping?.colourName ?? "Black",
      plateColourHex: activeMapping?.colourHex ?? "#111827",
      plateTextHex: activeMapping?.textHex ?? "#FFFFFF",
    };
  }, [activeMapping, config, fitting, glassShield, material, quantity]);

  const clearQuoteState = () => {
    if (verifiedQuote) setVerifiedQuote(null);
    if (validationError) setValidationError(null);
  };

  const handleVerifyQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setVerifiedQuote(null);

    try {
      validateNamePlateInput(
        {
          category,
          printedName,
          designation,
          material,
          fitting,
          glassShield,
        },
        config
      );
      calculateNamePlatePrice(
        {
          category,
          printedName,
          designation,
          material,
          fitting,
          glassShield,
        },
        config
      );
    } catch (err) {
      if (err instanceof NamePlateValidationError) {
        setValidationError(err.message);
      } else {
        setValidationError("Please check your name plate details.");
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/name-plates/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          printedName,
          designation,
          material,
          fitting,
          glassShield,
          quantity,
        }),
      });

      const data = (await res.json()) as VerifiedQuoteResponse & { error?: string };
      if (!res.ok) {
        setValidationError(data.error ?? "Unable to verify name plate quote.");
        return;
      }

      setVerifiedQuote(data);
    } catch {
      setValidationError("Network error while verifying quote. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddNamePlateToCart = async () => {
    setValidationError(null);
    try {
      validateNamePlateInput(
        {
          category,
          printedName,
          designation,
          material,
          fitting,
          glassShield,
        },
        config
      );
    } catch (err) {
      if (err instanceof NamePlateValidationError) {
        setValidationError(err.message);
      } else {
        setValidationError("Please check your name plate details.");
      }
      return;
    }

    setAddingToCart(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity,
          namePlate: {
            category,
            printedName,
            designation,
            material,
            fitting,
            glassShield,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setValidationError(data.error ?? "Unable to add Name Plate to cart.");
        return;
      }
      notifyCartUpdated(data);
      router.refresh();
      router.push("/cart");
    } catch {
      setValidationError("Network error while adding Name Plate to cart.");
    } finally {
      setAddingToCart(false);
    }
  };

  const whatsappDigits = whatsappNumber.replace(/\D/g, "") || "919876543210";
  const displayBreakdown = verifiedQuote?.breakdown ?? livePricing;
  const whatsappText = `Hello! I would like to order a Custom Name Plate (Prepaid):
- Category: ${category} (${displayBreakdown.plateColour})
- Name: ${printedName.trim() || "[Enter Name]"}
${designation.trim() ? `- Designation: ${designation.trim()}\n` : ""}- Material: ${material}
- Fitting: ${fitting}
- Glass Shield: ${glassShield ? "Yes" : "No"}
- Quantity: ${quantity}
- Total: ${formatInr(displayBreakdown.lineTotal)}`;

  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappText)}`;

  const isLightPlate =
    livePricing.plateColourHex.toUpperCase() === "#FFFFFF" ||
    livePricing.plateTextHex.toUpperCase() !== "#FFFFFF";

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Live Preview Stage */}
      <section aria-label="Live Name Plate Preview" className="lg:sticky lg:top-24 lg:col-span-5">
        <div className="rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Live Badge Preview
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3 py-1 font-heading text-[11px] font-semibold text-brand-primary">
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/20"
                style={{ backgroundColor: livePricing.plateColourHex }}
                aria-hidden="true"
              />
              {livePricing.plateColour}
            </span>
          </div>

          {/* Preview Canvas */}
          <div className="mt-4 flex min-h-[210px] items-center justify-center rounded-2xl border border-brand-border bg-slate-100/80 p-4 sm:p-6">
            <div
              data-testid="nameplate-preview-card"
              className={`relative w-full max-w-[320px] overflow-hidden rounded-xl px-5 py-6 text-center shadow-lg transition-colors duration-200 ${
                isLightPlate ? "border border-slate-300" : "border border-white/20"
              }`}
              style={{
                backgroundColor: livePricing.plateColourHex,
                color: livePricing.plateTextHex,
              }}
            >
              {/* Brass Coated subtle top-bottom rim accent */}
              {material === "Brass Coated" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 rounded-lg border-2 border-amber-300/75"
                />
              )}

              {/* Glass Shield glossy diagonal highlight */}
              {glassShield && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-white/10"
                />
              )}

              <p className="relative break-words font-heading text-lg font-bold tracking-wide sm:text-xl">
                {printedName.trim() || "Dr. Anamika Sharma"}
              </p>

              {(designation.trim() || !printedName.trim()) && (
                <p
                  className="relative mt-1 break-words text-xs font-medium tracking-wide opacity-90 sm:text-sm"
                  style={{ color: livePricing.plateTextHex }}
                >
                  {designation.trim() || (printedName.trim() ? "" : "Dept. of General Medicine")}
                </p>
              )}

              <div className="relative mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-85">
                <span>{category}</span>
                <span aria-hidden="true">•</span>
                <span>{material}</span>
                {glassShield && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span>Glass Shield</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Selected Specification Pills */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-brand-border bg-brand-bg p-3">
              <dt className="font-heading text-[11px] font-semibold uppercase text-brand-muted">
                Category Colour
              </dt>
              <dd className="mt-0.5 font-heading font-bold text-brand-primary">
                {category} ({livePricing.plateColour})
              </dd>
            </div>
            <div className="rounded-xl border border-brand-border bg-brand-bg p-3">
              <dt className="font-heading text-[11px] font-semibold uppercase text-brand-muted">
                Fitting &amp; Shield
              </dt>
              <dd className="mt-0.5 font-heading font-bold text-brand-primary">
                {fitting} {glassShield ? "+ Glass" : ""}
              </dd>
            </div>
          </dl>

          {/* Policy & Prepaid Constraints */}
          <div className="mt-4 space-y-2.5">
            <div className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-brand-mint/50 p-3 text-xs text-brand-primary">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" aria-hidden="true" />
              <div>
                <p className="font-heading font-bold">Prepaid Only (COD Disabled)</p>
                <p className="mt-0.5 text-brand-muted">
                  Made-to-order personalised name plates require online payment. No stock limit.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-brand-primary">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p>
                No replacement or return on personalised name plates. Please verify spelling and
                category colour carefully.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Configuration Form & Surcharge Calculator */}
      <form
        onSubmit={handleVerifyQuote}
        noValidate
        className="space-y-6 rounded-3xl border border-brand-border bg-white p-5 shadow-sm sm:p-7 lg:col-span-7"
      >
        {/* 1. Category / Role Mapping */}
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              1. Select Role / Category (Auto-maps Colour)
            </label>
            <span className="font-mono text-xs text-brand-secondary">
              {livePricing.plateColour} ({livePricing.plateColourHex})
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {config.categories.map((entry) => {
              const selected = category === entry.category;
              return (
                <button
                  key={entry.category}
                  type="button"
                  onClick={() => {
                    setCategory(entry.category);
                    clearQuoteState();
                  }}
                  aria-pressed={selected}
                  className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    selected
                      ? "border-brand-primary bg-brand-primary text-white shadow-sm"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                  }`}
                >
                  <span
                    className={`h-4 w-4 shrink-0 rounded-full border ${
                      selected ? "border-white/70" : "border-black/20"
                    }`}
                    style={{ backgroundColor: entry.colourHex }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-heading text-xs font-bold">
                      {entry.category}
                    </span>
                    <span
                      className={`block truncate text-[11px] ${
                        selected ? "text-white/80" : "text-brand-muted"
                      }`}
                    >
                      {entry.colourName}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Printed Text Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="nameplate-printed-name"
                className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary"
              >
                2. Printed Name <span className="text-red-600">*</span>
              </label>
              <span className="font-mono text-[11px] text-brand-muted">
                {printedName.length}/{config.maxNameLength}
              </span>
            </div>
            <input
              id="nameplate-printed-name"
              type="text"
              required
              maxLength={config.maxNameLength}
              value={printedName}
              onChange={(e) => {
                setPrintedName(e.target.value);
                clearQuoteState();
              }}
              placeholder="e.g. Dr. Anamika Sharma"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="nameplate-designation"
                className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary"
              >
                Designation / Dept (Optional)
              </label>
              <span className="font-mono text-[11px] text-brand-muted">
                {designation.length}/{config.maxDesignationLength}
              </span>
            </div>
            <input
              id="nameplate-designation"
              type="text"
              maxLength={config.maxDesignationLength}
              value={designation}
              onChange={(e) => {
                setDesignation(e.target.value);
                clearQuoteState();
              }}
              placeholder="e.g. Dept. of Pediatrics"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3.5 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
            />
          </div>
        </div>

        {/* 3. Material */}
        <div>
          <label className="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
            <Layers className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
            3. Plate Material
          </label>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {Object.entries(config.materials).map(([matName, price]) => {
              const selected = material === matName;
              return (
                <button
                  key={matName}
                  type="button"
                  onClick={() => {
                    setMaterial(matName);
                    clearQuoteState();
                  }}
                  aria-pressed={selected}
                  className={`flex min-h-[44px] flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? "border-brand-primary bg-brand-mint/50 ring-1 ring-brand-primary"
                      : "border-brand-border bg-white hover:border-brand-primary"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-brand-primary">
                      {matName}
                    </span>
                    <span className="font-mono text-sm font-bold text-brand-secondary">
                      {formatInr(price)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-brand-muted">
                    {MATERIAL_DESCRIPTIONS[matName] ?? "Clinical-grade finish"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Fitting & 5. Glass Shield */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              4. Back Fitting
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {Object.entries(config.fittings).map(([fitName, surcharge]) => {
                const selected = fitting === fitName;
                return (
                  <button
                    key={fitName}
                    type="button"
                    onClick={() => {
                      setFitting(fitName);
                      clearQuoteState();
                    }}
                    aria-pressed={selected}
                    className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition ${
                      selected
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                    }`}
                  >
                    <span className="font-heading text-xs font-bold">{fitName}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        selected ? "text-white/85" : "text-brand-muted"
                      }`}
                    >
                      {surcharge === 0 ? "Included (₹0)" : `+${formatInr(surcharge)}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              <Shield className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
              5. Glass Shield
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { label: "No Shield", value: false, sub: "Included (₹0)" },
                {
                  label: "Glass Shield",
                  value: true,
                  sub: `+${formatInr(config.glassShieldSurcharge)}`,
                },
              ].map((opt) => {
                const selected = glassShield === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setGlassShield(opt.value);
                      clearQuoteState();
                    }}
                    aria-pressed={selected}
                    className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition ${
                      selected
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                    }`}
                  >
                    <span className="font-heading text-xs font-bold">{opt.label}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        selected ? "text-white/85" : "text-brand-muted"
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quantity & Price Breakdown */}
        <div className="rounded-2xl border border-brand-border bg-brand-bg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-4">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
              Quantity
            </span>
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => {
                  setQuantity((q) => Math.max(1, q - 1));
                  clearQuoteState();
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border bg-white text-brand-primary hover:border-brand-primary"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                data-testid="nameplate-quantity"
                className="min-w-[36px] text-center font-mono text-sm font-bold text-brand-primary"
              >
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => {
                  setQuantity((q) => Math.min(500, q + 1));
                  clearQuoteState();
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border bg-white text-brand-primary hover:border-brand-primary"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-brand-muted">
              <dt>Material ({material})</dt>
              <dd className="font-mono font-medium text-brand-text">
                {formatInr(livePricing.basePrice)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-brand-muted">
              <dt>Fitting ({fitting})</dt>
              <dd className="font-mono font-medium text-brand-text">
                {livePricing.fittingSurcharge > 0
                  ? `+${formatInr(livePricing.fittingSurcharge)}`
                  : "₹0"}
              </dd>
            </div>
            <div className="flex items-center justify-between text-brand-muted">
              <dt>Glass Shield ({glassShield ? "Yes" : "No"})</dt>
              <dd className="font-mono font-medium text-brand-text">
                {livePricing.glassSurcharge > 0
                  ? `+${formatInr(livePricing.glassSurcharge)}`
                  : "₹0"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-brand-border pt-2.5 font-heading font-bold text-brand-primary">
              <dt>
                Total ({quantity} × {formatInr(livePricing.unitPrice)})
              </dt>
              <dd data-testid="nameplate-total" className="font-mono text-xl text-brand-secondary">
                {formatInr(livePricing.lineTotal)}
              </dd>
            </div>
          </dl>
        </div>

        {validationError && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
          >
            {validationError}
          </div>
        )}

        {verifiedQuote && (
          <div
            role="status"
            className="rounded-xl border border-brand-secondary/30 bg-brand-mint/60 px-4 py-3 text-xs text-brand-primary"
          >
            <p className="flex items-center gap-1.5 font-heading font-bold text-brand-secondary">
              <Check className="h-4 w-4" aria-hidden="true" />
              Configuration Verified — Ready for Prepaid Order
            </p>
            <p className="mt-1 text-brand-muted">
              {verifiedQuote.quantity} × {verifiedQuote.input.category} ({verifiedQuote.breakdown.plateColour}) •{" "}
              {verifiedQuote.input.material} • {verifiedQuote.input.fitting}
              {verifiedQuote.input.glassShield ? " • Glass Shield" : ""} —{" "}
              <span className="font-mono font-bold text-brand-primary">
                {formatInr(verifiedQuote.breakdown.lineTotal)}
              </span>
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={addingToCart}
            onClick={handleAddNamePlateToCart}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-brand-primary-button px-6 font-heading text-sm font-semibold text-brand-button-text transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {addingToCart ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Adding to Cart...</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Add Name Plate to Cart</span>
              </>
            )}
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-brand-primary px-5 font-heading text-sm font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Verify &amp; Lock Quote</span>
              </>
            )}
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-brand-border px-5 font-heading text-sm font-semibold text-brand-primary transition hover:border-brand-primary"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        </div>
      </form>
    </div>
  );
}
