"use client";

import { useState, type ReactNode } from "react";
import { Pagination } from "@/components/reservations/pagination";
import { cn } from "@/lib/utils/cn";

const defaultPageSize = 7;

export function Paged<Row>({
  rows,
  pageSize = defaultPageSize,
  resetKey = "",
  summary,
  className = "mt-4",
  children,
}: {
  rows: Row[];
  pageSize?: number;
  resetKey?: string;
  summary?: (range: string) => ReactNode;
  className?: string;
  children: (pageRows: Row[]) => ReactNode;
}) {
  const [page, setPage] = useState(1);
  const [pageKey, setPageKey] = useState(resetKey);
  if (pageKey !== resetKey) {
    setPageKey(resetKey);
    setPage(1);
  }

  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  const range = total ? `${start + 1}–${start + pageRows.length}` : "0";

  return (
    <>
      {children(pageRows)}
      {summary || pageCount > 1 ? (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3",
            className,
          )}
        >
          <p className="text-xs text-ink-muted">
            {summary ? summary(range) : `Showing ${range} of ${total}`}
          </p>
          {pageCount > 1 ? (
            <Pagination
              page={current}
              pageCount={pageCount}
              onChange={setPage}
            />
          ) : null}
        </div>
      ) : null}
    </>
  );
}
