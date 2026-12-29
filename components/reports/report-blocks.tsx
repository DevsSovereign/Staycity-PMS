"use client";

import { Fragment, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { sectionRoutes } from "@/components/finance/finance-data";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import type {
  MetricDefinition,
  RecordSubject,
  ReportBlock,
  ReportMetric,
  ReportPeriodQuery,
  ReportSectionData,
} from "@/lib/api/reports";
import {
  formatDateKey,
  formatMetric,
  formatTimestamp,
} from "@/lib/reports/format";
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
  "reason",
  "unavailable",
  "records",
  "description",
  "scope",
  "unit",
  "basis",
  "currency",
  "link",
  "links",
  "path",
  "index",
]);

const sectionMetaKeys = new Set([
  "meta",
  "headlines",
  "period",
  "generatedAt",
  "dataThrough",
  "historyNote",
  "comparison",
  "currency",
  "sections",
  "exploreReports",
  "property",
  "permissions",
  "roles",
]);

const hiddenColumns = new Set(["id", "index", "link", "links", "comparison"]);

function isNoteKey(key: string) {
  return /(^note$|Note$|Unavailable$|unavailableReason$)/.test(key);
}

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

function isMetric(value: unknown): value is ReportMetric {
  return (
    isObject(value) &&
    typeof value.key === "string" &&
    typeof value.unit === "string" &&
    "value" in value
  );
}

function noteOf(value: Record<string, unknown>) {
  for (const key of ["note", "reason"]) {
    if (typeof value[key] === "string" && value[key]) return value[key];
  }
  return null;
}

function unavailableNotes(value: Record<string, unknown>) {
  if (!Array.isArray(value.unavailable)) return [];
  return value.unavailable
    .map((item) =>
      typeof item === "string"
        ? item
        : isObject(item)
          ? (["reason", "message", "note", "label", "key"]
              .map((key) => item[key])
              .find((entry) => typeof entry === "string") as string | undefined)
          : undefined,
    )
    .filter((item): item is string => Boolean(item));
}

type Link = { href: string; label: string };

function linkOf(
  value: Record<string, unknown>,
  routeKey: string,
  query: ReportPeriodQuery,
  can: (permission: string) => boolean,
): Link | null {
  const search = periodSearch(query);
  const withFilter = (filter: unknown) => {
    if (!isObject(filter)) return search;
    const params = new URLSearchParams(search.replace(/^\?/, ""));
    for (const [key, item] of Object.entries(filter)) {
      if (typeof item === "string" || typeof item === "number") {
        params.set(key, String(item));
      }
    }
    const text = params.toString();
    return text ? `?${text}` : "";
  };
  const records = isObject(value.records) ? value.records : null;
  if (records && typeof records.subject === "string") {
    return {
      href: `/properties/${routeKey}/reports/records/${records.subject}${withFilter(records.filter)}`,
      label: "View records",
    };
  }
  const link = isObject(value.link) ? value.link : null;
  if (!link) return null;
  if (typeof link.records === "string") {
    return {
      href: `/properties/${routeKey}/reports/records/${link.records as RecordSubject}${withFilter(link.filter)}`,
      label: "View records",
    };
  }
  if (link.module === "FINANCE" && typeof link.path === "string") {
    const route =
      sectionRoutes[link.path.replace(/^\//, "").toUpperCase()] ?? null;
    return route && can("finance.read")
      ? {
          href: `/properties/${routeKey}/finance/${route}`,
          label: "Open in Finance",
        }
      : null;
  }
  if (typeof link.report === "string") {
    return {
      href: `/properties/${routeKey}/reports/${link.report}${search}`,
      label: "Open report",
    };
  }
  return null;
}

function isNumeric(value: unknown) {
  return (
    (typeof value === "number" && Number.isFinite(value)) ||
    (typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value)))
  );
}

export type CollectedBlock = {
  key: string;
  block: ReportBlock;
  rows?: unknown[];
};

export function collectBlocks(data: ReportSectionData): CollectedBlock[] {
  if (Array.isArray(data.sections)) {
    return data.sections.map((block, index) => ({
      key: block.key ?? String(index),
      block,
    }));
  }
  const blocks: CollectedBlock[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (sectionMetaKeys.has(key) || isNoteKey(key)) continue;
    if (isObject(value)) {
      blocks.push({
        key,
        block: {
          ...value,
          state: typeof value.state === "string" ? value.state : "VERIFIED",
        } as ReportBlock,
      });
    } else if (Array.isArray(value)) {
      blocks.push({ key, block: { state: "VERIFIED" }, rows: value });
    } else if (typeof value === "number" || typeof value === "boolean") {
      blocks.push({ key, block: { state: "VERIFIED", [key]: value } });
    }
  }
  return blocks;
}

export function sectionNotes(data: ReportSectionData) {
  if (Array.isArray(data.sections)) return [];
  return Object.entries(data)
    .filter(
      ([key, value]) =>
        !sectionMetaKeys.has(key) &&
        isNoteKey(key) &&
        typeof value === "string" &&
        value.trim() !== "",
    )
    .map(([key, value]) => ({ key, text: value as string }));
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
  if (isMetric(value)) {
    return value.available === false || value.value === null
      ? "—"
      : formatMetric(value.key, value.value, value.currency ?? currency, {
          key: value.key,
          unit: value.unit,
        });
  }
  if (isObject(value)) return referenceOf(value) ?? "—";
  if (Array.isArray(value))
    return value.filter(isScalar).map(String).join(", ") || "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return formatDateKey(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value))
    return formatTimestamp(value);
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
  query,
}: {
  label: string;
  rows: Record<string, unknown>[];
  currency: string;
  definitions: Definitions;
  query?: ReportPeriodQuery;
}) {
  const { routeKey, can } = useWorkspace();
  const keys: string[] = [];
  for (const row of rows.slice(0, 25)) {
    for (const [key, value] of Object.entries(row)) {
      if (keys.includes(key) || hiddenColumns.has(key) || /Id$/.test(key))
        continue;
      if (Array.isArray(value) && !value.every(isScalar)) continue;
      keys.push(key);
    }
  }
  const links = query
    ? rows.map((row) => linkOf(row, routeKey, query, can))
    : rows.map(() => null);
  const columns: {
    label: string;
    strong: boolean;
    cell: (item: { row: Record<string, unknown>; index: number }) => ReactNode;
  }[] = keys.slice(0, 9).map((key) => ({
    label: definitions?.get(key)?.label ?? labelOf(key),
    strong: key === keys[0],
    cell: (item) => cellValue(key, item.row[key], currency, definitions),
  }));
  if (links.some(Boolean)) {
    columns.push({
      label: "Action",
      strong: false,
      cell: (item) => {
        const link = links[item.index];
        return link ? <TextLink href={link.href}>{link.label}</TextLink> : "";
      },
    });
  }
  return (
    <ReportTable
      label={label}
      columns={columns}
      rows={rows.map((row, index) => ({ row, index }))}
      rowKey={(item) => String(item.row.id ?? item.index)}
      resetKey={query ? periodSearch(query) : undefined}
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
      key !== "index" &&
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

function MetricValue({
  metric,
  currency,
}: {
  metric: ReportMetric;
  currency: string;
}) {
  const reason =
    metric.available === false || metric.value === null
      ? metric.unavailableReason
      : null;
  return (
    <span className="flex flex-col items-end text-right">
      {cellValue(metric.key, metric, currency, undefined)}
      {reason ? (
        <span className="mt-0.5 max-w-[260px] text-xs font-normal text-ink-muted">
          {reason}
        </span>
      ) : null}
    </span>
  );
}

function BlockContent({
  value,
  currency,
  definitions,
  depth,
  query,
}: {
  value: Record<string, unknown>;
  currency: string;
  definitions: Definitions;
  depth: number;
  query: ReportPeriodQuery;
}) {
  const { routeKey, can } = useWorkspace();
  const scalars: { label: ReactNode; value: ReactNode; key: string }[] = [];
  const nested: ReactNode[] = [];

  for (const [key, item] of Object.entries(value)) {
    if (metaKeys.has(key)) continue;
    if (isNoteKey(key)) {
      if (typeof item === "string" && item.trim() !== "") {
        nested.push(
          <p key={key} className="mt-3 text-xs text-ink-muted">
            {item}
          </p>,
        );
      }
      continue;
    }
    if (isMetric(item)) {
      const definition = definitions?.get(item.key);
      scalars.push({
        key,
        label: (
          <span className="inline-flex items-center gap-1">
            {labelOf(key) === labelOf(item.key) ? item.label : labelOf(key)}
            {definition ? <DefinitionPopover definition={definition} /> : null}
          </span>
        ),
        value: <MetricValue metric={item} currency={currency} />,
      });
      continue;
    }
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
                query={query}
              />
            </>
          )}
        </div>,
      );
    } else if (isObject(item) && depth < 3) {
      const link = linkOf(item, routeKey, query, can);
      const note = isBlock(item) ? noteOf(item) : null;
      nested.push(
        <div key={key} className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-ink">
              {typeof item.title === "string" ? item.title : labelOf(key)}
            </h3>
            {isBlock(item) ? <StatePill state={item.state} /> : null}
          </div>
          {typeof item.description === "string" ? (
            <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>
          ) : null}
          {isBlock(item) && item.state === "UNAVAILABLE" ? (
            <Unavailable note={note} />
          ) : isBlock(item) && item.state === "NOT_PERMITTED" ? null : (
            <>
              {note ? (
                <p className="mt-1 text-xs text-ink-muted">{note}</p>
              ) : null}
              <BlockContent
                value={item}
                currency={currency}
                definitions={definitions}
                depth={depth + 1}
                query={query}
              />
              {link ? (
                <TextLink href={link.href} className="mt-3">
                  {link.label}
                </TextLink>
              ) : null}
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
  rows,
  currency,
  definitions,
  query,
  onRetry,
  retrying,
}: {
  name: string;
  block: ReportBlock;
  rows?: unknown[];
  currency: string;
  definitions: Definitions;
  query: ReportPeriodQuery;
  onRetry: () => void;
  retrying: boolean;
}) {
  const { routeKey, can } = useWorkspace();
  if (block.state === "NOT_PERMITTED") return null;
  const title = block.title ?? block.label ?? labelOf(name);
  const link = linkOf(block, routeKey, query, can);
  const note = noteOf(block);
  const missing = unavailableNotes(block);

  return (
    <Panel
      title={title}
      description={
        typeof block.description === "string" ? block.description : undefined
      }
      aside={<StatePill state={block.state} />}
    >
      {block.state === "UNAVAILABLE" ? (
        <Unavailable note={note} onRetry={onRetry} retrying={retrying} />
      ) : (
        <>
          {note ? (
            <Banner
              tone={block.state === "PARTIAL" ? "warning" : "info"}
              title={humanize(block.state)}
              className="mt-3"
            >
              {note}
            </Banner>
          ) : null}
          {missing.length > 0 ? (
            <Banner tone="warning" title="Partial" className="mt-3">
              {missing.join(" ")}
            </Banner>
          ) : null}
          {rows ? (
            <RowsContent
              name={name}
              rows={rows}
              currency={currency}
              definitions={definitions}
              query={query}
            />
          ) : (
            <BlockContent
              value={block}
              currency={currency}
              definitions={definitions}
              depth={0}
              query={query}
            />
          )}
          {link ? (
            <TextLink href={link.href} className="mt-3">
              {link.label}
            </TextLink>
          ) : null}
        </>
      )}
    </Panel>
  );
}

function RowsContent({
  name,
  rows,
  currency,
  definitions,
  query,
}: {
  name: string;
  rows: unknown[];
  currency: string;
  definitions: Definitions;
  query: ReportPeriodQuery;
}) {
  if (rows.length === 0) {
    return <p className="mt-3 text-[13px] text-ink-muted">—</p>;
  }
  if (rows.every(isScalar)) {
    return (
      <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-ink">
        {rows.map((row, index) => (
          <li key={index}>{String(row ?? "—")}</li>
        ))}
      </ul>
    );
  }
  const objects = rows.filter(isObject);
  const series = seriesOf(objects);
  return (
    <>
      {series ? (
        <SeriesChart
          label={labelOf(name)}
          rows={objects}
          axis={series.axis}
          numeric={series.numeric}
          currency={currency}
          definitions={definitions}
        />
      ) : null}
      <RowsTable
        label={labelOf(name)}
        rows={objects}
        currency={currency}
        definitions={definitions}
        query={query}
      />
    </>
  );
}

export function BlockGrid({ children }: { children: ReactNode }) {
  return (
    <div className={cn("mt-3 grid items-start gap-3 lg:grid-cols-2")}>
      {children}
    </div>
  );
}
