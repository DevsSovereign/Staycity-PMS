import type { ReactNode } from "react";
import { ArrowRight, Check, Image as ImageIcon, Paperclip } from "lucide-react";
import Image from "next/image";
import type { Attachment, IssueEvent } from "@/lib/data/issue-details";
import { formatStamp } from "@/lib/data/issue-details";
import type { RoomBlock } from "@/lib/data/maintenance-issues";
import { cn } from "@/lib/utils/cn";

export const pillBase =
  "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap";

export const blockPills: Record<
  RoomBlock,
  { label: string; className: string }
> = {
  active: { label: "Active", className: "bg-[#fdecec] text-danger" },
  scheduled: { label: "Scheduled", className: "bg-brand-50 text-brand-600" },
  released: { label: "Released", className: "bg-success-50 text-success" },
  none: { label: "None", className: "bg-[#f2f4f7] text-ink-muted" },
};

export function BlockPill({ status }: { status: RoomBlock }) {
  const pill = blockPills[status];
  return <span className={cn(pillBase, pill.className)}>{pill.label}</span>;
}

export function DirtyPill() {
  return (
    <span className={cn(pillBase, "bg-[#fef3e6] text-[#c2620a]")}>Dirty</span>
  );
}

export function Card({
  title,
  icon,
  action,
  tone = "default",
  children,
  className,
}: {
  title: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
  className?: string;
}) {
  const danger = tone === "danger";
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border bg-surface",
        danger ? "border-[#f6c9c7]" : "border-line",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-3 px-4 pt-4 sm:px-5",
          danger && "bg-[#fdecec] pb-3",
        )}
      >
        <h2
          className={cn(
            "flex items-center gap-2 text-lg font-bold",
            danger ? "text-danger" : "text-ink",
          )}
        >
          {icon}
          {title}
        </h2>
        {action}
      </div>
      <div className="px-4 pt-3 pb-4 sm:px-5 sm:pb-5">{children}</div>
    </section>
  );
}

export function Fact({
  icon,
  label,
  value,
}: {
  icon?: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {icon ? <span className="mt-0.5 text-ink-muted">{icon}</span> : null}
      <div className="min-w-0">
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="mt-0.5 text-[13px] font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}

export function FactRow({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-line [&>*:last-child]:pl-4 [&>*:first-child]:pr-4">
      {children}
    </div>
  );
}

const boxTones = {
  info: "border-brand-500/15 bg-brand-50",
  warning: "border-[#f7d9a4] bg-[#fef6e7]",
  danger: "border-[#f6c9c7] bg-[#fdecec]",
  success: "border-[#bfe5cc] bg-success-50",
};

export function InfoBox({
  tone,
  icon,
  title,
  aside,
  children,
  className,
}: {
  tone: keyof typeof boxTones;
  icon?: ReactNode;
  title?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-lg border px-3.5 py-3",
        boxTones[tone],
        className,
      )}
    >
      {icon ? <span className="mt-0.5 shrink-0">{icon}</span> : null}
      <div className="min-w-0 flex-1">
        {title ? (
          <p className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-ink">
            {title}
          </p>
        ) : null}
        {children ? (
          <div
            className={cn("text-xs text-ink-muted", Boolean(title) && "mt-1")}
          >
            {children}
          </div>
        ) : null}
      </div>
      {aside}
    </div>
  );
}

export function Transition({ from, to }: { from: ReactNode; to: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {from}
      <ArrowRight className="size-4 text-ink" aria-hidden="true" />
      {to}
    </div>
  );
}

export function formatSize(bytes: number) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

export function fileKind(name: string) {
  return name.split(".").pop()?.toUpperCase() ?? "FILE";
}

export function AttachmentItem({ file }: { file: Attachment }) {
  const isImage =
    file.type.startsWith("image/") ||
    /\.(jpe?g|png|gif|webp)$/i.test(file.name);
  return (
    <li className="flex items-center gap-4">
      <span className="relative flex h-28 w-44 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-[#e8eef6] to-[#d5dfec] text-[#8193ab]">
        {file.url && isImage ? (
          <Image
            src={file.url}
            alt={file.name}
            fill
            unoptimized
            sizes="176px"
            className="object-cover"
          />
        ) : isImage ? (
          <ImageIcon className="size-8" strokeWidth={1.25} aria-hidden="true" />
        ) : (
          <Paperclip className="size-7" strokeWidth={1.25} aria-hidden="true" />
        )}
      </span>
      <span className="min-w-0 text-[13px] text-ink-muted">
        <span className="font-semibold text-ink">{file.name}</span> ·{" "}
        {fileKind(file.name)} · {formatSize(file.size)}
      </span>
    </li>
  );
}

const resolvedKinds = new Set(["resolved", "released", "handoff"]);

export function Timeline({
  events,
  resolved,
}: {
  events: IssueEvent[];
  resolved: boolean;
}) {
  const resolvedIndex = resolved
    ? events.findIndex((event) => event.kind === "resolved")
    : -1;
  return (
    <ol>
      {events.map((event, index) => {
        const last = index === events.length - 1;
        const done = index <= resolvedIndex && resolvedKinds.has(event.kind);
        const initial = event.kind === "reported" && events.length > 1;
        return (
          <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!last ? (
              <span
                aria-hidden="true"
                className="absolute top-4 bottom-0 left-[7px] w-px bg-line-strong"
              />
            ) : null}
            <span
              aria-hidden="true"
              className={cn(
                "relative mt-0.5 flex size-[15px] shrink-0 items-center justify-center rounded-full",
                done
                  ? "bg-success text-white"
                  : initial
                    ? "border-2 border-ink-placeholder bg-surface"
                    : resolved
                      ? "border-2 border-brand-500 bg-surface"
                      : "border-[3px] border-brand-50 bg-brand-500 ring-1 ring-brand-500/30",
              )}
            >
              {done ? <Check className="size-2.5" strokeWidth={3} /> : null}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">
                {event.title}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {formatStamp(event.at)} · {event.by}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
