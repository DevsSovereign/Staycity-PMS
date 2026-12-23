"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Image as ImageIcon,
  FileText,
  Info,
  LoaderCircle,
  Pencil,
  Plus,
  BedDouble,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Activity } from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import { UPLOAD_LIMITS, uploadPropertyAssets } from "@/lib/api/upload";
import { useOptionRange } from "@/lib/api/use-options";
import { stamp } from "@/lib/front-desk/format";
import { longStamp } from "@/lib/rooms/format";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { focusRing } from "../maintenance/maintenance-parts";

export const cardClasses =
  "rounded-xl border border-line bg-surface p-4 sm:p-5";

export const linkClasses = cn(
  "inline-flex items-center gap-1 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700",
  focusRing,
);

export const smallOutlineButton = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-60",
  focusRing,
);

export const fieldLabel = "mb-1.5 block text-[13px] font-semibold text-ink";

export const fieldInput =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500 aria-invalid:border-danger disabled:bg-field disabled:text-ink-muted";

export function Breadcrumb({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1 text-[13px] font-semibold"
    >
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 ? (
            <span aria-hidden="true" className="px-0.5 text-ink-muted">
              /
            </span>
          ) : null}
          {item.href ? (
            <Link
              href={item.href}
              className={cn(
                "rounded text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="text-brand-600">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

const pillTones = {
  green: "bg-success-50 text-success",
  blue: "bg-brand-50 text-brand-700",
  amber: "bg-[#fef3e6] text-[#b25e09]",
  red: "bg-[#fdecec] text-danger",
  gray: "bg-[#f2f4f7] text-ink-muted",
};

export type PillTone = keyof typeof pillTones;

export function Pill({
  tone,
  children,
}: {
  tone: PillTone;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap",
        pillTones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function CheckChips({ items }: { items: string[] }) {
  return (
    <ul className="mt-2.5 flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="inline-flex h-7 items-center gap-1.5 rounded-full bg-brand-50 px-3 text-xs text-ink"
        >
          <Check
            className="size-3.5 text-brand-600"
            strokeWidth={2}
            aria-hidden="true"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 space-y-1 text-[13px] text-ink">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span aria-hidden="true">•</span>
          {item}
        </li>
      ))}
    </ul>
  );
}

const noteTones = {
  info: {
    box: "border-brand-500/15 bg-brand-50",
    title: "text-ink",
    icon: "text-brand-600",
  },
  warning: {
    box: "border-[#f5c77e]/60 bg-[#fef6e7]",
    title: "text-[#b25e09]",
    icon: "text-[#b25e09]",
  },
  success: {
    box: "border-success/20 bg-success-50",
    title: "text-success",
    icon: "text-success",
  },
  danger: {
    box: "border-danger/20 bg-[#fdecec]",
    title: "text-danger",
    icon: "text-danger",
  },
};

export function Note({
  tone,
  title,
  children,
  className,
}: {
  tone: keyof typeof noteTones;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const styles = noteTones[tone];
  const Icon = tone === "warning" || tone === "danger" ? CircleAlert : Info;
  return (
    <div
      role={tone === "danger" ? "alert" : "note"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3",
        styles.box,
        className,
      )}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", styles.icon)}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className={cn("text-[13px] font-semibold", styles.title)}>{title}</p>
        <div className="mt-0.5 text-xs text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

export function SummaryRows({
  rows,
  className,
}: {
  rows: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn("divide-y divide-line", className)}>
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between gap-4 py-3 text-[13px]"
        >
          <dt className="text-ink-muted">{row.label}</dt>
          <dd className="text-right font-semibold text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TypePhoto({
  url,
  alt,
  sizes,
  className,
  priority,
}: {
  url: string | undefined;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <span className={cn("relative block overflow-hidden bg-canvas", className)}>
      {url ? (
        <Image
          src={url}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized
          className="object-cover"
        />
      ) : null}
    </span>
  );
}

export function PhotoCard({
  url,
  label,
  onOpen,
  onRemove,
}: {
  url: string;
  label: string;
  onOpen?: () => void;
  onRemove?: () => void;
}) {
  const footer = (
    <span className="flex items-center justify-between gap-2 px-2.5 py-2">
      <span className="truncate text-xs font-semibold text-ink">{label}</span>
      {onOpen ? (
        <ChevronRight
          className="size-4 shrink-0 text-ink-muted"
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
  if (onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${label}`}
        className={cn(
          "block w-full overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-brand-500/40",
          focusRing,
        )}
      >
        <TypePhoto
          url={url}
          alt={label}
          sizes="(min-width: 1024px) 22vw, 45vw"
          className="aspect-[16/10] w-full"
        />
        {footer}
      </button>
    );
  }
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <TypePhoto
        url={url}
        alt={label}
        sizes="(min-width: 1024px) 18vw, 45vw"
        className="aspect-[16/10] w-full"
      />
      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
        <span className="truncate text-xs font-semibold text-ink">{label}</span>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${label}`}
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded bg-[#f2f4f7] text-ink-muted transition-colors hover:bg-[#fdecec] hover:text-danger",
              focusRing,
            )}
          >
            <X className="size-3" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function usePhotoSlots(count: number) {
  const limits = useOptionRange("inventory.photoLimits");
  const open = limits
    ? Math.max(limits.max - count, 0)
    : UPLOAD_LIMITS.maxFiles;
  return { limits, open: Math.min(open, UPLOAD_LIMITS.maxFiles) };
}

export function AddPhotoTile({
  count,
  onAdd,
}: {
  count: number;
  onAdd: (urls: string[]) => void;
}) {
  const { propertyId } = useWorkspace();
  const input = useRef<HTMLInputElement>(null);
  const { open } = usePhotoSlots(count);
  const upload = useMutation({
    mutationFn: (files: File[]) => uploadPropertyAssets(propertyId, files),
    onSuccess: (files) => onAdd(files.map((file) => file.url)),
  });

  return (
    <>
      <button
        type="button"
        disabled={open === 0 || upload.isPending}
        aria-busy={upload.isPending || undefined}
        onClick={() => input.current?.click()}
        className={cn(
          "flex min-h-[132px] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-brand-500/40 bg-brand-50/40 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-60",
          focusRing,
        )}
      >
        {upload.isPending ? (
          <LoaderCircle className="size-5 animate-spin" aria-label="Loading" />
        ) : (
          <>
            <Plus className="size-5" aria-hidden="true" />
            Add photos
          </>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []).slice(0, open);
          event.target.value = "";
          if (files.length) upload.mutate(files);
        }}
      />
      <FormAlert error={upload.error} className="mt-2" />
    </>
  );
}

export function photoLabel(index: number) {
  return `Photo ${index + 1}`;
}

export function GalleryModal({
  name,
  images,
  start,
  onClose,
}: {
  name: string;
  images: string[];
  start: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const current = images[index];
  const windowStart = Math.min(
    Math.max(index - 1, 0),
    Math.max(images.length - 4, 0),
  );
  const visible = images.slice(windowStart, windowStart + 4);

  return (
    <Modal
      onClose={onClose}
      title={`${name} photos`}
      description={`${photoLabel(index)} · ${index + 1} of ${images.length}`}
      size="xl"
    >
      <TypePhoto
        url={current}
        alt={photoLabel(index)}
        sizes="680px"
        className="aspect-[16/9] w-full rounded-lg"
        priority
      />
      <ul className="mt-3 grid grid-cols-4 gap-2.5">
        {visible.map((url, offset) => {
          const position = windowStart + offset;
          return (
            <li key={`${url}-${position}`}>
              <button
                type="button"
                onClick={() => setIndex(position)}
                aria-label={`Show ${photoLabel(position)}`}
                aria-current={position === index || undefined}
                className={cn(
                  "block w-full overflow-hidden rounded-lg border text-left transition-colors",
                  position === index
                    ? "border-brand-500 ring-2 ring-brand-500/20"
                    : "border-line hover:border-brand-500/40",
                  focusRing,
                )}
              >
                <TypePhoto
                  url={url}
                  alt={photoLabel(position)}
                  sizes="160px"
                  className="aspect-[16/10] w-full"
                />
                <span className="flex items-center justify-between gap-1 px-2 py-1.5">
                  <span className="truncate text-[11px] font-semibold text-ink">
                    {photoLabel(position)}
                  </span>
                  <ChevronRight
                    className="size-3.5 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Previous
        </ModalButton>
        <ModalButton
          disabled={index === images.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next
          <ChevronRight className="size-4" aria-hidden="true" />
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const activityIcons: Record<string, LucideIcon> = {
  OFFER: Pencil,
  SPACE: BedDouble,
  RATE: Pencil,
  SETUP: Building2,
  IMPORT: Building2,
  MEDIA: ImageIcon,
};

export function activityActor(activity: Activity) {
  return activity.actorName ?? humanize(activity.actorType);
}

export function ActivityRow({
  activity,
  onOpen,
}: {
  activity: Activity;
  onOpen: () => void;
}) {
  const Icon = activityIcons[activity.category] ?? Pencil;
  return (
    <li className="flex items-center gap-3 py-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center text-ink-muted">
        <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{activity.title}</p>
        {activity.description ? (
          <p className="mt-0.5 text-xs text-ink-muted">
            {activity.description}
          </p>
        ) : null}
        <p className="mt-0.5 text-xs text-ink-muted">
          {longStamp(activity.occurredAt)} · {activityActor(activity)}
        </p>
      </div>
      <button type="button" onClick={onOpen} className={linkClasses}>
        View details
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}

const activityColumns = ["Date & time", "Activity", "Performed by", "Action"];

export function ActivityTable({
  items,
  onOpen,
}: {
  items: Activity[];
  onOpen: (activity: Activity) => void;
}) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
        <thead>
          <tr className="bg-[#eef1f5] text-xs text-ink-muted">
            {activityColumns.map((label, index) => (
              <th
                key={label}
                scope="col"
                className={cn(
                  "px-3 py-2.5 font-medium whitespace-nowrap",
                  index === 0 && "rounded-l-md",
                  index === activityColumns.length - 1 && "rounded-r-md",
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((activity) => (
            <tr key={activity.id} className="border-b border-line">
              <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                {stamp(activity.occurredAt)}
              </td>
              <td className="px-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  <FileText
                    className="size-5 shrink-0 text-brand-500"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{activity.title}</p>
                    {activity.description ? (
                      <p className="text-[11px] text-ink-muted">
                        {activity.description}
                      </p>
                    ) : null}
                  </div>
                </div>
              </td>
              <td className="px-3 py-2.5 whitespace-nowrap text-ink">
                {activityActor(activity)}
              </td>
              <td className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onOpen(activity)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded text-xs font-semibold whitespace-nowrap text-brand-500 hover:text-brand-700 hover:underline",
                    focusRing,
                  )}
                >
                  View details
                  <ChevronRight
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function contextValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function ActivityDetailsModal({
  activity,
  onClose,
}: {
  activity: Activity;
  onClose: () => void;
}) {
  const entries = Object.entries(activity.context ?? {});
  return (
    <Modal
      onClose={onClose}
      title={activity.title}
      description={`${longStamp(activity.occurredAt)} · ${activityActor(activity)}`}
      size="lg"
    >
      {activity.description ? (
        <p className="text-[13px] text-ink">{activity.description}</p>
      ) : null}
      {entries.length ? (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-canvas text-ink-muted">
                <th scope="col" className="px-3 py-2 font-semibold">
                  Field
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Value
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map(([key, value]) => (
                <tr key={key} className="border-t border-line align-top">
                  <td className="px-3 py-2.5 font-semibold text-ink">
                    {humanize(key)}
                  </td>
                  <td className="px-3 py-2.5 text-ink">
                    {contextValue(value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-3 text-xs text-ink-muted">
          No field changes were recorded for this action.
        </p>
      )}
      <ModalFooter>
        <ModalButton onClick={onClose}>Close</ModalButton>
      </ModalFooter>
    </Modal>
  );
}
