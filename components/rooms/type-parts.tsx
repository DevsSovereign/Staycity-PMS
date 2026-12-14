"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Image as ImageIcon,
  Info,
  Pencil,
  Plus,
  BedDouble,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  activityStamp,
  photoLabels,
  type ActivityKind,
  type RoomTypeActivity,
  type RoomTypePhoto,
} from "@/lib/data/room-type-details";
import { cn } from "@/lib/utils/cn";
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
  separator = "chevron",
}: {
  items: { label: string; href?: string }[];
  separator?: "chevron" | "slash";
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1 text-[13px] font-semibold"
    >
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 ? (
            separator === "chevron" ? (
              <ChevronRight
                className="size-3.5 text-ink-muted"
                aria-hidden="true"
              />
            ) : (
              <span aria-hidden="true" className="px-0.5 text-ink-muted">
                /
              </span>
            )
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
  photo,
  sizes,
  className,
  priority,
}: {
  photo: RoomTypePhoto | undefined;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <span className={cn("relative block overflow-hidden bg-canvas", className)}>
      {photo ? (
        <Image
          src={photo.src}
          alt={photo.label}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={typeof photo.src === "string"}
          className="object-cover"
        />
      ) : null}
    </span>
  );
}

export function PhotoCard({
  photo,
  onOpen,
  onRemove,
}: {
  photo: RoomTypePhoto;
  onOpen?: () => void;
  onRemove?: () => void;
}) {
  const footer = (
    <span className="flex items-center justify-between gap-2 px-2.5 py-2">
      <span className="truncate text-xs font-semibold text-ink">
        {photo.label}
      </span>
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
        aria-label={`Open ${photo.label} photo`}
        className={cn(
          "block w-full overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-brand-500/40",
          focusRing,
        )}
      >
        <TypePhoto
          photo={photo}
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
        photo={photo}
        sizes="(min-width: 1024px) 18vw, 45vw"
        className="aspect-[16/10] w-full"
      />
      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
        <span className="truncate text-xs font-semibold text-ink">
          {photo.label}
        </span>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${photo.label} photo`}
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

export function AddPhotoTile({
  onAdd,
}: {
  onAdd: (photo: RoomTypePhoto) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ src: string; name: string } | null>(
    null,
  );
  const [label, setLabel] = useState(photoLabels[0]);

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex min-h-[132px] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-brand-500/40 bg-brand-50/40 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
          focusRing,
        )}
      >
        <Plus className="size-5" aria-hidden="true" />
        Add photos
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose a photo"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setLabel(photoLabels[0]);
          setPending({ src: URL.createObjectURL(file), name: file.name });
        }}
      />
      {pending ? (
        <Modal
          onClose={() => setPending(null)}
          title="Add photo"
          description="Choose how this photo is labelled in the gallery."
        >
          <TypePhoto
            photo={{ id: "preview", label: pending.name, src: pending.src }}
            sizes="420px"
            className="aspect-[16/10] w-full rounded-lg"
          />
          <p id="photo-label" className={cn(fieldLabel, "mt-4")}>
            Photo label
          </p>
          <div
            role="radiogroup"
            aria-labelledby="photo-label"
            className="flex flex-wrap gap-2"
          >
            {photoLabels.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={label === item}
                onClick={() => setLabel(item)}
                className={cn(
                  "h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
                  label === item
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-line text-ink-muted hover:border-line-strong hover:text-ink",
                  focusRing,
                )}
              >
                {item}
              </button>
            ))}
          </div>
          <ModalFooter>
            <ModalButton tone="secondary" onClick={() => setPending(null)}>
              Cancel
            </ModalButton>
            <ModalButton
              onClick={() => {
                onAdd({
                  id: `upload-${Date.now()}`,
                  label,
                  src: pending.src,
                });
                setPending(null);
              }}
            >
              Add photo
            </ModalButton>
          </ModalFooter>
        </Modal>
      ) : null}
    </>
  );
}

export function GalleryModal({
  name,
  photos,
  start,
  onClose,
}: {
  name: string;
  photos: RoomTypePhoto[];
  start: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const current = photos[index];
  const windowStart = Math.min(
    Math.max(index - 1, 0),
    Math.max(photos.length - 4, 0),
  );
  const visible = photos.slice(windowStart, windowStart + 4);

  return (
    <Modal
      onClose={onClose}
      title={`${name} photos`}
      description={`${current?.label ?? ""} · ${index + 1} of ${photos.length}`}
      size="xl"
    >
      <TypePhoto
        photo={current}
        sizes="680px"
        className="aspect-[16/9] w-full rounded-lg"
        priority
      />
      <ul className="mt-3 grid grid-cols-4 gap-2.5">
        {visible.map((photo, offset) => {
          const position = windowStart + offset;
          return (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setIndex(position)}
                aria-label={`Show ${photo.label} photo`}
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
                  photo={photo}
                  sizes="160px"
                  className="aspect-[16/10] w-full"
                />
                <span className="flex items-center justify-between gap-1 px-2 py-1.5">
                  <span className="truncate text-[11px] font-semibold text-ink">
                    {photo.label}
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
          disabled={index === photos.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next
          <ChevronRight className="size-4" aria-hidden="true" />
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

const activityIcons: Record<ActivityKind, LucideIcon> = {
  photos: ImageIcon,
  details: Pencil,
  rooms: BedDouble,
  registered: Building2,
};

export function ActivityRow({
  activity,
  onOpen,
}: {
  activity: RoomTypeActivity;
  onOpen: () => void;
}) {
  const Icon = activityIcons[activity.kind];
  return (
    <li className="flex items-center gap-3 py-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center text-ink-muted">
        <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink">{activity.title}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{activity.summary}</p>
        <p className="mt-0.5 text-xs text-ink-muted">
          {activityStamp(activity.at)} · {activity.by}
        </p>
      </div>
      <button type="button" onClick={onOpen} className={linkClasses}>
        View details
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}

export function ActivityDetailsModal({
  activity,
  onClose,
}: {
  activity: RoomTypeActivity;
  onClose: () => void;
}) {
  return (
    <Modal
      onClose={onClose}
      title={activity.title}
      description={`${activityStamp(activity.at)} · ${activity.by}`}
      size="lg"
    >
      <p className="text-[13px] text-ink">{activity.summary}</p>
      {activity.changes.length ? (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-canvas text-ink-muted">
                <th scope="col" className="px-3 py-2 font-semibold">
                  Field
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Before
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  After
                </th>
              </tr>
            </thead>
            <tbody>
              {activity.changes.map((change) => (
                <tr
                  key={change.field}
                  className="border-t border-line align-top"
                >
                  <td className="px-3 py-2.5 font-semibold text-ink">
                    {change.field}
                  </td>
                  <td className="px-3 py-2.5 text-ink-muted">
                    {change.before}
                  </td>
                  <td className="px-3 py-2.5 text-ink">{change.after}</td>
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
