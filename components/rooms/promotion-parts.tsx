"use client";

import type { ReactNode } from "react";
import { Check, ChevronDown, CircleCheck, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Menu } from "../ui/menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { Note, cardClasses } from "./type-parts";

export function RoomTypePicker({
  types,
  value,
  invalid,
  onChange,
}: {
  types: { id: string; name: string }[];
  value: string[];
  invalid?: boolean;
  onChange: (value: string[]) => void;
}) {
  const selected = types.filter((type) => value.includes(type.id));
  const toggle = (id: string) =>
    onChange(
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id],
    );
  return (
    <div
      className={cn(
        "flex min-h-11 items-center gap-2 rounded-lg border bg-surface py-1.5 pr-1 pl-2 transition-colors",
        invalid ? "border-danger" : "border-line hover:border-line-strong",
      )}
    >
      <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
        {selected.map((type) => (
          <li
            key={type.id}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-brand-50 pr-1 pl-2.5 text-xs font-semibold text-brand-600"
          >
            {type.name}
            <button
              type="button"
              aria-label={`Remove ${type.name}`}
              onClick={() => toggle(type.id)}
              className={cn(
                "flex size-5 items-center justify-center rounded hover:bg-brand-500/10",
                focusRing,
              )}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </li>
        ))}
        {selected.length === 0 ? (
          <li className="px-1 text-[13px] text-ink-muted">Select room types</li>
        ) : null}
      </ul>
      <Menu
        floating
        align="end"
        triggerLabel="Eligible room types"
        triggerClassName={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-canvas",
          focusRing,
        )}
        panelClassName="w-[240px] p-1"
        trigger={(open) => (
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        )}
      >
        {() => (
          <>
            {types.map((type) => {
              const active = value.includes(type.id);
              return (
                <button
                  key={type.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={active}
                  onClick={() => toggle(type.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-[13px] text-ink hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                >
                  {type.name}
                  {active ? (
                    <Check
                      className="size-4 text-brand-600"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </>
        )}
      </Menu>
    </div>
  );
}

export function FundedNote({ children }: { children?: ReactNode }) {
  return (
    <Note tone="info" title="Property-funded promotion">
      {children ?? (
        <>
          <p>The same eligibility applies to Direct and Marketplace.</p>
          <p>A draft has no effect on quotes.</p>
          <p>Confirmed bookings and valid holds keep their prices.</p>
        </>
      )}
    </Note>
  );
}

export function EligibilityNotes({ items }: { items: string[] }) {
  return (
    <section className={cardClasses}>
      <h2 className="text-lg font-bold text-ink">Eligibility notes</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-xs text-ink-muted">
            <CircleCheck
              className="mt-px size-4 shrink-0 text-brand-600"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
