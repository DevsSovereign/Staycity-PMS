"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  exportFailed,
  exportFailureReason,
  exportReady,
  reportKeys,
  reportsApi,
  type ExportFormat,
  type ExportInput,
  type MetricDefinition,
  type ReportCatalogue,
  type ReportExport,
  type ReportPeriod,
  type ReportPeriodKey,
  type ReportPeriodQuery,
} from "@/lib/api/reports";
import { formatDateKey } from "@/lib/reports/format";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import { Banner, PeriodTrigger, periodTriggerClass } from "./report-parts";
import {
  definitionLabel,
  useDefinitions,
  useDownloadExport,
} from "./report-queries";

export function periodLabel(
  query: ReportPeriodQuery,
  period?: ReportPeriod | null,
) {
  if (period?.from && period.to) {
    const range =
      period.from === period.to
        ? formatDateKey(period.from)
        : `${formatDateKey(period.from)} – ${formatDateKey(period.to)}`;
    return period.key === "custom"
      ? range
      : `${period.label ?? humanize(period.key)} · ${range}`;
  }
  if (query.period === "custom" && query.from && query.to) {
    return `${formatDateKey(query.from)} – ${formatDateKey(query.to)}`;
  }
  return humanize(query.period);
}

export function PeriodPicker({
  catalogue,
  query,
  period,
  onChange,
}: {
  catalogue: ReportCatalogue;
  query: ReportPeriodQuery;
  period?: ReportPeriod | null;
  onChange: (
    period: ReportPeriodKey,
    range?: { from: string; to: string },
  ) => void;
}) {
  const label = periodLabel(query, period);
  return (
    <Menu
      floating
      panelRole="dialog"
      triggerLabel={`Period: ${label}`}
      triggerClassName={periodTriggerClass}
      trigger={<PeriodTrigger label={label} />}
      panelClassName="z-50 w-[300px] p-2"
    >
      {(close) => (
        <PeriodOptions
          catalogue={catalogue}
          query={query}
          onChange={(key, range) => {
            onChange(key, range);
            close();
          }}
        />
      )}
    </Menu>
  );
}

function PeriodOptions({
  catalogue,
  query,
  onChange,
}: {
  catalogue: ReportCatalogue;
  query: ReportPeriodQuery;
  onChange: (
    period: ReportPeriodKey,
    range?: { from: string; to: string },
  ) => void;
}) {
  const [custom, setCustom] = useState<ReportPeriodKey | null>(
    catalogue.periods.find(
      (item) => item.key === query.period && item.requiresDates,
    )?.key ?? null,
  );
  const [from, setFrom] = useState(query.from ?? "");
  const [to, setTo] = useState(query.to ?? "");
  const today = catalogue.property.today;

  return (
    <div>
      <ul>
        {catalogue.periods.map((item) => (
          <li key={item.key}>
            <button
              type="button"
              aria-pressed={
                item.key === query.period || item.key === custom || undefined
              }
              onClick={() =>
                item.requiresDates ? setCustom(item.key) : onChange(item.key)
              }
              className={cn(
                menuItemClasses,
                (custom ? item.key === custom : item.key === query.period) &&
                  "font-semibold text-brand-600",
              )}
            >
              {humanize(item.key)}
            </button>
          </li>
        ))}
      </ul>
      {custom ? (
        <div className="mt-2 border-t border-line px-1 pt-3 pb-1">
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={modalLabelClasses}>From</span>
              <input
                type="date"
                value={from}
                max={to || today}
                onChange={(event) => setFrom(event.target.value)}
                className={modalFieldClasses}
              />
            </label>
            <label>
              <span className={modalLabelClasses}>To</span>
              <input
                type="date"
                value={to}
                min={from || undefined}
                max={today}
                onChange={(event) => setTo(event.target.value)}
                className={modalFieldClasses}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={!from || !to}
            onClick={() => onChange(custom, { from, to })}
            className={cn(primaryButton, "mt-3 h-9 w-full text-[13px]")}
          >
            Apply
          </button>
        </div>
      ) : null}
    </div>
  );
}

function listText(value: string[] | string | undefined) {
  if (!value) return null;
  return Array.isArray(value) ? value.join(", ") : value;
}

function DefinitionBody({ definition }: { definition: MetricDefinition }) {
  const rows = [
    ["Unit", definition.unit ? humanize(definition.unit) : null],
    [
      "Basis",
      (definition.eventBasis ?? definition.basis)
        ? humanize(definition.eventBasis ?? definition.basis)
        : null,
    ],
    ["Includes", listText(definition.includes ?? definition.inclusions)],
    ["Excludes", listText(definition.excludes ?? definition.exclusions)],
    ["Denominator", definition.denominator ?? null],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <>
      {(definition.definition ?? definition.description) ? (
        <p className="mt-1 text-xs text-ink-muted">
          {definition.definition ?? definition.description}
        </p>
      ) : null}
      {rows.length ? (
        <dl className="mt-2 space-y-1 text-xs">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="shrink-0 font-semibold text-ink">{label}</dt>
              <dd className="text-ink-muted">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </>
  );
}

export function DefinitionPopover({
  definition,
}: {
  definition: MetricDefinition;
}) {
  const label = definitionLabel(definition);
  return (
    <Menu
      floating
      panelRole="dialog"
      triggerLabel={`What does ${label} mean?`}
      triggerClassName={cn(
        "inline-flex size-5 items-center justify-center rounded-full text-ink-muted hover:text-brand-600",
        focusRing,
      )}
      trigger={<Info className="size-3.5" aria-hidden="true" />}
      panelClassName="z-50 w-[300px] p-4"
    >
      {() => (
        <div>
          <p className="text-sm font-bold text-ink">{label}</p>
          <DefinitionBody definition={definition} />
        </div>
      )}
    </Menu>
  );
}

export function DefinitionsModal({ onClose }: { onClose: () => void }) {
  const definitions = useDefinitions();
  return (
    <Modal
      size="lg"
      onClose={onClose}
      title="How these metrics are calculated"
      description="Definitions, denominators and dates for the selected report."
    >
      {definitions.isPending ? (
        <PageSpinner />
      ) : definitions.isError ? (
        <LoadError
          error={definitions.error}
          onRetry={() => definitions.refetch()}
          retrying={definitions.isFetching}
          className="py-10"
        />
      ) : (
        <dl className="border-t border-line">
          {[...definitions.data.values()].map((item) => (
            <div key={item.key} className="border-b border-line py-4">
              <dt className="text-sm font-bold text-ink">
                {definitionLabel(item)}
              </dt>
              <dd>
                <DefinitionBody definition={item} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <ModalFooter className="mt-0 border-t-0">
        <ModalButton onClick={onClose} className="w-[140px]">
          Done
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function DefinitionsLink() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "rounded font-semibold text-brand-600 underline-offset-2 hover:underline",
          focusRing,
        )}
      >
        Definitions
      </button>
      {open ? <DefinitionsModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const formats: { value: ExportFormat; label: string; text: string }[] = [
  { value: "CSV", label: "CSV", text: "Complete filtered report rows" },
  {
    value: "PDF",
    label: "PDF summary",
    text: "Human-readable management report",
  },
];

export function exportStatusLabel(item: ReportExport) {
  if (exportReady(item)) return "Ready";
  if (exportFailed(item)) return "Failed";
  return humanize(item.status);
}

export function ExportButton(props: {
  title: string;
  description: string;
  input: Omit<ExportInput, "format" | "period" | "from" | "to">;
  query: ReportPeriodQuery;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(primaryButton, "h-11 min-w-[136px] px-6 text-sm")}
      >
        Export report
      </button>
      {open ? <ExportModal {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function ExportModal({
  title,
  description,
  input,
  query,
  onClose,
}: {
  title: string;
  description: string;
  input: Omit<ExportInput, "format" | "period" | "from" | "to">;
  query: ReportPeriodQuery;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const client = useQueryClient();
  const [format, setFormat] = useState<ExportFormat>("CSV");
  const [result, setResult] = useState<ReportExport | null>(null);
  const download = useDownloadExport();

  const settle = (item: ReportExport) => {
    setResult(item);
    client.invalidateQueries({ queryKey: reportKeys.exports(propertyId) });
  };

  const create = useMutation({
    mutationFn: () =>
      reportsApi.createExport(propertyId, {
        ...input,
        format,
        period: query.period ?? "last-30-days",
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    onSuccess: settle,
  });
  const retry = useMutation({
    mutationFn: (id: string) => reportsApi.retryExport(propertyId, id),
    onSuccess: settle,
  });
  const check = useMutation({
    mutationFn: (id: string) => reportsApi.exportStatus(propertyId, id),
    onSuccess: settle,
  });

  const pending =
    create.isPending ||
    retry.isPending ||
    check.isPending ||
    download.isPending;
  const error = create.error ?? retry.error ?? check.error ?? download.error;
  const ready = result ? exportReady(result) : false;
  const failed = result ? exportFailed(result) : false;

  return (
    <Modal
      size="lg"
      busy={pending}
      onClose={onClose}
      title={
        !result
          ? "Export report"
          : ready
            ? "Report ready"
            : failed
              ? "Unable to generate report"
              : "Preparing your report"
      }
      description={`${title} · ${description}`}
    >
      <div className="border-t border-line pt-5">
        {!result ? (
          <>
            <fieldset>
              <legend className="text-sm font-bold text-ink">
                Choose file format
              </legend>
              <div className="mt-3 flex flex-col gap-2">
                {formats.map((item) => (
                  <label
                    key={item.value}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                      format === item.value
                        ? "border-brand-500 bg-brand-50"
                        : "border-line hover:border-line-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="export-format"
                      value={item.value}
                      checked={format === item.value}
                      onChange={() => setFormat(item.value)}
                      className="size-4 accent-brand-500"
                    />
                    <span>
                      <span className="block text-[13px] font-bold text-ink">
                        {item.label}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {item.text}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-4 text-xs text-ink-muted">
              Includes selected filters, source dates, definitions and
              generation time. Only authorised report information is exported.
            </p>
          </>
        ) : (
          <>
            {ready ? (
              <Banner
                tone="success"
                title="Verified export successfully generated"
              >
                The file contains the authorised filtered dataset, including all
                rows rather than just this page.
              </Banner>
            ) : failed ? (
              <Banner tone="danger" title="Export not available">
                {exportFailureReason(result)}
              </Banner>
            ) : (
              <Banner title="Still preparing">
                You can check status. No completed file is available yet.
              </Banner>
            )}
            <dl className="mt-5 text-[13px]">
              {[
                ["Export reference", result.reference ?? result.id],
                ["Format", result.format],
                ["Status", exportStatusLabel(result)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                >
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="font-bold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <FormAlert error={error} className="mt-4" />
      </div>
      <ModalFooter className="mt-8">
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={pending}
          className="w-[140px]"
        >
          {result ? "Close" : "Cancel"}
        </ModalButton>
        {!result ? (
          <ModalButton
            pending={create.isPending}
            onClick={() => create.mutate()}
            className="w-[180px]"
          >
            Generate export
          </ModalButton>
        ) : ready ? (
          <ModalButton
            pending={download.isPending}
            onClick={() =>
              download.mutate(result, { onSuccess: () => onClose() })
            }
            className="w-[180px]"
          >
            Download {result.format}
          </ModalButton>
        ) : failed ? (
          result.retryable === false ? null : (
            <ModalButton
              pending={retry.isPending}
              onClick={() => retry.mutate(result.id)}
              className="w-[180px]"
            >
              Try again
            </ModalButton>
          )
        ) : (
          <ModalButton
            pending={check.isPending}
            onClick={() => check.mutate(result.id)}
            className="w-[180px]"
          >
            Check status
          </ModalButton>
        )}
      </ModalFooter>
    </Modal>
  );
}
