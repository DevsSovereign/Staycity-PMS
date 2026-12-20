"use client";

import { Fragment, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import type {
  MetricDefinition,
  ReportBlock,
  ReportPeriodQuery,
  ReportSectionData,
} from "@/lib/api/reports";
import { formatDateKey, formatMetric } from "@/lib/reports/format";
import { periodSearch } from "@/lib/reports/use-report-period";
import { cn } from "@/lib/utils/cn";
import { LineChart, chartColors, type LineSeries } from "./report-charts";
import { DefinitionPopover } from "./report-modals";
import {
  Banner,
  Panel,
  ReportPill,
  ReportTable,
  StatRows,
  TextLink,
} from "./report-parts";

type Definitions = Map<string, MetricDefinition> | undefined;

type Scalar = string | number | boolean | null;

const metaKeys = new Set([
  "key",
  "title",
  "label",
  "state",
  "note",
  "records",
  "description",
  "scope",
  "unit",
  "link",
  "links",
  "path",
]);

const sectionMetaKeys = new Set([
  "period",
  "generatedAt",
  "dataThrough",
  "sections",
  "exploreReports",
  "property",
  "permissions",
  "roles",
]);

const axisKeys = [
  "date",
  "day",
  "night",
  "from",
  "bucket",
  "week",
  "month",
  "period",
  "label",
];

const seriesColors = [
  chartColors.blue,
  chartColors.green,
  chartColors.orange,
  chartColors.purple,
];

export function labelOf(key: string) {
  return humanize(key.replace(/([a-z0-9])([A-Z])/g, "$1_$2"));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScalar(value: unknown): value is Scalar {
  return (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

function isBlock(value: unknown): value is ReportBlock {
  return isObject(value) && typeof value.state === "string";
}

function isNumeric(value: unknown) {
  return (
    (typeof value === "number" && Number.isFinite(value)) ||
    (typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value)))
  );
}

export function collectBlocks(data: ReportSectionData) {
  if (Array.isArray(data.sections)) {
    return data.sections.map((block, index) => ({
      key: block.key ?? String(index),
      block,
    }));
  }
  return Object.entries(data)
    .filter(([key, value]) => !sectionMetaKeys.has(key) && isBlock(value))
    .map(([key, value]) => ({ key, block: value as ReportBlock }));
}

function referenceOf(value: Record<string, unknown>) {
  for (const key of ["name", "title", "label", "reference", "id"]) {
    if (typeof value[key] === "string") return value[key] as string;
  }
  return null;
}

function cellValue(
  key: string,
  value: unknown,
  currency: string,
  definitions: Definitions,
) {
  if (isObject(value)) return referenceOf(value) ?? "—";
  if (Array.isArray(value))
    return value.filter(isScalar).map(String).join(", ") || "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return formatDateKey(value);
  if (typeof value === "string" && !isNumeric(value)) {
    return /^[A-Z0-9_]+$/.test(value) ? humanize(value) : value;
  }
  return formatMetric(key, value, currency, definitions?.get(key));
}

function MetricLabel({
  name,
  definitions,
}: {
  name: string;
  definitions: Definitions;
}) {
  const definition = definitions?.get(name);
  return (
    <span className="inline-flex items-center gap-1">
      {definition?.label ?? definition?.title ?? labelOf(name)}
      {definition ? <DefinitionPopover definition={definition} /> : null}
    </span>
  );
}

export function RowsTable({
  label,
  rows,
  currency,
  definitions,
}: {
  label: string;
  rows: Record<string, unknown>[];
  currency: string;
  definitions: Definitions;
}) {
  const keys: string[] = [];
  for (const row of rows.slice(0, 25)) {
    for (const [key, value] of Object.entries(row)) {
      if (keys.includes(key) || key === "id") continue;
      if (Array.isArray(value) && !value.every(isScalar)) continue;
      keys.push(key);
    }
  }
  const columns = keys.slice(0, 9).map((key) => ({
    label: definitions?.get(key)?.label ?? labelOf(key),
    strong: key === keys[0],
    cell: (item: { row: Record<string, unknown> }) =>
      cellValue(key, item.row[key], currency, definitions),
  }));
  return (
    <ReportTable
      label={label}
      columns={columns}
      rows={rows.map((row, index) => ({ row, index }))}
      rowKey={(item) => String(item.row.id ?? item.index)}
    />
  );
}

function seriesOf(rows: Record<string, unknown>[]) {
  if (rows.length < 2) return null;
  const axis = axisKeys.find((key) => rows.every((row) => key in row));
  if (!axis) return null;
  const numeric = Object.keys(rows[0]).filter(
    (key) =>
      key !== axis &&
      rows.every((row) => row[key] === null || isNumeric(row[key])),
  );
  if (numeric.length === 0) return null;
  return { axis, numeric: numeric.slice(0, 4) };
}

function SeriesChart({
  label,
  rows,
  axis,
  numeric,
  currency,
  definitions,
}: {
  label: string;
  rows: Record<string, unknown>[];
  axis: string;
  numeric: string[];
  currency: string;
  definitions: Definitions;
}) {
  const labels = rows.map((row) => {
    const value = row[axis];
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)
      ? formatDateKey(value).replace(/ \d{4}$/, "")
      : String(value ?? "");
  });
  const series: LineSeries[] = numeric.map((key, index) => ({
    id: `${label}-${key}`,
    label: definitions?.get(key)?.label ?? labelOf(key),
    color: seriesColors[index % seriesColors.length],
    markers: "all",
    hollow: true,
    values: rows.map((row) => (row[key] === null ? null : Number(row[key]))),
  }));
  return (
    <div className="mt-4">
      <LineChart
        label={label}
        labels={labels}
        tooltipTitle={(index) => labels[index]}
        verticalGrid={false}
        height={220}
        format={(value) =>
          formatMetric(
            numeric[0],
            value,
            currency,
            definitions?.get(numeric[0]),
          )
        }
        series={series}
      />
    </div>
  );
}

function BlockContent({
  value,
  currency,
  definitions,
  depth,
}: {
  value: Record<string, unknown>;
  currency: string;
  definitions: Definitions;
  depth: number;
}) {
  const scalars: { label: ReactNode; value: ReactNode; key: string }[] = [];
  const nested: ReactNode[] = [];

  for (const [key, item] of Object.entries(value)) {
    if (metaKeys.has(key)) continue;
    if (isScalar(item)) {
      scalars.push({
        key,
        label: <MetricLabel name={key} definitions={definitions} />,
        value: cellValue(key, item, currency, definitions),
      });
    } else if (Array.isArray(item)) {
      if (item.every(isScalar)) {
        scalars.push({
          key,
          label: <MetricLabel name={key} definitions={definitions} />,
          value: cellValue(key, item, currency, definitions),
        });
        continue;
      }
      const rows = item.filter(isObject);
      const series = seriesOf(rows);
      nested.push(
        <div key={key} className="mt-4">
          <h3 className="text-sm font-bold text-ink">{labelOf(key)}</h3>
          {rows.length === 0 ? (
            <p className="mt-2 text-[13px] text-ink-muted">—</p>
          ) : (
            <>
              {series ? (
                <SeriesChart
                  label={labelOf(key)}
                  rows={rows}
                  axis={series.axis}
                  numeric={series.numeric}
                  currency={currency}
                  definitions={definitions}
                />
              ) : null}
              <RowsTable
                label={labelOf(key)}
                rows={rows}
                currency={currency}
                definitions={definitions}
              />
            </>
          )}
        </div>,
      );
    } else if (isObject(item) && depth < 3) {
      nested.push(
        <div key={key} className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-ink">
              {typeof item.title === "string" ? item.title : labelOf(key)}
            </h3>
            {isBlock(item) ? <StatePill state={item.state} /> : null}
          </div>
          {isBlock(item) && item.state === "UNAVAILABLE" ? (
            <Unavailable note={item.note} />
          ) : isBlock(item) && item.state === "NOT_PERMITTED" ? null : (
            <>
              {isBlock(item) && item.note ? (
                <p className="mt-1 text-xs text-ink-muted">{item.note}</p>
              ) : null}
              <BlockContent
                value={item}
                currency={currency}
                definitions={definitions}
                depth={depth + 1}
              />
            </>
          )}
        </div>,
      );
    }
  }

  return (
    <>
      {scalars.length ? <StatRows rows={scalars} /> : null}
      {nested.map((node, index) => (
        <Fragment key={index}>{node}</Fragment>
      ))}
    </>
  );
}

export function StatePill({ state }: { state: string }) {
  if (state === "VERIFIED") return null;
  if (state === "PARTIAL") return <ReportPill tone="amber">Partial</ReportPill>;
  return (
    <span className="inline-flex rounded-full bg-[#fdecec] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-danger">
      {humanize(state)}
    </span>
  );
}

function Unavailable({
  note,
  onRetry,
  retrying,
}: {
  note?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center rounded-lg bg-[#f0f3f7] px-4 py-8 text-center">
      <CircleAlert className="size-5 text-danger" aria-hidden="true" />
      <p className="mt-2 text-[13px] font-semibold text-ink">
        Data unavailable
      </p>
      {note ? <p className="mt-1 text-xs text-ink-muted">{note}</p> : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-3 text-[13px] font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-60"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function BlockPanel({
  name,
  block,
  currency,
  definitions,
  query,
  onRetry,
  retrying,
}: {
  name: string;
  block: ReportBlock;
  currency: string;
  definitions: Definitions;
  query: ReportPeriodQuery;
  onRetry: () => void;
  retrying: boolean;
}) {
  const { routeKey } = useWorkspace();
  if (block.state === "NOT_PERMITTED") return null;
  const title = block.title ?? block.label ?? labelOf(name);
  const records = block.records;
  const recordsHref = records
    ? `/properties/${routeKey}/reports/records/${records.subject}${periodSearch(
        query,
      )}${
        records.filter
          ? (periodSearch(query) ? "&" : "?") +
            new URLSearchParams(records.filter).toString()
          : ""
      }`
    : null;

  return (
    <Panel
      title={title}
      description={
        typeof block.description === "string" ? block.description : undefined
      }
      aside={<StatePill state={block.state} />}
    >
      {block.state === "UNAVAILABLE" ? (
        <Unavailable note={block.note} onRetry={onRetry} retrying={retrying} />
      ) : (
        <>
          {block.note ? (
            <Banner
              tone={block.state === "PARTIAL" ? "warning" : "info"}
              title={humanize(block.state)}
              className="mt-3"
            >
              {block.note}
            </Banner>
          ) : null}
          <BlockContent
            value={block}
            currency={currency}
            definitions={definitions}
            depth={0}
          />
          {recordsHref ? (
            <TextLink href={recordsHref} className="mt-3">
              View records
            </TextLink>
          ) : null}
        </>
      )}
    </Panel>
  );
}

export function BlockGrid({ children }: { children: ReactNode }) {
  return (
    <div className={cn("mt-3 grid items-start gap-3 lg:grid-cols-2")}>
      {children}
    </div>
  );
}
