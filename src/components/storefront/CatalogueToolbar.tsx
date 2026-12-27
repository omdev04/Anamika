"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Sparkles, X } from "lucide-react";
import type { ElasticCatalogProduct } from "@/lib/elastic-search";
import { getProductFallbackImage } from "@/modules/catalogue/fallback-image";

interface CatalogueToolbarProps {
  shownCount: number;
  totalCount: number;
  searchValue?: string;
  sortValue?: string;
  suggestions?: ElasticCatalogProduct[];
  hasActiveFilters?: boolean;
  onSearchChange?: (value: string) => void;
  onSortChange?: (value: string) => void;
}

export function CatalogueToolbar({
  shownCount,
  totalCount,
  searchValue,
  sortValue,
  suggestions = [],
  hasActiveFilters = false,
  onSearchChange,
  onSortChange,
}: CatalogueToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentSearch = searchValue !== undefined ? searchValue : (searchParams.get("search") ?? "");
  const currentSort = sortValue !== undefined ? sortValue : (searchParams.get("sort") ?? "newest");
  const [searchInput, setSearchInput] = useState(currentSearch);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const updateParam = (key: string, value: string) => {
    if (key === "search" && onSearchChange) {
      onSearchChange(value);
      return;
    }
    if (key === "sort" && onSortChange) {
      onSortChange(value);
      return;
    }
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

  const handleInputChange = (val: string) => {
    setSearchInput(val);
    setDropdownOpen(true);
    if (onSearchChange) {
      // Runs instant in-memory Elastic fuzzy search — zero DB queries per keystroke
      onSearchChange(val);
    }
  };

  const showSuggestions =
    dropdownOpen &&
    suggestions.length > 0 &&
    (searchInput.trim().length > 0 || hasActiveFilters);

  return (
    <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      {/* Elastic Fuzzy Search Bar with Instant Suggestions (0 DB queries per keystroke) */}
      <div ref={wrapperRef} className="relative min-w-0 flex-1 sm:max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam("search", searchInput.trim());
            setDropdownOpen(false);
          }}
        >
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            id="shop-search-input"
            type="search"
            autoComplete="off"
            aria-label="Search products"
            value={searchInput}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Instant search aprons, scrubs, caps, colours..."
            className="h-10 w-full rounded-full border border-brand-border bg-white pl-9 pr-9 text-sm text-brand-text placeholder:text-brand-muted transition focus:border-brand-primary focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchInput("");
                setDropdownOpen(false);
                if (onSearchChange) onSearchChange("");
                else if (currentSearch) updateParam("search", "");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-brand-muted hover:bg-brand-mint hover:text-brand-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </form>

        {/* Live Filtered Content Suggestions */}
        {showSuggestions && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border border-brand-border bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-brand-border/60 bg-brand-bg px-3.5 py-2">
              <span className="inline-flex items-center gap-1.5 font-heading text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                <Sparkles className="h-3 w-3 text-brand-secondary" aria-hidden="true" />
                {searchInput.trim() ? "Instant Matches" : "Suggested for Active Filters"}
              </span>
              <span className="font-mono text-[10px] text-brand-muted">
                {totalCount} found
              </span>
            </div>
            <ul className="max-h-72 divide-y divide-brand-border/50 overflow-y-auto">
              {suggestions.map((item) => {
                const cat = item.categories?.[0]?.category;
                const thumb =
                  item.images?.[0]?.url ||
                  getProductFallbackImage({
                    categorySlug: cat?.slug,
                    categoryName: cat?.name,
                    productName: item.name,
                  });
                return (
                  <li key={item.id}>
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-brand-bg"
                    >
                      {/* eslint-disable-next-line @next/next/img-element */}
                      <img
                        src={thumb}
                        alt={item.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-brand-border/60 bg-brand-mint/50 object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-xs font-semibold text-brand-text">
                          {item.name}
                        </p>
                        <p className="truncate text-[11px] text-brand-muted">
                          {cat?.name ?? "Medical Apparel"}
                        </p>
                      </div>
                      <span className="shrink-0 font-heading text-xs font-bold tabular-nums text-brand-primary">
                        ₹{Math.round(Number(item.basePrice))}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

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
          {searchInput.trim() && <option value="relevance">Best Match</option>}
          <option value="newest">Newest</option>
          <option value="popular">Popular</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
        </select>
      </div>
    </div>
  );
}
