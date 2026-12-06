"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";

export interface FilterOption {
  label: string;
  value: string;
}

interface FilterDrawerProps {
  categories: FilterOption[];
  professions: FilterOption[];
  sizes?: FilterOption[];
  colours?: FilterOption[];
  materials?: FilterOption[];
  totalCount: number;
}

export function FilterDrawer({
  categories,
  professions,
  sizes = [],
  colours = [],
  materials = [],
  totalCount,
}: FilterDrawerProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchParams]);

  const currentSearch = searchParams.get("search") ?? "";
  const [searchInput, setSearchInput] = useState(currentSearch);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);
  const currentCategory = searchParams.get("category") ?? "";
  const currentProfession = searchParams.get("profession") ?? "";
  const currentSize = searchParams.get("size") ?? "";
  const currentColour = searchParams.get("colour") ?? "";
  const currentMaterial = searchParams.get("material") ?? "";
  const currentSort = searchParams.get("sort") ?? "newest";

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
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
    router.push(pathname);
  };

  const hasActiveFilters = Boolean(
    currentSearch ||
      currentCategory ||
      currentProfession ||
      currentSize ||
      currentColour ||
      currentMaterial
  );

  const filterBody = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-primary">
          Filter Products
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex min-h-[44px] items-center px-3 font-heading text-xs font-semibold text-brand-secondary underline underline-offset-4"
          >
            Clear all
          </button>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam("search", searchInput.trim());
        }}
      >
        <label
          htmlFor="shop-search-input"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted"
        >
          Search
        </label>
        <div className="mt-1.5 flex gap-2">
          <input
            id="shop-search-input"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Apron, scrub, coat..."
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-brand-border bg-white px-3 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[44px] shrink-0 rounded-xl bg-brand-primary px-3.5 font-heading text-xs font-semibold text-white transition hover:opacity-90"
          >
            Go
          </button>
        </div>
      </form>

      <div>
        <label
          htmlFor="shop-sort-select"
          className="block font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted"
        >
          Sort By
        </label>
        <select
          id="shop-sort-select"
          value={currentSort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
        >
          <option value="newest">Newest Arrivals</option>
          <option value="popular">Most Popular</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {categories.length > 0 && (
        <div>
          <p className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Category
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((opt) => {
              const active = currentCategory === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("category", active ? "" : opt.value)}
                  className={`min-h-[44px] rounded-full border px-3.5 text-xs font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {professions.length > 0 && (
        <div>
          <p className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Profession
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {professions.map((opt) => {
              const active = currentProfession === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("profession", active ? "" : opt.value)}
                  className={`min-h-[44px] rounded-full border px-3.5 text-xs font-semibold transition ${
                    active
                      ? "border-brand-secondary bg-brand-secondary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div>
          <p className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Size
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {sizes.map((opt) => {
              const active = currentSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("size", active ? "" : opt.value)}
                  className={`min-h-[44px] min-w-[44px] rounded-full border px-3 text-xs font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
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
        <div>
          <p className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Colour
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {colours.map((opt) => {
              const active = currentColour === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("colour", active ? "" : opt.value)}
                  className={`min-h-[44px] rounded-full border px-3.5 text-xs font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {materials.length > 0 && (
        <div>
          <p className="font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Material
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {materials.map((opt) => {
              const active = currentMaterial === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateParam("material", active ? "" : opt.value)}
                  className={`min-h-[44px] rounded-full border px-3.5 text-xs font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          data-testid="mobile-filter-toggle"
          onClick={() => setMobileOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-primary bg-white px-4 font-heading text-xs font-semibold text-brand-primary"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
        </button>
        <p className="font-mono text-xs text-brand-muted">
          {totalCount} {totalCount === 1 ? "product" : "products"}
        </p>
      </div>

      <aside className="hidden w-64 shrink-0 rounded-2xl border border-brand-border bg-white p-5 lg:block">
        {filterBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            data-testid="mobile-filter-drawer"
            aria-label="Filter products"
            className="fixed inset-y-0 right-0 flex w-80 max-w-[90vw] flex-col overflow-y-auto bg-brand-bg p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-brand-border pb-3">
              <span className="font-heading text-sm font-bold text-brand-primary">
                Refine Results
              </span>
              <button
                type="button"
                data-testid="mobile-filter-close"
                aria-label="Close filters"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-brand-border bg-white text-brand-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {filterBody}
          </aside>
        </div>
      )}
    </>
  );
}
