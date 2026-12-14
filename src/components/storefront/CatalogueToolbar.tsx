"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

interface CatalogueToolbarProps {
  shownCount: number;
  totalCount: number;
}

export function CatalogueToolbar({ shownCount, totalCount }: CatalogueToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSearch = searchParams.get("search") ?? "";
  const currentSort = searchParams.get("sort") ?? "newest";
  const [searchInput, setSearchInput] = useState(currentSearch);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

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

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam("search", searchInput.trim());
        }}
        className="flex min-w-0 flex-1 items-center gap-2"
      >
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            id="shop-search-input"
            type="search"
            aria-label="Search products"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search apron, scrub, coat, name plate..."
            className="min-h-[42px] w-full rounded-xl border border-brand-border bg-brand-bg/60 pl-10 pr-8 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-primary focus:bg-white focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchInput("");
                if (currentSearch) updateParam("search", "");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-brand-muted hover:bg-brand-mint hover:text-brand-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="min-h-[42px] shrink-0 rounded-xl bg-brand-primary px-4 font-heading text-xs font-semibold text-white transition hover:bg-brand-secondary"
        >
          Search
        </button>
      </form>

      {/* Right: Count + Sort */}
      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <p className="font-mono text-xs text-brand-muted">
          {shownCount} of {totalCount} items
        </p>
        <div className="flex items-center gap-2">
          <label
            htmlFor="shop-sort-select"
            className="hidden font-heading text-xs font-semibold uppercase tracking-wider text-brand-muted sm:inline"
          >
            Sort:
          </label>
          <select
            id="shop-sort-select"
            aria-label="Sort products"
            value={currentSort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="min-h-[42px] rounded-xl border border-brand-border bg-brand-bg/60 px-3 text-sm font-medium text-brand-text focus:border-brand-primary focus:bg-white focus:outline-none"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>
    </div>
  );
}
