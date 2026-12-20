"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChartLine, SearchX } from "lucide-react";
import { Pagination } from "@/components/reservations/pagination";
import { LoadError } from "@/components/ui/load-error";
import { modalFieldClasses, modalLabelClasses } from "@/components/ui/modal";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  reportKeys,
  reportsApi,
  type RecordFilters,
  type RecordSubject,
  type ReportCatalogue,
} from "@/lib/api/reports";
import { formatTimestamp } from "@/lib/reports/format";
import { useReportPeriod } from "@/lib/reports/use-report-period";
import { cn } from "@/lib/utils/cn";
import { outlineButton, primaryButton } from "../rooms/room-parts";
import { RowsTable } from "./report-blocks";
import { ExportButton, PeriodPicker } from "./report-modals";
import {
  EmptyCard,
  Panel,
  PeriodCard,
  ReportPage,
  emptyAction,
} from "./report-parts";
import { useDefinitions } from "./report-queries";
import { CatalogueGate } from "./section-report";

const PAGE_SIZE = 20;

const filterKeys = ["offerId", "source", "status", "severity", "room"] as const;

const filterLabels: Record<(typeof filterKeys)[number], string> = {
  offerId: "Room type ID",
  source: "Source",
  status: "Status",
  severity: "Severity",
  room: "Room",
};

export function RecordsView({ subject }: { subject: RecordSubject }) {
  return (
    <CatalogueGate>
      {(catalogue) => <Records catalogue={catalogue} subject={subject} />}
    </CatalogueGate>
  );
}

function Records({
  catalogue,
  subject,
}: {
  catalogue: ReportCatalogue;
  subject: RecordSubject;
}) {
  const { propertyId } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const definitions = useDefinitions();
  const { query, setPeriod } = useReportPeriod(catalogue);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const filters: RecordFilters = {};
  for (const key of filterKeys) {
    const value = params.get(key);
    if (value) filters[key] = value;
  }
  const active = Object.keys(filters).length > 0;

  const records = useQuery({
    queryKey: reportKeys.records(propertyId, subject, {
      ...query,
      ...filters,
      page,
    }),
    queryFn: () =>
      reportsApi.records(propertyId, subject, {
        ...query,
        ...filters,
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const navigate = (next: URLSearchParams) =>
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });

  const applyFilters = (values: RecordFilters) => {
    const next = new URLSearchParams(params.toString());
    for (const key of filterKeys) {
      const value = values[key]?.trim();
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    navigate(next);
  };

  const setPage = (value: number) => {
    const next = new URLSearchParams(params.toString());
    next.set("page", String(value));
    navigate(next);
  };

  const label = records.data?.label
    ? humanize(records.data.label)
    : humanize(subject);

  return (
    <ReportPage
      crumb={label}
      title={label}
      description="The rows behind the report figure, for the selected period and filters."
      actions={
        catalogue.canExport ? (
          <ExportButton
            title={label}
            description={catalogue.property.name}
            input={{ report: "records", subject, filters }}
            query={query}
          />
        ) : null
      }
      period={
        <PeriodCard
          picker={
            <PeriodPicker
              catalogue={catalogue}
              query={query}
              period={records.data?.period}
              onChange={setPeriod}
            />
          }
          meta={[
            `Property-local dates · ${catalogue.property.timezone}`,
            ...(records.data
              ? [
                  `Data through ${formatTimestamp(records.data.dataThrough)} · Generated ${formatTimestamp(records.data.generatedAt)}`,
                ]
              : []),
          ]}
        />
      }
    >
      <FiltersBar
        key={filterKeys.map((key) => filters[key] ?? "").join("|")}
        initial={filters}
        onApply={applyFilters}
        onClear={() => applyFilters({})}
        active={active}
      />
      {records.isPending ? (
        <PageSpinner />
      ) : records.isError ? (
        <LoadError
          error={records.error}
          onRetry={() => records.refetch()}
          retrying={records.isFetching}
        />
      ) : records.data.emptyState === "NO_MATCHING_RECORDS" ? (
        <EmptyCard
          icon={SearchX}
          title="No records match these filters"
          text="There are records in this period, but none match the selected filters."
          action={
            <button
              type="button"
              onClick={() => applyFilters({})}
              className={emptyAction}
            >
              Clear filters
            </button>
          }
        />
      ) : records.data.emptyState === "EMPTY" ||
        records.data.items.length === 0 ? (
        <EmptyCard
          icon={ChartLine}
          title="Nothing happened in this period"
          text="There are no records for these dates."
        />
      ) : (
        <Panel title={label} className="mt-3">
          <RowsTable
            label={label}
            rows={records.data.items}
            currency={catalogue.property.currency}
            definitions={definitions.data}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] text-ink-muted">
              Showing{" "}
              {(records.data.pagination.page - 1) *
                records.data.pagination.pageSize +
                1}
              –
              {(records.data.pagination.page - 1) *
                records.data.pagination.pageSize +
                records.data.items.length}{" "}
              of {records.data.pagination.total}
            </p>
            {records.data.pagination.totalPages > 1 ? (
              <Pagination
                page={records.data.pagination.page}
                pageCount={records.data.pagination.totalPages}
                onChange={setPage}
              />
            ) : null}
          </div>
        </Panel>
      )}
    </ReportPage>
  );
}

function FiltersBar({
  initial,
  active,
  onApply,
  onClear,
}: {
  initial: RecordFilters;
  active: boolean;
  onApply: (values: RecordFilters) => void;
  onClear: () => void;
}) {
  const [values, setValues] = useState<RecordFilters>(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply(values);
      }}
      className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 sm:px-5"
    >
      {filterKeys.map((key) => (
        <label key={key} className="min-w-[140px] flex-1">
          <span className={modalLabelClasses}>{filterLabels[key]}</span>
          <input
            value={values[key] ?? ""}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                [key]: event.target.value,
              }))
            }
            className={modalFieldClasses}
          />
        </label>
      ))}
      <div className="flex gap-2">
        {active ? (
          <button
            type="button"
            onClick={onClear}
            className={cn(outlineButton, "h-10 px-4 text-[13px]")}
          >
            Clear filters
          </button>
        ) : null}
        <button
          type="submit"
          className={cn(primaryButton, "h-10 px-5 text-[13px]")}
        >
          Apply
        </button>
      </div>
    </form>
  );
}
