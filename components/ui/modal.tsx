"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

const modalButtonBase = cn(
  "inline-flex h-10 min-w-[104px] items-center justify-center gap-1.5 rounded-lg px-4 text-[13px] font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none",
  focusRing,
);

const modalButtonTones = {
  primary:
    "bg-brand-500 text-white hover:bg-brand-600 disabled:bg-brand-500/40",
  secondary:
    "border border-line-strong bg-surface text-brand-600 hover:bg-brand-50",
  danger: "bg-danger text-white hover:bg-[#b3201b] disabled:bg-danger/40",
};

type ModalButtonProps = {
  tone?: keyof typeof modalButtonTones;
  pending?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
};

export function ModalButton({
  tone = "primary",
  pending = false,
  disabled,
  onClick,
  className,
  children,
}: ModalButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={cn(
        modalButtonBase,
        modalButtonTones[tone],
        pending && tone === "primary" && "disabled:bg-brand-500",
        pending && tone === "danger" && "disabled:bg-danger",
        className,
      )}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
      ) : (
        children
      )}
    </button>
  );
}

type ModalProps = {
  onClose: () => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  busy?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  children: ReactNode;
};

export function Modal({
  onClose,
  title,
  description,
  icon,
  busy = false,
  size = "md",
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const requestClose = () => {
    if (!busy) onClose();
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      className={cn(
        "mx-auto my-6 w-[calc(100%-2rem)] overflow-visible rounded-2xl bg-transparent p-0 backdrop:bg-ink/45 open:animate-modal-in",
        {
          sm: "max-w-[420px]",
          md: "max-w-[460px]",
          lg: "max-w-[540px]",
          xl: "max-w-[640px]",
        }[size],
      )}
    >
      <div className="flex max-h-[calc(100dvh-3rem)] flex-col rounded-2xl bg-surface shadow-xl shadow-ink/20">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="flex items-center gap-2.5 text-xl font-bold text-ink"
            >
              {icon}
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-[13px] text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={requestClose}
            disabled={busy}
            className={cn(
              "-mt-0.5 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40",
              focusRing,
            )}
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-b-2xl px-5 pt-4 pb-5 sm:px-6 sm:pb-6">
          {children}
        </div>
      </div>
    </dialog>
  );
}

export function ModalSummary({
  title,
  meta,
  aside,
}: {
  title: string;
  meta?: string;
  aside: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg bg-[#f2f4f7]/70 px-3.5 py-3">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-ink">{title}</p>
        {meta ? <p className="mt-0.5 text-xs text-ink-muted">{meta}</p> : null}
      </div>
      <p className="shrink-0 text-xs font-semibold text-ink-muted">{aside}</p>
    </div>
  );
}

export const modalLabelClasses =
  "mb-1.5 block text-[13px] font-semibold text-ink";

export const modalFieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

export function ModalFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-0 mt-5 flex flex-wrap justify-end gap-3 border-t border-line bg-surface pt-4 pb-1",
        className,
      )}
    >
      {children}
    </div>
  );
}
