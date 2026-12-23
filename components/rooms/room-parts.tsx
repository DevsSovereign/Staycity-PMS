import type { ReactNode } from "react";
import { ChevronLeft, CircleCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import roomTypePhoto from "@/assets/brand/room-type.jpg";
import type { SpaceCondition } from "@/lib/api/inventory";
import { conditionLabel } from "@/lib/rooms/inventory";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";

export const primaryButton = cn(
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600 disabled:pointer-events-none disabled:bg-brand-500/40",
  focusRing,
);

export const outlineButton = cn(
  "inline-flex items-center justify-center gap-2 rounded-lg border border-brand-500/50 bg-surface font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-60",
  focusRing,
);

export function RoomTypePhoto({
  name,
  src,
  className,
  sizes,
}: {
  name: string;
  src?: string | null;
  className?: string;
  sizes: string;
}) {
  return (
    <span className={cn("relative block overflow-hidden bg-canvas", className)}>
      {src ? (
        <Image
          src={src}
          alt={name}
          fill
          sizes={sizes}
          unoptimized
          className="object-cover"
        />
      ) : (
        <Image
          src={roomTypePhoto}
          alt={name}
          fill
          sizes={sizes}
          placeholder="blur"
          className="object-cover"
        />
      )}
    </span>
  );
}

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex w-fit items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
        focusRing,
      )}
    >
      <ChevronLeft className="size-4" />
      {children}
    </Link>
  );
}

export function BackToOverview({ propertyId }: { propertyId: string }) {
  return (
    <BackLink href={`/properties/${propertyId}/rooms`}>
      Back to Rooms Overview
    </BackLink>
  );
}

export function SuccessBanner({
  title,
  description,
  className,
}: {
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-xl border border-success/20 bg-success-50 px-4 py-3.5",
        className,
      )}
    >
      <CircleCheck
        className="mt-0.5 size-[18px] shrink-0 text-success"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-success">{title}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
      </div>
    </div>
  );
}

export function ProgressRing({ percent }: { percent: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      role="img"
      aria-label={`${percent}% complete`}
      className="relative flex size-[140px] items-center justify-center"
    >
      <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          strokeWidth="12"
          className="stroke-brand-50"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className={cn(
            "stroke-brand-500 transition-[stroke-dashoffset] duration-500",
            percent === 0 && "opacity-0",
          )}
        />
      </svg>
      <div className="text-center">
        <p className="text-[28px] leading-none font-bold text-ink">
          {percent}%
        </p>
        <p className="mt-1.5 text-xs text-ink-muted">Complete</p>
      </div>
    </div>
  );
}

export function HousekeepingPill({
  state,
  label,
}: {
  state: SpaceCondition;
  label?: string | null;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold",
        state === "READY"
          ? "bg-success-50 text-success"
          : state === "CLEAN"
            ? "bg-brand-50 text-brand-700"
            : state === "DIRTY"
              ? "bg-[#fef3e6] text-[#b25e09]"
              : "bg-[#f2f4f7] text-ink-muted",
      )}
    >
      {conditionLabel(state, label)}
    </span>
  );
}
