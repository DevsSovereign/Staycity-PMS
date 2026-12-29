"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  dismissToast,
  getServerToasts,
  getToasts,
  subscribeToasts,
  type ToastTone,
} from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";

const icons: Record<ToastTone, { icon: LucideIcon; className: string }> = {
  success: { icon: CircleCheck, className: "text-success" },
  danger: { icon: CircleAlert, className: "text-danger" },
  info: { icon: Info, className: "text-brand-500" },
};

export function Toaster() {
  const toasts = useSyncExternalStore(
    subscribeToasts,
    getToasts,
    getServerToasts,
  );

  const ref = useRef<HTMLDivElement>(null);
  const newest = toasts.at(-1)?.id;

  useEffect(() => {
    const region = ref.current;
    if (!region) return;
    if (!region.matches(":popover-open")) region.showPopover();
    if (newest === undefined) return;

    const raise = () => {
      if (!document.querySelector("dialog:modal")) return;
      region.hidePopover();
      region.showPopover();
    };
    raise();
    const observer = new MutationObserver((changes) => {
      if (
        changes.some(
          ({ target }) => target instanceof HTMLDialogElement && target.open,
        )
      )
        raise();
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["open"],
      subtree: true,
    });
    return () => observer.disconnect();
  }, [newest]);

  return (
    <div
      ref={ref}
      popover="manual"
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 top-[68px] bottom-auto z-[60] m-0 flex h-auto w-auto flex-col items-end gap-2 overflow-visible border-0 bg-transparent p-0 sm:right-6 sm:left-auto"
    >
      <ol
        aria-live="polite"
        className="flex w-full flex-col gap-2 sm:w-[360px]"
      >
        {toasts.map((item) => {
          const { icon: Icon, className } = icons[item.tone];
          return (
            <li
              key={item.id}
              role={item.tone === "danger" ? "alert" : "status"}
              className="pointer-events-auto flex animate-toast-in items-start gap-3 rounded-xl border border-line bg-surface p-3.5 shadow-lg shadow-ink/10"
            >
              <Icon
                className={cn("mt-0.5 size-5 shrink-0", className)}
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(item.id)}
                className="-mt-0.5 -mr-1 flex size-6 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
              >
                <X className="size-3.5" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
