"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils/cn";

export const chartColors = {
  blue: "#006bb9",
  sky: "#5cb8f2",
  gray: "#667185",
  red: "#f04438",
  orange: "#f79009",
  green: "#17b26a",
  amber: "#f0a01a",
  previous: "#a9cbe8",
  purple: "#8064b8",
  slate: "#98a2b3",
};

const gridColor = "#eef0f3";
const axisText = "#667185";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width)),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function ticksWith(max: number, count: number) {
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10]
      .map((factor) => factor * power)
      .find((value) => value >= raw) ?? 10 * power;
  return Array.from({ length: count + 1 }, (_, index) => round(step * index));
}

export function niceTicks(max: number) {
  if (max <= 0) return [0, 1];
  return [4, 5, 3]
    .map((count) => ticksWith(max, count))
    .reduce((best, ticks) => (ticks.at(-1)! < best.at(-1)! ? ticks : best));
}

const round = (value: number) => Math.round(value * 100) / 100;

export function xTickIndexes(length: number) {
  const marks = [0, 6, 13, 20, length - 1];
  return marks.filter(
    (value, index) => value < length && marks.indexOf(value) === index,
  );
}

export function Legend({
  items,
  className,
  shape = "dot",
}: {
  items: { label: string; color: string; hollow?: boolean }[];
  className?: string;
  shape?: "dot" | "square";
}) {
  return (
    <ul
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}
    >
      {items.map((item) => (
        <li
          key={item.label}
          className="flex items-center gap-1.5 text-xs text-ink-muted"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5",
              shape === "dot" ? "rounded-full" : "rounded-[2px]",
            )}
            style={
              item.hollow
                ? { border: `1.5px solid ${item.color}` }
                : { backgroundColor: item.color }
            }
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function Tooltip({
  x,
  width,
  title,
  rows,
}: {
  x: number;
  width: number;
  title: string;
  rows: { label: string; value: string; color: string }[];
}) {
  const boxWidth = 196;
  const left = Math.min(Math.max(x - boxWidth / 2, 0), width - boxWidth);
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-surface px-3 py-2 shadow-lg shadow-ink/10"
      style={{ left, width: boxWidth }}
    >
      <p className="text-[11px] font-semibold text-ink-muted">{title}</p>
      <ul className="mt-1 flex flex-col gap-1">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-3 text-xs"
          >
            <span className="flex items-center gap-1.5 text-ink-muted">
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              {row.label}
            </span>
            <span className="font-semibold text-ink">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Frame = {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

function frameFor(width: number, height: number): Frame {
  return { width, height, left: 40, right: 12, top: 12, bottom: 28 };
}

function Axes({
  frame,
  yTicks,
  yMax,
  format,
  xLabels,
  xAt,
  verticalGrid,
  anchorEdges,
}: {
  frame: Frame;
  yTicks: number[];
  yMax: number;
  format: (value: number) => string;
  xLabels: { index: number; label: string }[];
  xAt: (index: number) => number;
  verticalGrid: boolean;
  anchorEdges: boolean;
}) {
  const { left, right, top, bottom, width, height } = frame;
  const plotHeight = height - top - bottom;
  return (
    <g>
      {yTicks.map((tick) => {
        const y = top + plotHeight - (tick / yMax) * plotHeight;
        return (
          <g key={tick}>
            <line
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
              stroke={gridColor}
            />
            <text
              x={left - 8}
              y={y}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize="11"
              fill={axisText}
            >
              {format(tick)}
            </text>
          </g>
        );
      })}
      {xLabels.map(({ index, label }) => (
        <g key={index}>
          {verticalGrid ? (
            <line
              x1={xAt(index)}
              x2={xAt(index)}
              y1={top}
              y2={top + plotHeight}
              stroke={gridColor}
            />
          ) : null}
          <text
            x={xAt(index)}
            y={height - 8}
            textAnchor={
              index === 0 && anchorEdges
                ? "start"
                : index === xLabels.at(-1)!.index && anchorEdges
                  ? "end"
                  : "middle"
            }
            fontSize="11"
            fill={axisText}
          >
            {label}
          </text>
        </g>
      ))}
    </g>
  );
}

export type LineSeries = {
  id: string;
  label: string;
  color: string;
  values: (number | null)[];
  area?: boolean;
  dashed?: boolean;
  markers?: boolean | "all";
  hollow?: boolean;
};

function segments(values: (number | null)[]) {
  const runs: { index: number; value: number }[][] = [];
  let current: { index: number; value: number }[] = [];
  values.forEach((value, index) => {
    if (value === null) {
      if (current.length) runs.push(current);
      current = [];
    } else current.push({ index, value });
  });
  if (current.length) runs.push(current);
  return runs;
}

export function LineChart({
  series,
  labels,
  tooltipTitle,
  yMax,
  format,
  height = 230,
  label,
  allTicks = false,
  verticalGrid = true,
  onSelect,
}: {
  series: LineSeries[];
  labels: string[];
  tooltipTitle: (index: number) => string;
  yMax?: number;
  format: (value: number) => string;
  height?: number;
  label: string;
  allTicks?: boolean;
  verticalGrid?: boolean;
  onSelect?: (index: number) => void;
}) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const peak = Math.max(
    1,
    ...series.flatMap((item) =>
      item.values.filter((value): value is number => value !== null),
    ),
  );
  const yTicks = yMax ? niceTicks(yMax) : niceTicks(peak * 1.1);
  const top = yTicks.at(-1)!;
  const frame = frameFor(width, height);
  const plotWidth = width - frame.left - frame.right;
  const plotHeight = height - frame.top - frame.bottom;
  const count = labels.length;
  const xAt = (index: number) =>
    frame.left + (count <= 1 ? 0 : (index / (count - 1)) * plotWidth);
  const yAt = (value: number) =>
    frame.top + plotHeight - (value / top) * plotHeight;
  const xLabels = (
    allTicks ? labels.map((_, index) => index) : xTickIndexes(count)
  ).map((index) => ({
    index,
    label: labels[index],
  }));

  const onMove = (event: PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    const index = Math.round(ratio * (count - 1));
    const hasValue = series.some((item) => item.values[index] !== null);
    setHover(hasValue ? index : null);
  };

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 ? (
        <>
          <svg width={width} height={height} role="img" aria-label={label}>
            <defs>
              {series
                .filter((item) => item.area)
                .map((item) => (
                  <linearGradient
                    key={item.id}
                    id={`fill-${item.id}`}
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={item.color}
                      stopOpacity="0.28"
                    />
                    <stop
                      offset="100%"
                      stopColor={item.color}
                      stopOpacity="0.04"
                    />
                  </linearGradient>
                ))}
            </defs>
            <Axes
              frame={frame}
              yTicks={yTicks}
              yMax={top}
              format={format}
              xLabels={xLabels}
              xAt={xAt}
              verticalGrid={verticalGrid}
              anchorEdges
            />
            {series.map((item) =>
              segments(item.values).map((run) => {
                const line = run
                  .map(
                    (point, index) =>
                      `${index ? "L" : "M"}${xAt(point.index)},${yAt(point.value)}`,
                  )
                  .join(" ");
                const base = frame.top + plotHeight;
                return (
                  <g key={`${item.id}-${run[0].index}`}>
                    {item.area ? (
                      <path
                        d={`${line} L${xAt(run.at(-1)!.index)},${base} L${xAt(run[0].index)},${base} Z`}
                        fill={`url(#fill-${item.id})`}
                      />
                    ) : null}
                    <path
                      d={line}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      strokeDasharray={item.dashed ? "5 4" : undefined}
                    />
                    {item.markers
                      ? run
                          .filter(
                            (point) =>
                              item.markers === "all" || point.index % 3 === 2,
                          )
                          .map((point) => (
                            <circle
                              key={point.index}
                              cx={xAt(point.index)}
                              cy={yAt(point.value)}
                              r="4"
                              fill={item.hollow ? "#fff" : item.color}
                              stroke={item.hollow ? item.color : "#fff"}
                              strokeWidth="2"
                            />
                          ))
                      : null}
                  </g>
                );
              }),
            )}
            {hover !== null ? (
              <g>
                <line
                  x1={xAt(hover)}
                  x2={xAt(hover)}
                  y1={frame.top}
                  y2={frame.top + plotHeight}
                  stroke={chartColors.blue}
                  strokeDasharray="3 3"
                />
                {series.map((item) =>
                  item.values[hover] !== null ? (
                    <circle
                      key={item.id}
                      cx={xAt(hover)}
                      cy={yAt(item.values[hover]!)}
                      r="5"
                      fill={item.color}
                      stroke="#fff"
                      strokeWidth="2"
                    />
                  ) : null,
                )}
              </g>
            ) : null}
            <rect
              x={frame.left}
              y={frame.top}
              width={Math.max(plotWidth, 0)}
              height={plotHeight}
              fill="transparent"
              className={onSelect ? "cursor-pointer" : undefined}
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
              onClick={() => {
                if (onSelect && hover !== null) onSelect(hover);
              }}
            />
          </svg>
          {hover !== null ? (
            <Tooltip
              x={xAt(hover)}
              width={width}
              title={tooltipTitle(hover)}
              rows={series
                .filter((item) => item.values[hover] !== null)
                .map((item) => ({
                  label: item.label,
                  value: format(item.values[hover]!),
                  color: item.color,
                }))}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export type BarSeries = {
  id: string;
  label: string;
  color: string;
  values: (number | null)[];
};

export function BarChart({
  series,
  labels,
  tooltipTitle,
  stacked = false,
  yMax,
  format,
  height = 230,
  label,
  allTicks = false,
  maxBarWidth,
  valueLabels = false,
  onSelect,
  tooltipExtra,
}: {
  series: BarSeries[];
  labels: string[];
  tooltipTitle: (index: number) => string;
  stacked?: boolean;
  yMax?: number;
  format: (value: number) => string;
  height?: number;
  label: string;
  allTicks?: boolean;
  maxBarWidth?: number;
  valueLabels?: boolean;
  onSelect?: (index: number) => void;
  tooltipExtra?: (
    index: number,
  ) => { label: string; value: string; color: string }[];
}) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const count = labels.length;
  const totals = labels.map((_, index) =>
    stacked
      ? series.reduce((sum, item) => sum + (item.values[index] ?? 0), 0)
      : Math.max(0, ...series.map((item) => item.values[index] ?? 0)),
  );
  const yTicks = yMax
    ? niceTicks(yMax)
    : niceTicks(Math.max(1, ...totals) * 1.1);
  const top = yTicks.at(-1)!;
  const frame = frameFor(width, height);
  const plotWidth = width - frame.left - frame.right;
  const plotHeight = height - frame.top - frame.bottom;
  const slot = count ? plotWidth / count : 0;
  const groupWidth = Math.max(
    4,
    Math.min(maxBarWidth ?? (stacked ? 16 : 30), slot * (stacked ? 0.7 : 0.78)),
  );
  const barWidth = stacked ? groupWidth : (groupWidth - 2) / series.length;
  const xCenter = (index: number) => frame.left + slot * index + slot / 2;
  const heightOf = (value: number) => (value / top) * plotHeight;
  const base = frame.top + plotHeight;
  const xLabels = (
    allTicks ? labels.map((_, index) => index) : xTickIndexes(count)
  ).map((index) => ({ index, label: labels[index] }));
  const radius = Math.min(4, barWidth / 2);

  const barPath = (
    x: number,
    y: number,
    w: number,
    h: number,
    rounded: boolean,
  ) => {
    if (h <= 0) return "";
    const r = rounded ? Math.min(radius, h) : 0;
    return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
  };

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 ? (
        <>
          <svg width={width} height={height} role="img" aria-label={label}>
            <Axes
              frame={frame}
              yTicks={yTicks}
              yMax={top}
              format={format}
              xLabels={xLabels}
              xAt={xCenter}
              verticalGrid={false}
              anchorEdges={false}
            />
            {labels.map((_, index) => {
              const center = xCenter(index);
              const faded = hover !== null && hover !== index;
              if (stacked) {
                let cursor = base;
                const visible = series.filter(
                  (item) => (item.values[index] ?? 0) > 0,
                );
                return (
                  <g key={index} opacity={faded ? 0.45 : 1}>
                    {visible.map((item, position) => {
                      const h = heightOf(item.values[index] ?? 0);
                      const y = cursor - h;
                      cursor = y;
                      const isTop = position === visible.length - 1;
                      return (
                        <path
                          key={item.id}
                          d={barPath(
                            center - groupWidth / 2,
                            y + (isTop ? 0 : 1),
                            groupWidth,
                            h - (isTop ? 0 : 1) - (position === 0 ? 0 : 1),
                            isTop,
                          )}
                          fill={item.color}
                        />
                      );
                    })}
                  </g>
                );
              }
              return (
                <g key={index} opacity={faded ? 0.45 : 1}>
                  {series.map((item, position) => {
                    const value = item.values[index];
                    if (value === null) return null;
                    const h = heightOf(value);
                    const x =
                      center - groupWidth / 2 + position * (barWidth + 2);
                    return (
                      <g key={item.id}>
                        <path
                          d={barPath(x, base - h, barWidth, h, true)}
                          fill={item.color}
                        />
                        {valueLabels ? (
                          <text
                            x={x + barWidth / 2}
                            y={base - h - 6}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="600"
                            fill="#101928"
                          >
                            {format(value)}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {labels.map((_, index) => (
              <rect
                key={index}
                x={frame.left + slot * index}
                y={frame.top}
                width={slot}
                height={plotHeight}
                fill="transparent"
                className={onSelect ? "cursor-pointer" : undefined}
                onClick={() => onSelect?.(index)}
                onPointerEnter={() =>
                  setHover(
                    series.some((item) => item.values[index] !== null)
                      ? index
                      : null,
                  )
                }
                onPointerLeave={() => setHover(null)}
              />
            ))}
          </svg>
          {hover !== null ? (
            <Tooltip
              x={xCenter(hover)}
              width={width}
              title={tooltipTitle(hover)}
              rows={[
                ...series.map((item) => ({
                  label: item.label,
                  value: format(item.values[hover] ?? 0),
                  color: item.color,
                })),
                ...(tooltipExtra?.(hover) ?? []),
              ]}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
