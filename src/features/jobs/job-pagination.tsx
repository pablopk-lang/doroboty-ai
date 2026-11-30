import { Link } from "react-router";
import { jobListingHref, paginationNumbers, type paginateJobs } from "@/features/jobs/pagination";
import type { JobFilters } from "@/features/jobs/types";

/** Pager (`.ct-pager`): range + total on the left, previous / pages / next; unavailable stays disabled. */
export function JobPagination({
  pagination,
  filters,
}: {
  pagination: ReturnType<typeof paginateJobs>;
  filters: JobFilters;
}) {
  const { page, totalPages, total, start, end } = pagination;
  if (!total) return null;
  return (
    <div className="ct-pager">
      <p className="ct-pager__info" data-job-page-summary>
        Oferty{" "}
        <b>
          {start}–{end}
        </b>{" "}
        z {total}
      </p>
      {totalPages > 1 && (
        <nav aria-label="Strony ofert" className="ct-inline">
          {page > 1 ? (
            <Link rel="prev" to={jobListingHref(filters, page - 1)} className="ct-btn">
              <span>← Poprzednia</span>
            </Link>
          ) : (
            <span className="ct-btn" aria-disabled="true">
              <span>← Poprzednia</span>
            </span>
          )}
          {paginationNumbers(page, totalPages).map((number, index) =>
            number === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="ct-label" aria-hidden="true">
                …
              </span>
            ) : (
              <Link
                key={number}
                to={jobListingHref(filters, number)}
                aria-label={`Strona ${number}`}
                aria-current={page === number ? "page" : undefined}
                className="ct-btn"
              >
                <span>{number}</span>
              </Link>
            ),
          )}
          {page < totalPages ? (
            <Link rel="next" to={jobListingHref(filters, page + 1)} className="ct-btn">
              <span>Następna →</span>
            </Link>
          ) : (
            <span className="ct-btn" aria-disabled="true">
              <span>Następna →</span>
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
