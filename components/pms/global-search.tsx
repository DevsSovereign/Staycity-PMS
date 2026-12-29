"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { errorMessage } from "@/lib/api/errors";
import {
  SEARCH_MIN_LENGTH,
  searchApi,
  searchKeys,
  type SearchResults,
} from "@/lib/api/search";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";

type ResultLink = { key: string; href: string; title: string; meta: string };

function toGroups(
  results: SearchResults["results"],
  base: string,
  can: (permission: string) => boolean,
): { label: string; links: ResultLink[] }[] {
  return [
    {
      label: "Reservations",
      permission: "reservations.read",
      links: (results.reservations ?? []).map((item) => ({
        key: item.id,
        href: `${base}/reservations/${item.id}`,
        title: item.reference,
        meta: item.leadGuestName,
      })),
    },
    {
      label: "Guests",
      permission: "guestservice.read",
      links: (results.guests ?? []).map((item) => ({
        key: item.id,
        href: `${base}/guest-services/${item.id}`,
        title: item.fullName,
        meta: item.reference,
      })),
    },
    {
      label: "Rooms",
      permission: "inventory.read",
      links: (results.rooms ?? []).map((item) => ({
        key: item.id,
        href: `${base}/rooms/physical/${item.id}`,
        title: item.identifier,
        meta: item.offer.name,
      })),
    },
    {
      label: "Maintenance issues",
      permission: "maintenance.read",
      links: (results.maintenanceIssues ?? []).map((item) => ({
        key: item.id,
        href: `${base}/maintenance/issues/${item.id}`,
        title: item.title,
        meta: item.reference,
      })),
    },
  ].filter((group) => group.links.length > 0 && can(group.permission));
}

export function GlobalSearch({ onNavigate }: { onNavigate: () => void }) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const { propertyId, routeKey, can } = useWorkspace();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const term = useDebouncedValue(value.trim());
  const enabled = term.length >= SEARCH_MIN_LENGTH;

  const search = useQuery({
    queryKey: searchKeys.query(propertyId, term),
    queryFn: () => searchApi.search(propertyId, term),
    enabled,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const reset = () => {
    setOpen(false);
    setValue("");
    onNavigate();
  };

  const showPanel = open && enabled;
  const groups = search.data
    ? toGroups(search.data.results, `/properties/${routeKey}`, can)
    : [];

  let body: ReactNode;
  if (search.isPending) {
    body = (
      <div className="flex justify-center py-6">
        <LoaderCircle
          className="size-5 animate-spin text-brand-500"
          aria-label="Loading"
        />
      </div>
    );
  } else if (search.error) {
    body = (
      <p role="alert" className="px-4 py-4 text-sm text-danger">
        {errorMessage(search.error)}
      </p>
    );
  } else if (groups.length === 0) {
    body = (
      <p className="px-4 py-4 text-sm text-ink-muted">
        No results for &ldquo;{term}&rdquo;
      </p>
    );
  } else {
    body = groups.map((group) => (
      <div key={group.label} className="py-1.5">
        <p className="px-4 py-1 text-[11px] font-semibold tracking-wide text-ink-subtle uppercase">
          {group.label}
        </p>
        <ul>
          {group.links.map((link) => (
            <li key={link.key}>
              <Link
                href={link.href}
                onClick={reset}
                className="flex flex-col px-4 py-2 text-left hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
              >
                <span className="truncate text-sm font-medium text-ink">
                  {link.title}
                </span>
                <span className="truncate text-xs text-ink-muted">
                  {link.meta}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ));
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <label className="flex h-[42px] items-center gap-2 rounded-lg border border-white/60 px-3 focus-within:border-white">
        <Search className="size-4 shrink-0" strokeWidth={1.75} />
        <input
          type="search"
          role="combobox"
          aria-autocomplete="list"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search here..."
          aria-label="Search"
          aria-expanded={showPanel}
          aria-controls={panelId}
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/85"
        />
      </label>

      {showPanel ? (
        <div
          id={panelId}
          className="absolute top-[calc(100%+6px)] left-0 z-50 max-h-[70vh] w-[22rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-line bg-surface text-ink shadow-[0_12px_32px_rgba(16,25,40,0.16)]"
        >
          {body}
          {search.data && search.data.withheld.length > 0 ? (
            <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
              Not searched for your role: {search.data.withheld.join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
