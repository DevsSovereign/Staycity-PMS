"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useResetOnHide } from "@/lib/hooks/use-reset-on-hide";
import { cn } from "@/lib/utils/cn";

type MenuProps = {
  className?: string;
  trigger: ReactNode | ((open: boolean) => ReactNode);
  triggerClassName?: string | ((open: boolean) => string);
  triggerLabel?: string;
  align?: "start" | "end";
  panelClassName?: string;
  panelRole?: "menu" | "dialog";
  floating?: boolean;
  matchTriggerWidth?: boolean;
  children: (close: () => void) => ReactNode;
};

export const menuItemClasses =
  "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none";

export function Menu({
  className,
  trigger,
  triggerClassName,
  triggerLabel,
  align = "start",
  panelClassName,
  panelRole = "menu",
  floating = false,
  matchTriggerWidth = false,
  children,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [floatingStyle, setFloatingStyle] = useState<CSSProperties>();
  const panelId = useId();

  const close = () => setOpen(false);

  useResetOnHide(close);

  useLayoutEffect(() => {
    if (!open || !floating) return;
    const trigger = triggerRef.current?.getBoundingClientRect();
    const panel = panelRef.current?.getBoundingClientRect();
    if (!trigger || !panel) return;

    const gap = 8;
    const fitsBelow = trigger.bottom + gap + panel.height <= window.innerHeight;
    setFloatingStyle({
      position: "fixed",
      top: fitsBelow ? trigger.bottom + gap : trigger.top - gap - panel.height,
      ...(matchTriggerWidth ? { width: trigger.width } : {}),
      ...(align === "end"
        ? { right: window.innerWidth - trigger.right }
        : { left: trigger.left }),
    });

    const closeOnMove = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    window.addEventListener("scroll", closeOnMove, true);
    window.addEventListener("resize", closeOnMove);
    return () => {
      window.removeEventListener("scroll", closeOnMove, true);
      window.removeEventListener("resize", closeOnMove);
      setFloatingStyle(undefined);
    };
  }, [open, floating, align, matchTriggerWidth]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (panelRef.current?.querySelector('[aria-expanded="true"]')) return;
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup={panelRole}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={
          typeof triggerClassName === "function"
            ? triggerClassName(open)
            : triggerClassName
        }
      >
        {typeof trigger === "function" ? trigger(open) : trigger}
      </button>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role={panelRole}
          style={
            floating ? (floatingStyle ?? { visibility: "hidden" }) : undefined
          }
          className={cn(
            "absolute top-full z-30 mt-2 min-w-48 rounded-lg border border-line bg-surface p-1 shadow-lg shadow-ink/5",
            align === "end" ? "right-0" : "left-0",
            floating && "mt-0",
            panelClassName,
          )}
        >
          {children(close)}
        </div>
      ) : null}
    </div>
  );
}
