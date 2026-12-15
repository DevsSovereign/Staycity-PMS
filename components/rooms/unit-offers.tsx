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
import { formatNaira } from "@/lib/data/room-rates";
import { bedConfiguration, guestCapacity } from "@/lib/data/room-type-details";
import type { UnitModel } from "@/lib/data/unit-records";
import { cn } from "@/lib/utils/cn";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { primaryButton } from "./room-parts";
import { Breadcrumb, Note, Pill, cardClasses, linkClasses } from "./type-parts";
import {
  PageHeader,
  PageShell,
  offerWords,
  plural,
  unitHrefs,
  useUnitContext,
  type UnitContext,
} from "./unit-parts";
import { UnitStat } from "./units-overview";

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "draft", label: "Draft" },
];

const statusLabels = { active: "Active", inactive: "Inactive", draft: "Draft" };

export function UnitOffers({
  propertyId,
  model,
}: {
  propertyId: string;
  model: UnitModel;
}) {
  const context = useUnitContext(model);
  if (!context) return <PageSpinner />;
  return <OffersView propertyId={propertyId} model={model} {...context} />;
}

function OffersView({
  propertyId,
  model,
  data,
}: { propertyId: string; model: UnitModel } & UnitContext) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const hrefs = unitHrefs(propertyId);
  const words = offerWords[model];
  const distinct = model === "distinct";

  const rows = data.offers.map((offer) => ({
    offer,
    registered: data.units.filter((unit) => unit.offerId === offer.id).length,
  }));
  const active = rows.filter((row) => row.offer.status === "active").length;
  const query = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (status === "all" || row.offer.status === status) &&
      (!query ||
        row.offer.name.toLowerCase().includes(query) ||
        row.offer.reference.toLowerCase().includes(query)),
  );
  const columns = distinct
    ? [
        "Unit offer",
        "Internal ID",
        "Guest capacity",
        "Bed configuration",
        "Registered",
        "Base rate",
        "Sales channels",
        "Status",
        "Action",
      ]
    : [
        "Unit type",
        "Category",
        "Guest capacity",
        "Bed configuration",
        "Physical units",
        "Status",
        "Action",
      ];
  const linkedUnit = data.units.find((unit) =>
    data.stays.some((stay) => stay.unitId === unit.id),
  );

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
          <Link
            href={hrefs.add}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Plus className="size-4" aria-hidden="true" />
            {distinct ? "Add unit" : "Add unit type"}
          </Link>
        }
      />

      <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <UnitStat
          icon={LayoutGrid}
          label={words.many}
          value={rows.length}
          hint={
            distinct ? "Configured public offers" : "Configured shared offers"
          }
        />
        <UnitStat
          icon={Building2}
          label="Physical units"
          value={data.units.length}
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
          value={rows.length - active}
          hint={
            distinct ? "Currently inactive offers" : "Currently inactive offers"
          }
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
              {visible.map(({ offer, registered }) => (
                <tr
                  key={offer.id}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-3.5 font-semibold text-ink">
                    {offer.name}
                  </td>
                  <td className="px-3 py-3.5 text-ink">
                    {distinct ? offer.reference : offer.unitType}
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                    {guestCapacity(offer)}
                  </td>
                  <td className="px-3 py-3.5 text-ink">
                    {bedConfiguration(offer)}
                  </td>
                  <td className="px-3 py-3.5 text-ink">{registered}</td>
                  {distinct ? (
                    <>
                      <td className="px-3 py-3.5 text-ink">
                        {formatNaira(offer.nightlyRate)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-ink">
                        {offer.status === "active"
                          ? "Direct + Marketplace"
                          : "Not on sale"}
                      </td>
                    </>
                  ) : null}
                  <td className="px-3 py-3.5">
                    <Pill
                      tone={
                        offer.status === "active"
                          ? "green"
                          : offer.status === "draft"
                            ? "amber"
                            : "gray"
                      }
                    >
                      {statusLabels[offer.status]}
                    </Pill>
                  </td>
                  <td className="px-3 py-3.5">
                    <Link href={hrefs.offer(offer.id)} className={linkClasses}>
                      View details
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {visible.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3 py-10 text-center text-[13px] text-ink-muted"
                  >
                    No {words.many.toLowerCase()} match your search or filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-ink-muted">
          Showing{" "}
          {distinct
            ? plural(visible.length, "result")
            : plural(visible.length, "unit type")}
        </p>
      </section>

      {distinct && linkedUnit ? (
        <Note tone="info" title="Exact physical unit" className="mt-4">
          A reservation for {linkedUnit.id} stays linked to {linkedUnit.id}.
        </Note>
      ) : null}
    </PageShell>
  );
}
