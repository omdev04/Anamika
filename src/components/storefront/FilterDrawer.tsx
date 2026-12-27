"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Check, SlidersHorizontal, X } from "lucide-react";

export interface FilterOption {
  label: string;
  value: string;
}

export interface ActiveFilterValues {
  category?: string;
  profession?: string;
  size?: string;
  colour?: string;
  material?: string;
  fitting?: string;
}

interface FilterDrawerProps {
  categories: FilterOption[];
  professions: FilterOption[];
  sizes?: FilterOption[];
  colours?: FilterOption[];
  materials?: FilterOption[];
  fittings?: FilterOption[];
  totalCount: number;
  activeFilters?: ActiveFilterValues;
  onFilterChange?: (key: keyof ActiveFilterValues, value: string) => void;
  onClearAll?: () => void;
}

function FilterCheckList({
  title,
  options,
  activeValue,
  onToggle,
}: {
  title: string;
  options: FilterOption[];
  activeValue: string;
  onToggle: (value: string) => void;
}) {
  if (options.length === 0) return null;

  return (
    <div className="border-t border-brand-border/70 pt-3.5">
      <p className="mb-2 font-heading text-[11px] font-bold uppercase tracking-wider text-brand-primary">
        {title}
      </p>
      <ul className="space-y-0.5">
        {options.map((opt) => {
          const active = activeValue === opt.value;
          return (
            <li key={opt.value}>
              <button
                type="button"
                onClick={() => onToggle(active ? "" : opt.value)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] transition ${
                  active
                    ? "bg-brand-mint/70 font-semibold text-brand-primary"
                    : "text-brand-text/80 hover:bg-brand-bg hover:text-brand-primary"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white"
                  }`}
                >
                  {active && <Check className="h-3 w-3" strokeWidth={2.8} />}
                </span>
                <span className="truncate">{opt.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FilterDrawer({
  categories,
  professions,
  sizes = [],
  colours = [],
  materials = [],
  fittings = [],
  totalCount,
  activeFilters,
  onFilterChange,
  onClearAll,
}: FilterDrawerProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchParams]);

  const currentCategory =
    activeFilters?.category ??
    searchParams.get("category") ??
    (pathname.startsWith("/category/") ? pathname.replace("/category/", "").split("/")[0] : "");
  const currentProfession =
    activeFilters?.profession ??
    searchParams.get("profession") ??
    (pathname.startsWith("/profession/") ? pathname.replace("/profession/", "").split("/")[0] : "");
  const currentSize = activeFilters?.size ?? (searchParams.get("size") ?? "");
  const currentColour = activeFilters?.colour ?? (searchParams.get("colour") ?? "");
  const currentMaterial = activeFilters?.material ?? (searchParams.get("material") ?? "");
  const currentFitting = activeFilters?.fitting ?? (searchParams.get("fitting") ?? "");

  const activeCount = [
    currentCategory,
    currentProfession,
    currentSize,
    currentColour,
    currentMaterial,
    currentFitting,
  ].filter(Boolean).length;

  const updateParam = (key: keyof ActiveFilterValues, value: string) => {
    if (onFilterChange) {
      onFilterChange(key, value);
      return;
    }
    const next = new URLSearchParams(searchParams.toString());
    if (key === "category" && pathname.startsWith("/category/")) {
      next.delete("category");
      next.delete("page");
      const qs = next.toString();
      const target = value ? `/category/${encodeURIComponent(value)}` : "/shop";
      router.push(qs ? `${target}?${qs}` : target);
      return;
    }
    if (key === "profession" && pathname.startsWith("/profession/")) {
      next.delete("profession");
      next.delete("page");
      const qs = next.toString();
      const target = value ? `/profession/${encodeURIComponent(value)}` : "/shop";
      router.push(qs ? `${target}?${qs}` : target);
      return;
    }
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const clearAll = () => {
    if (onClearAll) {
      onClearAll();
      return;
    }
    router.push(pathname.startsWith("/category/") || pathname.startsWith("/profession/") ? "/shop" : pathname);
  };

  const filterBody = (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
          Filters {activeCount > 0 && `(${activeCount})`}
        </h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="font-heading text-[11px] font-semibold text-brand-secondary hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <FilterCheckList
        title="Category"
        options={categories}
        activeValue={currentCategory}
        onToggle={(val) => updateParam("category", val)}
      />

      <FilterCheckList
        title="Profession"
        options={professions}
        activeValue={currentProfession}
        onToggle={(val) => updateParam("profession", val)}
      />

      {sizes.length > 0 && (
        <div className="border-t border-brand-border/70 pt-3.5">
          <p className="mb-2 font-heading text-[11px] font-bold uppercase tracking-wider text-brand-primary">
            Size
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((opt) => {
              const active = currentSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("size", active ? "" : opt.value)}
                  className={`inline-flex h-8 min-w-[38px] items-center justify-center whitespace-nowrap rounded-md border px-2.5 text-[11px] font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-text/85 hover:border-brand-primary hover:text-brand-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {colours.length > 0 && (
        <div className="border-t border-brand-border/70 pt-3.5">
          <p className="mb-2 font-heading text-[11px] font-bold uppercase tracking-wider text-brand-primary">
            Colour
          </p>
          <div className="flex flex-wrap gap-1.5">
            {colours.map((opt) => {
              const active = currentColour === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("colour", active ? "" : opt.value)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-text/85 hover:border-brand-primary hover:text-brand-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <FilterCheckList
        title="Fit / Style"
        options={fittings}
        activeValue={currentFitting}
        onToggle={(val) => updateParam("fitting", val)}
      />

      <FilterCheckList
        title="Material"
        options={materials}
        activeValue={currentMaterial}
        onToggle={(val) => updateParam("material", val)}
      />
    </div>
  );

  return (
    <>
      {/* Mobile Filter Trigger Bar */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          data-testid="mobile-filter-toggle"
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-brand-border bg-white px-4 font-heading text-xs font-semibold text-brand-primary shadow-xs transition hover:border-brand-primary"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filters{activeCount > 0 ? ` (${activeCount})` : ""}</span>
        </button>
        <p className="font-mono text-xs text-brand-muted">
          {totalCount} {totalCount === 1 ? "item" : "items"}
        </p>
      </div>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-56 shrink-0 rounded-2xl border border-brand-border/80 bg-white p-4 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto xl:w-60">
        {filterBody}
      </aside>

      {/* Mobile Slide-Over Filter Drawer */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 transition-opacity duration-200 lg:hidden ${
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
        <aside
          data-testid="mobile-filter-drawer"
          aria-label="Filter products"
          className={`fixed inset-y-0 right-0 flex h-dvh w-80 max-w-[88vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-brand-border px-4 py-3.5">
            <span className="font-heading text-sm font-bold text-brand-primary">
              Refine Results
            </span>
            <button
              type="button"
              data-testid="mobile-filter-close"
              aria-label="Close filters"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-brand-primary transition hover:bg-brand-mint"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">{filterBody}</div>

          <div className="flex items-center gap-2 border-t border-brand-border p-3.5">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="flex h-10 flex-1 items-center justify-center rounded-full border border-brand-border font-heading text-xs font-semibold text-brand-primary"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="flex h-10 flex-1 items-center justify-center rounded-full bg-brand-primary font-heading text-xs font-semibold text-white"
            >
              Show {totalCount} Items
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
