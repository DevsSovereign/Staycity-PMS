import { Search } from "lucide-react";

type ReservationsNoResultsProps = {
  hasSearch: boolean;
  filterCount: number;
  onClear: () => void;
};

export function ReservationsNoResults({
  hasSearch,
  filterCount,
  onClear,
}: ReservationsNoResultsProps) {
  const filterWord = filterCount === 1 ? "filter" : "filters";
  const hasFilters = filterCount > 0;

  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-brand-50">
        <Search className="size-5 text-brand-500" strokeWidth={2} />
      </div>
      <h2 className="mt-3 text-xl font-bold text-ink">No results found</h2>
      <p className="mt-1.5 text-sm/6 text-ink-muted">
        {hasSearch ? (
          <>
            Try another guest name or reservation reference
            {hasFilters ? "," : "."}
            {hasFilters ? (
              <>
                <br />
                or remove the active {filterWord}.
              </>
            ) : null}
          </>
        ) : (
          `Try adjusting or removing the active ${filterWord}.`
        )}
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-4 h-9 rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-semibold text-brand-500 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
      >
        {hasSearch && hasFilters
          ? "Clear search and filters"
          : hasSearch
            ? "Clear search"
            : "Clear filters"}
      </button>
    </div>
  );
}
