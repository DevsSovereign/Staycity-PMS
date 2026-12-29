"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  ChevronRight,
  LayoutGrid,
  Lock,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { Paged } from "@/components/ui/paged";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { Offer } from "@/lib/api/inventory";
import {
  formatMoney,
  isUnitKind,
  offerName,
  useOffers,
} from "@/lib/rooms/inventory";
import { cn } from "@/lib/utils/cn";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { primaryButton } from "./room-parts";
import {
  bedSummary,
  guestCapacity,
  offerStatus,
  offerToForm,
} from "./room-type-form";
import { Breadcrumb, Pill, cardClasses, linkClasses } from "./type-parts";
import {
  PageHeader,
  PageShell,
  isPoolOffers,
  offerWords,
  plural,
  unitHrefs,
  wordsFor,
} from "./unit-parts";
import { UnitStat } from "./units-overview";

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

function isActive(offer: Offer) {
  return offer.isActive ?? offer.status === "ACTIVE";
}

export function UnitOffers({ propertyId }: { propertyId: string }) {
  const offers = useOffers();
  if (offers.error)
    return (
      <LoadError
        error={offers.error}
        onRetry={() => offers.refetch()}
        retrying={offers.isFetching}
      />
    );
  if (!offers.data) return <PageSpinner />;
  return (
    <OffersView
      propertyId={propertyId}
      offers={offers.data.filter((offer) => isUnitKind(offer.kind))}
    />
  );
}

function OffersView({
  propertyId,
  offers,
}: {
  propertyId: string;
  offers: Offer[];
}) {
  const { can } = useWorkspace();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const hrefs = unitHrefs(propertyId);
  const words = wordsFor(offers);
  const distinct = !isPoolOffers(offers);

  const registeredTotal = offers.reduce(
    (sum, offer) => sum + Number(offer.registered ?? 0),
    0,
  );
  const active = offers.filter(isActive).length;
  const query = search.trim().toLowerCase();
  const visible = offers.filter(
    (offer) =>
      (status === "all" ||
        (status === "active" ? isActive(offer) : !isActive(offer))) &&
      (!query ||
        offerName(offer).toLowerCase().includes(query) ||
        (offer.internalName ?? "").toLowerCase().includes(query)),
  );
  const columns = [
    distinct ? "Unit offer" : "Unit type",
    "Kind",
    "Guest capacity",
    "Bed configuration",
    "Registered",
    "Base rate",
    "Status",
    "Action",
  ];

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: words.many },
        ]}
      />
      <PageHeader
        title={words.many}
        description={
          distinct
            ? "Each offer at this property maps to one specific shortlet."
            : "Manage shared accommodation details and the physical units registered under each type."
        }
        action={
          can("inventory.write") ? (
            <Link
              href={hrefs.add}
              className={cn(primaryButton, "h-10 px-4 text-[13px]")}
            >
              <Plus className="size-4" aria-hidden="true" />
              {distinct ? "Add unit" : "Add unit type"}
            </Link>
          ) : null
        }
      />

      <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <UnitStat
          icon={LayoutGrid}
          label={words.many}
          value={offers.length}
          hint={
            distinct ? "Configured public offers" : "Configured shared offers"
          }
        />
        <UnitStat
          icon={Building2}
          label="Physical units"
          value={registeredTotal}
          hint={
            distinct ? "Exact registered units" : "Registered compatible units"
          }
        />
        <UnitStat
          icon={Check}
          circled
          label={distinct ? "Active offers" : "Active types"}
          value={active}
          hint="Current operating offers"
        />
        <UnitStat
          icon={Lock}
          label={distinct ? "Inactive offers" : "Inactive types"}
          value={offers.length - active}
          hint="Currently inactive offers"
        />
      </dl>

      <section className={cn(cardClasses, "mt-4")}>
        <h2 className="text-lg font-bold text-ink">{words.many}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[260px]">
            <Search
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                distinct ? "Search by name or reference" : "Search by unit type"
              }
              aria-label={
                distinct ? "Search by name or reference" : "Search by unit type"
              }
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <SelectMenu
            label="Status"
            value={status}
            options={statusOptions}
            onChange={setStatus}
            className="w-full sm:w-[160px]"
          />
        </div>

        <Paged
          rows={visible}
          resetKey={`${query}|${status}`}
          summary={(range) =>
            `Showing ${range} of ${plural(visible.length, distinct ? "result" : "unit type")}`
          }
        >
          {(pageRows) => (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead>
                  <tr className="bg-canvas text-xs text-ink-muted">
                    {columns.map((column, index) => (
                      <th
                        key={column}
                        scope="col"
                        className={cn(
                          "px-3 py-2.5 font-semibold whitespace-nowrap",
                          index === 0 && "rounded-l-lg",
                          index === columns.length - 1 && "rounded-r-lg",
                        )}
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((offer) => {
                    const form = offerToForm(offer);
                    const state = offerStatus(offer);
                    return (
                      <tr
                        key={offer.id}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-3 py-3.5 font-semibold text-ink">
                          {offerName(offer)}
                        </td>
                        <td className="px-3 py-3.5 text-ink">
                          {offerWords[offer.kind].one}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                          {guestCapacity(form)}
                        </td>
                        <td className="px-3 py-3.5 text-ink">
                          {bedSummary(form)}
                        </td>
                        <td className="px-3 py-3.5 text-ink">
                          {offer.registered}
                        </td>
                        <td className="px-3 py-3.5 text-ink">
                          {formatMoney(offer.nightlyRate, offer.currency) ??
                            "—"}
                        </td>
                        <td className="px-3 py-3.5">
                          {state ? (
                            <Pill tone={state.tone}>{state.label}</Pill>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <Link
                            href={hrefs.offer(offer.id)}
                            className={linkClasses}
                          >
                            View details
                            <ChevronRight
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {visible.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-3 py-10 text-center text-[13px] text-ink-muted"
                      >
                        {offers.length === 0
                          ? `No ${words.many.toLowerCase()} are set up yet.`
                          : `No ${words.many.toLowerCase()} match your search or filter.`}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </Paged>
      </section>
    </PageShell>
  );
}
