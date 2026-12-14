import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

interface PortalPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  /** Builds the link to a page number, keeping the filters and order. */
  getHref: (page: number) => string;
}

/** The page numbers to show: the first, the last, and two either side of the current one. */
function pageNumbers(page: number, pageCount: number): (number | "gap")[] {
  const shown = new Set([1, pageCount, page - 1, page, page + 1]);
  const numbers: (number | "gap")[] = [];
  for (let number = 1; number <= pageCount; number++) {
    if (shown.has(number)) {
      numbers.push(number);
    } else if (numbers.at(-1) !== "gap") {
      numbers.push("gap");
    }
  }
  return numbers;
}

/** A portal list's position ("Showing 21–40 of 95") and links to the other pages. */
export function PortalPagination({ page, pageSize, total, getHref }: PortalPaginationProps) {
  if (total === 0) {
    return null;
  }
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-sm text-muted-foreground">
        Showing <span className="font-medium text-foreground">{first}</span>–
        <span className="font-medium text-foreground">{last}</span> of{" "}
        <span className="font-medium text-foreground">{total}</span>
      </p>
      {pageCount > 1 ? (
        <div className="flex items-center gap-1">
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={getHref(page - 1)} rel="prev">
                <ChevronLeftIcon aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
                <span className="sr-only sm:hidden">Previous page</span>
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              <ChevronLeftIcon aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
              <span className="sr-only sm:hidden">Previous page</span>
            </Button>
          )}
          {pageNumbers(page, pageCount).map((number, index) =>
            number === "gap" ? (
              <span
                // Gaps have no number of their own; their place in the list is stable.
                key={`gap-${String(index)}`}
                className="px-1.5 text-sm text-muted-foreground"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <Button
                key={number}
                variant={number === page ? "default" : "ghost"}
                size="icon-sm"
                asChild
              >
                <Link
                  href={getHref(number)}
                  aria-current={number === page ? "page" : undefined}
                  aria-label={`Page ${String(number)}`}
                >
                  {number}
                </Link>
              </Button>
            ),
          )}
          {page < pageCount ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={getHref(page + 1)} rel="next">
                <span className="hidden sm:inline">Next</span>
                <span className="sr-only sm:hidden">Next page</span>
                <ChevronRightIcon aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              <span className="hidden sm:inline">Next</span>
              <span className="sr-only sm:hidden">Next page</span>
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          )}
        </div>
      ) : null}
    </nav>
  );
}
