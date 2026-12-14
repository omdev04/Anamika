import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildPaginationHref } from "@/modules/catalogue/storefront-helpers";

export function getWindowedPages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function StorefrontPagination({
  basePath,
  queryParams,
  page,
  totalPages,
  total,
  pageSize,
}: {
  basePath: string;
  queryParams: Record<string, string | string[] | undefined>;
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
}) {
  if (totalPages <= 1 && total <= pageSize) return null;

  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(total, page * pageSize);
  const pages = getWindowedPages(page, totalPages);

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-brand-border pt-6 sm:flex-row">
      <p className="text-xs text-brand-muted">
        Showing <span className="font-semibold text-brand-primary">{startItem}–{endItem}</span> of{" "}
        <span className="font-semibold text-brand-primary">{total}</span> products
      </p>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5">
          {page > 1 ? (
            <Link
              href={buildPaginationHref(basePath, queryParams, page - 1)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-brand-border bg-white px-3.5 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Prev</span>
            </Link>
          ) : (
            <span className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-brand-border/60 bg-white/50 px-3.5 font-heading text-xs font-semibold text-brand-muted opacity-50">
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Prev</span>
            </span>
          )}

          {pages.map((p, idx) =>
            p === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-2 text-xs text-brand-muted">
                ...
              </span>
            ) : (
              <Link
                key={p}
                href={buildPaginationHref(basePath, queryParams, p)}
                aria-current={p === page ? "page" : undefined}
                className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full px-3 font-heading text-xs font-semibold transition ${
                  p === page
                    ? "bg-brand-primary text-white shadow-sm"
                    : "border border-brand-border bg-white text-brand-primary hover:border-brand-primary"
                }`}
              >
                {p}
              </Link>
            )
          )}

          {page < totalPages ? (
            <Link
              href={buildPaginationHref(basePath, queryParams, page + 1)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-brand-border bg-white px-3.5 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-brand-border/60 bg-white/50 px-3.5 font-heading text-xs font-semibold text-brand-muted opacity-50">
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
