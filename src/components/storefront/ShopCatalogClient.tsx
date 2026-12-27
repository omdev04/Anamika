"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import {
  filterAndSortElasticCatalog,
  type CatalogSortOption,
  type ElasticCatalogProduct,
} from "@/lib/elastic-search";
import { FilterDrawer, type ActiveFilterValues, type FilterOption } from "./FilterDrawer";
import { CatalogueToolbar } from "./CatalogueToolbar";
import { ProductCard } from "./ProductCard";

interface ShopCatalogClientProps {
  products: ElasticCatalogProduct[];
  categories: FilterOption[];
  professions: FilterOption[];
  sizes: FilterOption[];
  colours: FilterOption[];
  materials: FilterOption[];
  fittings: FilterOption[];
  initialSearch?: string;
  initialCategory?: string;
  initialProfession?: string;
  initialSize?: string;
  initialColour?: string;
  initialMaterial?: string;
  initialFitting?: string;
  initialSort?: CatalogSortOption;
  initialPage?: number;
  basePath?: string;
  pageSize?: number;
}

export function ShopCatalogClient({
  products,
  categories,
  professions,
  sizes,
  colours,
  materials,
  fittings,
  initialSearch = "",
  initialCategory = "",
  initialProfession = "",
  initialSize = "",
  initialColour = "",
  initialMaterial = "",
  initialFitting = "",
  initialSort = "newest",
  initialPage = 1,
  basePath = "/shop",
  pageSize = 12,
}: ShopCatalogClientProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [profession, setProfession] = useState(initialProfession);
  const [size, setSize] = useState(initialSize);
  const [colour, setColour] = useState(initialColour);
  const [material, setMaterial] = useState(initialMaterial);
  const [fitting, setFitting] = useState(initialFitting);
  const [sort, setSort] = useState<CatalogSortOption>(initialSort);
  const [page, setPage] = useState(initialPage);

  // Sync URL cleanly without triggering Next.js RSC reloads or DB queries
  useEffect(() => {
    if (typeof window === "undefined") return;
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (category && basePath === "/shop") qs.set("category", category);
    else if (category && basePath !== `/category/${category}`) qs.set("category", category);
    if (profession && basePath === "/shop") qs.set("profession", profession);
    else if (profession && basePath !== `/profession/${profession}`) qs.set("profession", profession);
    if (size) qs.set("size", size);
    if (colour) qs.set("colour", colour);
    if (material) qs.set("material", material);
    if (fitting) qs.set("fitting", fitting);
    if (sort && sort !== "newest") qs.set("sort", sort);
    if (page > 1) qs.set("page", String(page));

    const queryStr = qs.toString();
    const targetPath = basePath.startsWith("/category/") && category !== initialCategory
      ? (category ? `/category/${encodeURIComponent(category)}` : "/shop")
      : basePath.startsWith("/profession/") && profession !== initialProfession
        ? (profession ? `/profession/${encodeURIComponent(profession)}` : "/shop")
        : basePath;

    const nextUrl = queryStr ? `${targetPath}?${queryStr}` : targetPath;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    search,
    category,
    profession,
    size,
    colour,
    material,
    fitting,
    sort,
    page,
    basePath,
    initialCategory,
    initialProfession,
  ]);

  const result = useMemo(
    () =>
      filterAndSortElasticCatalog(products, {
        search,
        categorySlug: category,
        professionSlug: profession,
        size,
        colour,
        material,
        fitting,
        sort,
        page,
        pageSize,
      }),
    [products, search, category, profession, size, colour, material, fitting, sort, page, pageSize]
  );

  // Also fetch optional external Elasticsearch slugs if ELASTICSEARCH_URL is configured
  // (skipped silently when server uses built-in in-memory elastic index; never hits DB per keystroke)
  const activeFilters: ActiveFilterValues = {
    category,
    profession,
    size,
    colour,
    material,
    fitting,
  };

  const handleFilterChange = (key: keyof ActiveFilterValues, value: string) => {
    setPage(1);
    if (key === "category") setCategory(value);
    else if (key === "profession") setProfession(value);
    else if (key === "size") setSize(value);
    else if (key === "colour") setColour(value);
    else if (key === "material") setMaterial(value);
    else if (key === "fitting") setFitting(value);
  };

  const clearAllFilters = () => {
    setSearch("");
    setCategory("");
    setProfession("");
    setSize("");
    setColour("");
    setMaterial("");
    setFitting("");
    setSort("newest");
    setPage(1);
  };

  const activeChips: Array<{ key: keyof ActiveFilterValues | "search"; label: string }> = [];
  if (search.trim()) activeChips.push({ key: "search", label: `Search: "${search.trim()}"` });
  if (category) {
    const label = categories.find((c) => c.value === category)?.label ?? category;
    activeChips.push({ key: "category", label: `Category: ${label}` });
  }
  if (profession) {
    const label = professions.find((p) => p.value === profession)?.label ?? profession;
    activeChips.push({ key: "profession", label: `Profession: ${label}` });
  }
  if (size) activeChips.push({ key: "size", label: `Size: ${size.toUpperCase()}` });
  if (colour) activeChips.push({ key: "colour", label: `Colour: ${colour}` });
  if (material) activeChips.push({ key: "material", label: `Material: ${material}` });
  if (fitting) activeChips.push({ key: "fitting", label: `Fit: ${fitting}` });

  const hasActiveFilters = activeChips.length > 0;

  return (
    <div className="mt-4 flex flex-col gap-5 sm:mt-6 sm:gap-6 lg:flex-row lg:items-start">
      <FilterDrawer
        categories={categories}
        professions={professions}
        sizes={sizes}
        colours={colours}
        materials={materials}
        fittings={fittings}
        totalCount={result.total}
        activeFilters={activeFilters}
        onFilterChange={handleFilterChange}
        onClearAll={clearAllFilters}
      />

      <div className="min-w-0 flex-1">
        <CatalogueToolbar
          shownCount={result.items.length}
          totalCount={result.total}
          searchValue={search}
          sortValue={sort}
          suggestions={result.suggestions}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onSortChange={(val) => {
            setSort(val as CatalogSortOption);
            setPage(1);
          }}
        />

        {/* Quick Category Chips when on /shop or switching categories */}
        {categories.length > 0 && (
          <div
            className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
            aria-label="Quick Category Filter"
          >
            <button
              type="button"
              onClick={() => handleFilterChange("category", "")}
              className={`inline-flex min-h-[32px] shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 font-heading text-xs font-semibold transition ${
                !category
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => handleFilterChange("category", active ? "" : cat.value)}
                  className={`inline-flex min-h-[32px] shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 font-heading text-xs font-semibold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filter Chips + Suggested Summary */}
        {hasActiveFilters && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-brand-border/80 bg-white px-3.5 py-2.5">
            <span className="inline-flex items-center gap-1 font-heading text-[11px] font-bold uppercase tracking-wider text-brand-secondary">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Showing {result.total} {result.total === 1 ? "match" : "matches"}:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  if (chip.key === "search") {
                    setSearch("");
                    setPage(1);
                  } else {
                    handleFilterChange(chip.key, "");
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full bg-brand-mint px-2.5 py-1 text-[11px] font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-auto text-[11px] font-semibold text-brand-secondary underline underline-offset-2 hover:text-brand-primary"
            >
              Reset all
            </button>
          </div>
        )}

        {result.items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {result.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center">
            <h2 className="font-heading text-lg font-semibold text-brand-primary">
              No matching products found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
              Try clearing one of your active filters or search terms to see more clinical wear.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex min-h-[44px] items-center rounded-full bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
              >
                Reset Filters
              </button>
              <Link
                href="/contact#bulk-enquiry"
                className="inline-flex min-h-[44px] items-center rounded-full border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary"
              >
                Bulk Enquiry
              </Link>
            </div>
          </div>
        )}

        {/* Client-side Instant Pagination */}
        {result.totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="mt-8 flex items-center justify-between border-t border-brand-border pt-6"
          >
            <p className="text-xs text-brand-muted">
              Page <span className="font-mono font-semibold text-brand-primary">{result.page}</span>{" "}
              of <span className="font-mono font-semibold text-brand-primary">{result.totalPages}</span>{" "}
              ({result.total} items)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={result.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-brand-border bg-white px-4 text-xs font-semibold text-brand-primary transition hover:border-brand-primary disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={result.page >= result.totalPages}
                onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-brand-border bg-white px-4 text-xs font-semibold text-brand-primary transition hover:border-brand-primary disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
