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
    <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      {/* Compact Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam("search", searchInput.trim());
        }}
        className="relative min-w-0 flex-1 sm:max-w-sm"
      >
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
          aria-hidden="true"
        />
        <input
          id="shop-search-input"
          type="search"
          aria-label="Search products"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search aprons, scrubs, coats..."
          className="h-10 w-full rounded-full border border-brand-border bg-white pl-9 pr-9 text-sm text-brand-text placeholder:text-brand-muted transition focus:border-brand-primary focus:outline-none"
        />
        {searchInput && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setSearchInput("");
              if (currentSearch) updateParam("search", "");
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-brand-muted hover:bg-brand-mint hover:text-brand-primary"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </form>

      {/* Count + Sort */}
      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <p className="hidden font-mono text-xs text-brand-muted sm:inline">
          {shownCount} / {totalCount}
        </p>
        <select
          id="shop-sort-select"
          aria-label="Sort products"
          value={currentSort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="h-10 w-full rounded-full border border-brand-border bg-white px-4 text-xs font-semibold text-brand-primary transition focus:border-brand-primary focus:outline-none sm:w-auto"
        >
          <option value="newest">Newest</option>
          <option value="popular">Popular</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
        </select>
      </div>
    </div>
  );
}
