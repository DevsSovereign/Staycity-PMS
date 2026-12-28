"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { humanize } from "@/lib/api/labels";
import { cn } from "@/lib/utils/cn";
import { Callout } from "./front-desk-parts";

export function StayBox({
  guest,
  reference,
  line,
}: {
  guest: string;
  reference: string;
  line?: string;
}) {
  return (
    <div className="rounded-lg bg-[#eaf2fb] px-3.5 py-2.5">
      <p className="text-[13px] font-semibold text-ink">
        {guest} · {reference}
      </p>
      {line ? <p className="mt-0.5 text-xs text-ink-muted">{line}</p> : null}
    </div>
  );
}

export function Facts({
  rows,
  className,
  children,
}: {
  rows: [string, ReactNode][];
  className?: string;
  children?: ReactNode;
}) {
  return (
    <dl className={cn("rounded-lg border border-line px-3.5 py-2", className)}>
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex items-center justify-between gap-3 py-1 text-xs"
        >
          <dt className="text-ink-muted">{label}</dt>
          <dd className="text-right font-semibold text-ink">{value}</dd>
        </div>
      ))}
      {children}
    </dl>
  );
}

export function Note({
  tone,
  title,
  icon,
  className,
  children,
}: {
  tone: "info" | "warning" | "danger" | "success";
  title?: string;
  icon?: LucideIcon;
  className?: string;
  children?: ReactNode;
}) {
  const color =
    tone === "info"
      ? "text-brand-600"
      : tone === "warning"
        ? "text-[#b25e09]"
        : tone === "success"
          ? "text-[#167a3e]"
          : "text-danger";
  return (
    <Callout tone={tone} title={title} icon={icon} className={className}>
      {children ? (
        <span className={cn("text-xs", color)}>{children}</span>
      ) : null}
    </Callout>
  );
}

export function TinyPill({
  tone,
  children,
}: {
  tone: "green" | "amber" | "blue" | "gray" | "red";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold whitespace-nowrap",
        {
          green: "bg-success-50 text-[#167a3e]",
          amber: "bg-[#fef3e6] text-[#b25e09]",
          blue: "bg-brand-50 text-brand-600",
          gray: "bg-[#eef1f5] text-ink-muted",
          red: "bg-[#fdecec] text-danger",
        }[tone],
      )}
    >
      {children}
    </span>
  );
}

const requestTones: Record<string, "green" | "amber" | "blue" | "gray"> = {
  NEW: "blue",
  IN_PROGRESS: "blue",
  AWAITING_GUEST: "amber",
  WAITING_FOR_SUPPORT: "amber",
  RESOLVED: "green",
  CLOSED: "gray",
};

export function RequestPill({ status }: { status: string }) {
  return (
    <TinyPill tone={requestTones[status] ?? "gray"}>
      {humanize(status) || "—"}
    </TinyPill>
  );
}

export function Highlight({
  label,
  value,
  tone = "amber",
}: {
  label: string;
  value: ReactNode;
  tone?: "amber" | "blue";
}) {
  return (
    <div
      className={cn(
        "mt-1 flex items-center justify-between gap-3 rounded-md px-3 py-2",
        tone === "amber"
          ? "bg-[#fef3e6] text-[#b25e09]"
          : "bg-[#eaf2fb] text-brand-600",
      )}
    >
      <span className="text-xs font-semibold">{label}</span>
      <span className="text-[15px] font-bold">{value}</span>
    </div>
  );
}
