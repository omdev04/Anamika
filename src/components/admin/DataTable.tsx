"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Search } from "lucide-react";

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
  searchPlaceholder?: string;
  searchMatcher?: (row: T, query: string) => boolean;
  emptyMessage?: string;
  toolbarExtra?: ReactNode;
}

/**
 * Responsive data display: renders stacked cards below 768px and a contained
 * horizontally-scrollable table at 768px+ so pages never overflow horizontally.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  searchPlaceholder = "Search...",
  searchMatcher,
  emptyMessage = "No records found.",
  toolbarExtra,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchMatcher) return rows;
    return rows.filter((row) => searchMatcher(row, q));
  }, [rows, query, searchMatcher]);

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
                onChange={(e) => setQuery(e.target.value)}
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
            {filtered.map((row) => (
              <div
                key={getRowKey(row)}
                className="rounded-2xl border border-brand-border bg-white p-4 shadow-xs"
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
                {filtered.map((row) => (
                  <tr key={getRowKey(row)} className="hover:bg-brand-bg/60">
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
        </>
      )}
    </div>
  );
}
