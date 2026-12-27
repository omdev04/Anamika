"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  hideOnMobile?: boolean;
  align?: "left" | "right";
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  searchPlaceholder?: string;
  searchMatcher?: (row: T, query: string) => boolean;
  emptyMessage?: string;
  toolbarExtra?: ReactNode;
  defaultPageSize?: number;
}

function shouldIgnoreRowClick(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("button, a, select, input, textarea, label"));
}

function getWindowedPages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

/**
 * Responsive data display: renders stacked cards below 768px and a contained
 * horizontally-scrollable table at 768px+ with optimized client-side pagination.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  onRowClick,
  searchPlaceholder = "Search...",
  searchMatcher,
  emptyMessage = "No records found.",
  toolbarExtra,
  defaultPageSize = 10,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchMatcher) return rows;
    return rows.filter((row) => searchMatcher(row, q));
  }, [rows, query, searchMatcher]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const startItem = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(filtered.length, safePage * pageSize);

  return (
    <div className="min-w-0 space-y-4">
      {(searchMatcher || toolbarExtra) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {searchMatcher && (
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-brand-border bg-white pl-10 pr-4 text-sm text-brand-text focus:border-brand-secondary focus:outline-none"
              />
            </div>
          )}
          {toolbarExtra && <div className="flex flex-wrap items-center gap-2">{toolbarExtra}</div>}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-white p-8 text-center text-sm text-brand-muted">
          {emptyMessage}
        </div>
      ) : (
        <>
          {/* Mobile stacked cards (< 768px) */}
          <div className="space-y-3 md:hidden">
            {paginatedRows.map((row) => (
              <div
                key={getRowKey(row)}
                onClick={
                  onRowClick
                    ? (e) => {
                        if (!shouldIgnoreRowClick(e.target)) onRowClick(row);
                      }
                    : undefined
                }
                className={`rounded-2xl border border-brand-border bg-white p-4 shadow-xs ${
                  onRowClick ? "cursor-pointer transition hover:border-brand-primary/50" : ""
                }`}
              >
                <dl className="space-y-2">
                  {columns
                    .filter((col) => !col.hideOnMobile)
                    .map((col) => (
                      <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                        <dt className="shrink-0 text-xs font-semibold text-brand-muted">
                          {col.label}
                        </dt>
                        <dd className="min-w-0 text-right font-medium text-brand-text break-words">
                          {col.render(row)}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ))}
          </div>

          {/* Tablet / Desktop table (>= 768px) */}
          <div className="hidden w-full overflow-x-auto rounded-2xl border border-brand-border bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-brand-border bg-brand-mint/50 text-xs uppercase tracking-wider text-brand-primary">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className={`whitespace-nowrap px-4 py-3 font-heading font-semibold ${
                        col.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {paginatedRows.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={
                      onRowClick
                        ? (e) => {
                            if (!shouldIgnoreRowClick(e.target)) onRowClick(row);
                          }
                        : undefined
                    }
                    className={`hover:bg-brand-bg/60 ${onRowClick ? "cursor-pointer transition-colors" : ""}`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 align-middle ${
                          col.align === "right" ? "text-right" : "text-left"
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Optimized Pagination Bar */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-4 py-3 text-xs sm:flex-row">
            <div className="flex items-center gap-3 text-brand-muted">
              <span>
                Showing <strong className="text-brand-primary">{startItem}–{endItem}</strong> of{" "}
                <strong className="text-brand-primary">{filtered.length}</strong>
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="min-h-[34px] rounded-lg border border-brand-border bg-brand-bg px-2 text-xs font-semibold text-brand-primary"
                >
                  {[10, 25, 50].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 font-semibold text-brand-primary transition hover:bg-brand-bg disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                {getWindowedPages(safePage, totalPages).map((p, idx) =>
                  p === "ellipsis" ? (
                    <span key={`e-${idx}`} className="px-1.5 text-brand-muted">
                      ...
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      aria-current={p === safePage ? "page" : undefined}
                      className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2.5 font-semibold transition ${
                        p === safePage
                          ? "bg-brand-primary text-white shadow-xs"
                          : "border border-brand-border bg-white text-brand-primary hover:bg-brand-bg"
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-brand-border bg-white px-2.5 font-semibold text-brand-primary transition hover:bg-brand-bg disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
