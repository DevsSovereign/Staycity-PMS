"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BedDouble,
  ChartLine,
  Clock,
  Lock,
  ReceiptText,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Pagination } from "@/components/reservations/pagination";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  exportFailed,
  exportFailureReason,
  exportReady,
  reportKeys,
  reportsApi,
  type ReportCatalogue,
  type ReportExport,
} from "@/lib/api/reports";
import { formatDateKey, formatTimestamp } from "@/lib/reports/format";
import { useReportPeriod } from "@/lib/reports/use-report-period";
import {
  DefinitionsLink,
  PeriodPicker,
  exportStatusLabel,
} from "./report-modals";
import {
  Panel,
  PeriodCard,
  ReportLinkTile,
  ReportPage,
  ReportPill,
  ReportTable,
} from "./report-parts";
import { useDownloadExport } from "./report-queries";
import {
  CatalogueGate,
  HistoryNotice,
  SectionBlocks,
  periodMeta,
} from "./section-report";
import { toast } from "@/lib/toast/toast-store";

const reportIcons: Record<string, LucideIcon> = {
  occupancy: BedDouble,
  reservations: ReceiptText,
  rooms: ChartLine,
  operations: Clock,
  financial: Wallet,
};

export function ReportsOverview() {
  return (
    <CatalogueGate>
      {(catalogue) => <Overview catalogue={catalogue} />}
    </CatalogueGate>
  );
}

function Overview({ catalogue }: { catalogue: ReportCatalogue }) {
  const { propertyId, routeKey } = useWorkspace();
  const { query, search, setPeriod } = useReportPeriod(catalogue);
  const overview = catalogue.reports.find((item) => item.key === "overview");
  const explore = catalogue.reports.filter((item) => item.key !== "overview");
  const base = `/properties/${routeKey}/reports`;

  const data = useQuery({
    queryKey: reportKeys.section(propertyId, "overview", query),
    queryFn: () => reportsApi.section(propertyId, "overview", query),
    enabled: Boolean(overview),
  });

  return (
    <ReportPage
      title={overview?.title ?? "Reports"}
      description={overview?.description}
      period={
        overview ? (
          <PeriodCard
            picker={
              <PeriodPicker
                catalogue={catalogue}
                query={query}
                period={data.data?.period}
                onChange={setPeriod}
              />
            }
            meta={periodMeta(catalogue, data.data)}
          />
        ) : null
      }
      footer={
        <p>
          <DefinitionsLink /> and data-through dates available.
        </p>
      }
    >
      {overview ? (
        data.isPending ? (
          <PageSpinner />
        ) : data.isError ? (
          <LoadError
            error={data.error}
            onRetry={() => data.refetch()}
            retrying={data.isFetching}
          />
        ) : (
          <>
            <HistoryNotice catalogue={catalogue} data={data.data} />
            <SectionBlocks
              catalogue={catalogue}
              data={data.data}
              query={query}
              onRetry={() => data.refetch()}
              retrying={data.isFetching}
            />
          </>
        )
      ) : null}

      {explore.length > 0 ? (
        <Panel
          title="Explore reports"
          description="Open supporting detail or the owning workflow."
          className="mt-3"
        >
          <div className="mt-4 grid gap-x-3 gap-y-2 md:grid-cols-2">
            {explore.map((item) => (
              <ReportLinkTile
                key={item.key}
                href={`${base}/${item.key}${search}`}
                icon={reportIcons[item.key] ?? ChartLine}
                title={item.title}
                description={item.description}
              />
            ))}
          </div>
        </Panel>
      ) : null}

      {catalogue.withheld.length > 0 ? (
        <Panel
          title="Not included for your role"
          description="Reports on this property that your assigned role does not cover."
          className="mt-3"
        >
          <ul className="mt-3">
            {catalogue.withheld.map((item) => (
              <li
                key={item.key}
                className="flex items-start gap-3 border-b border-line py-3 last:border-b-0"
              >
                <Lock
                  className="mt-0.5 size-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-ink">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-muted">
                    {item.reason}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {catalogue.canExport ? <ExportsPanel /> : null}
    </ReportPage>
  );
}

function exportPeriod(item: ReportExport) {
  const period = item.period;
  if (!period) return "—";
  if (typeof period === "string") return humanize(period);
  return `${formatDateKey(period.from)} – ${formatDateKey(period.to)}`;
}

function ExportsPanel() {
  const { propertyId } = useWorkspace();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const exports = useQuery({
    queryKey: [...reportKeys.exports(propertyId), page],
    queryFn: () => reportsApi.exports(propertyId, { page, pageSize: 7 }),
  });
  const download = useDownloadExport();
  const refresh = () =>
    client.invalidateQueries({ queryKey: reportKeys.exports(propertyId) });
  const notify = (item: ReportExport) =>
    toast(
      exportFailed(item)
        ? {
            title: exportStatusLabel(item),
            description: exportFailureReason(item) ?? undefined,
            tone: "danger",
          }
        : {
            title: exportReady(item) ? "Report ready" : exportStatusLabel(item),
            tone: exportReady(item) ? "success" : "info",
          },
    );
  const retry = useMutation({
    mutationFn: (id: string) => reportsApi.retryExport(propertyId, id),
    onSuccess: notify,
    onSettled: refresh,
  });
  const check = useMutation({
    mutationFn: (id: string) => reportsApi.exportStatus(propertyId, id),
    onSuccess: notify,
    onSettled: refresh,
  });
  const error = download.error ?? retry.error ?? check.error;

  return (
    <Panel
      title="Exports"
      description="This property's recent exports, newest first."
      className="mt-3"
    >
      <FormAlert error={error} className="mt-3" />
      {exports.isPending ? (
        <PageSpinner />
      ) : exports.isError ? (
        <LoadError
          error={exports.error}
          onRetry={() => exports.refetch()}
          retrying={exports.isFetching}
          className="py-10"
        />
      ) : exports.data.items.length === 0 ? (
        <p className="mt-4 text-[13px] text-ink-muted">No exports yet.</p>
      ) : (
        <>
          <ReportTable
            label="Exports"
            rows={exports.data.items}
            rowKey={(item) => item.id}
            columns={[
              {
                label: "Report",
                strong: true,
                cell: (item) =>
                  item.subject
                    ? `${humanize(item.report)} · ${humanize(item.subject)}`
                    : humanize(item.report),
              },
              { label: "Format", cell: (item) => item.format },
              { label: "Period", cell: exportPeriod },
              {
                label: "Created",
                cell: (item) => formatTimestamp(item.createdAt) || "—",
              },
              {
                label: "Status",
                cell: (item) => (
                  <span className="flex flex-col gap-1">
                    {exportFailed(item) ? (
                      <span className="inline-flex w-fit rounded-full bg-[#fdecec] px-2.5 py-1 text-xs font-semibold text-danger">
                        {exportStatusLabel(item)}
                      </span>
                    ) : (
                      <ReportPill tone={exportReady(item) ? "green" : "amber"}>
                        {exportStatusLabel(item)}
                      </ReportPill>
                    )}
                    {exportFailed(item) && exportFailureReason(item) ? (
                      <span className="text-xs">
                        {exportFailureReason(item)}
                      </span>
                    ) : null}
                  </span>
                ),
              },
              {
                label: "Action",
                cell: (item) =>
                  exportReady(item) ? (
                    <ActionButton
                      busy={
                        download.isPending && download.variables?.id === item.id
                      }
                      onClick={() => download.mutate(item)}
                    >
                      Download
                    </ActionButton>
                  ) : exportFailed(item) ? (
                    item.retryable === false ? (
                      "—"
                    ) : (
                      <ActionButton
                        busy={retry.isPending && retry.variables === item.id}
                        onClick={() => retry.mutate(item.id)}
                      >
                        Try again
                      </ActionButton>
                    )
                  ) : (
                    <ActionButton
                      busy={check.isPending && check.variables === item.id}
                      onClick={() => check.mutate(item.id)}
                    >
                      Check status
                    </ActionButton>
                  ),
              },
            ]}
          />
          {exports.data.pagination.totalPages > 1 ? (
            <div className="mt-3 flex justify-end">
              <Pagination
                page={page}
                pageCount={exports.data.pagination.totalPages}
                onChange={setPage}
              />
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}

function ActionButton({
  busy,
  onClick,
  children,
}: {
  busy: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-60"
    >
      {children}
    </button>
  );
}
