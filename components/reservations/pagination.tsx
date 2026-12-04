import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type PaginationProps = {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
};

const buttonClasses =
  "flex size-8 items-center justify-center rounded-md border text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:pointer-events-none disabled:text-ink-placeholder";

const idleClasses = "border-line bg-surface text-ink hover:bg-canvas";

function getPages(page: number, pageCount: number) {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((item) => item >= 1 && item <= pageCount)
    .sort((a, b) => a - b);
  return pages.flatMap((item, index) =>
    index > 0 && item - pages[index - 1] > 1 ? [null, item] : [item],
  );
}

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className={cn(buttonClasses, idleClasses)}
      >
        <ChevronLeft className="size-4" />
      </button>
      {getPages(page, pageCount).map((item, index) =>
        item === null ? (
          <span key={`gap-${index}`} className="px-1 text-ink-muted">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
            className={cn(
              buttonClasses,
              item === page
                ? "border-brand-500 bg-brand-500 text-white"
                : idleClasses,
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === pageCount}
        onClick={() => onChange(page + 1)}
        className={cn(buttonClasses, idleClasses)}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}
