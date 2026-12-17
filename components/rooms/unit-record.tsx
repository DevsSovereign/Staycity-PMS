"use client";

import { useId, useState } from "react";
import { ChevronRight, Pencil, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { HousekeepingState } from "@/lib/data/room-registration";
import {
  currentBlock,
  inHouseStay,
  spanLabel,
  unitReasonShort,
  type PhysicalUnit,
  type UnitData,
  type UnitModel,
} from "@/lib/data/unit-records";
import { updateUnit } from "@/lib/rooms/unit-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Checkbox } from "../ui/checkbox";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { primaryButton } from "./room-parts";
import {
  Breadcrumb,
  Note,
  Pill,
  SummaryRows,
  cardClasses,
  linkClasses,
} from "./type-parts";
import {
  ConditionPill,
  PageHeader,
  PageShell,
  UnitNotFound,
  offerWords,
  plural,
  unitHrefs,
  useUnitContext,
  type UnitContext,
} from "./unit-parts";

const occupancyOptions = [
  { value: "all", label: "All occupancy" },
  { value: "occupied", label: "Occupied" },
  { value: "vacant", label: "Vacant" },
];

const conditionOptions = [
  { value: "all", label: "All conditions" },
  { value: "ready", label: "Ready" },
  { value: "clean", label: "Clean" },
  { value: "dirty", label: "Dirty" },
  { value: "not-assessed", label: "Not assessed" },
];

const blockOptions = [
  { value: "all", label: "All blocks" },
  { value: "blocked", label: "Blocked" },
  { value: "none", label: "Not blocked" },
];

export function relatedRecord(
  propertyId: string,
  data: UnitData,
  unit: PhysicalUnit,
  today: string,
) {
  const hrefs = unitHrefs(propertyId);
  if (inHouseStay(data, unit.id))
    return { label: "View stay", href: hrefs.reservations };
  if (unit.issue) return { label: "View issue", href: hrefs.maintenance };
  if (currentBlock(unit, today))
    return { label: "View block", href: hrefs.blocks };
  return null;
}

export function UnitsTable({
  propertyId,
  data,
  today,
  units,
  showType,
}: {
  propertyId: string;
  data: UnitData;
  today: string;
  units: PhysicalUnit[];
  showType?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [occupancy, setOccupancy] = useState("all");
  const [condition, setCondition] = useState("all");
  const [block, setBlock] = useState("all");
  const hrefs = unitHrefs(propertyId);
  const offerName = (id: string) =>
    data.offers.find((offer) => offer.id === id)?.name ?? "—";

  const rows = [...units]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((unit) => ({
      unit,
      occupied: Boolean(inHouseStay(data, unit.id)),
      block: currentBlock(unit, today),
      related: relatedRecord(propertyId, data, unit, today),
    }));
  const query = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!query || row.unit.id.toLowerCase().includes(query)) &&
      (occupancy === "all" || (occupancy === "occupied") === row.occupied) &&
      (condition === "all" ||
        row.unit.condition === (condition as HousekeepingState)) &&
      (block === "all" || (block === "blocked") === Boolean(row.block)),
  );
  const columns = [
    "Unit",
    ...(showType === false ? [] : ["Type"]),
    "Location",
    "Occupancy",
    "Last condition",
    "Current block",
    "Related record",
    "Action",
  ];

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[210px]">
          <Search
            className="size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search unit identifier"
            aria-label="Search unit identifier"
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <SelectMenu
          label="Occupancy"
          value={occupancy}
          options={occupancyOptions}
          onChange={setOccupancy}
          className="w-full sm:w-[150px]"
        />
        <SelectMenu
          label="Condition"
          value={condition}
          options={conditionOptions}
          onChange={setCondition}
          className="w-full sm:w-[150px]"
        />
        <SelectMenu
          label="Block"
          value={block}
          options={blockOptions}
          onChange={setBlock}
          className="w-full sm:w-[130px]"
        />
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-[13px]">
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
            {visible.map(({ unit, occupied, block: active, related }) => (
              <tr
                key={unit.id}
                className="border-b border-line last:border-b-0"
              >
                <td className="px-3 py-3 font-semibold text-ink">{unit.id}</td>
                {showType === false ? null : (
                  <td className="px-3 py-3 text-ink">
                    {offerName(unit.offerId)}
                  </td>
                )}
                <td className="px-3 py-3 text-ink">
                  {unit.location || unit.floor || "—"}
                </td>
                <td className="px-3 py-3">
                  <Pill tone={occupied ? "blue" : "gray"}>
                    {occupied ? "Occupied" : "Vacant"}
                  </Pill>
                </td>
                <td className="px-3 py-3">
                  <ConditionPill state={unit.condition} />
                </td>
                <td className="px-3 py-3 text-ink">
                  {active ? (
                    <Pill tone="red">{unitReasonShort[active.reason]}</Pill>
                  ) : (
                    "None"
                  )}
                </td>
                <td className="px-3 py-3 text-ink">
                  {related ? (
                    <Link href={related.href} className={linkClasses}>
                      {related.label}
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 py-3">
                  <Link href={hrefs.unit(unit.id)} className={linkClasses}>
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
                  No units match your search or filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-ink-muted">
        Showing {visible.length} of {plural(rows.length, "unit")}
      </p>
    </>
  );
}

export function EditUnitModal({
  model,
  unit,
  offerName,
  units,
  onClose,
  onSaved,
}: {
  model: UnitModel;
  unit: PhysicalUnit;
  offerName: string;
  units: PhysicalUnit[];
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const id = useId();
  const context = useUnitContext(model);
  const [identifier, setIdentifier] = useState(unit.id);
  const [floor, setFloor] = useState(unit.floor);
  const [location, setLocation] = useState(unit.location);
  const [note, setNote] = useState(unit.note);
  const [reason, setReason] = useState("");
  const [keepHistory, setKeepHistory] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const save = async () => {
    const next = identifier.trim().toUpperCase();
    const found: Record<string, string> = {};
    if (!next) found.identifier = "Enter a unit identifier.";
    else if (units.some((item) => item.id === next && item.id !== unit.id))
      found.identifier = `${next} is already registered at this property.`;
    if (next !== unit.id && !keepHistory)
      found.history = "Confirm the existing history stays with this unit.";
    setErrors(found);
    if (Object.keys(found).length || !context) return;
    setPending(true);
    await wait(700);
    updateUnit(model, context.today, unit.id, {
      id: next,
      floor: floor.trim(),
      location: location.trim(),
      note: note.trim(),
    });
    toast({
      title: "Unit details saved",
      description: `${next} internal details were updated.`,
    });
    onSaved?.(next);
    onClose();
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="md"
      title="Edit unit details"
      description="Update internal operational details for this physical unit."
    >
      <div className="flex flex-col gap-4 border-t border-line pt-4">
        <Note tone="info" title={`UNIT ${unit.id} · ${offerName}`}>
          {model === "distinct"
            ? "Use the unit editor to update the public listing, including photos and amenities."
            : "Use the unit type editor to update the shared listing, including photos and amenities."}
        </Note>
        <div>
          <label htmlFor={`${id}-identifier`} className={modalLabelClasses}>
            Unit identifier <span className="text-danger">*</span>
          </label>
          <input
            id={`${id}-identifier`}
            value={identifier}
            aria-invalid={Boolean(errors.identifier)}
            onChange={(event) => {
              setIdentifier(event.target.value);
              setErrors((value) => ({ ...value, identifier: "" }));
            }}
            className={cn(modalFieldClasses, "aria-invalid:border-danger")}
          />
          {errors.identifier ? (
            <p className="mt-1 text-xs text-danger">{errors.identifier}</p>
          ) : null}
        </div>
        <div>
          <label htmlFor={`${id}-floor`} className={modalLabelClasses}>
            Floor (optional)
          </label>
          <input
            id={`${id}-floor`}
            value={floor}
            onChange={(event) => setFloor(event.target.value)}
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label htmlFor={`${id}-location`} className={modalLabelClasses}>
            Location (optional)
          </label>
          <input
            id={`${id}-location`}
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label htmlFor={`${id}-note`} className={modalLabelClasses}>
            Internal note (optional)
          </label>
          <input
            id={`${id}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
            Reason for change (optional)
          </label>
          <input
            id={`${id}-reason`}
            value={reason}
            placeholder="Add context for the audit history"
            onChange={(event) => setReason(event.target.value)}
            className={modalFieldClasses}
          />
        </div>
        <div>
          <label className="flex items-start gap-2.5 text-xs text-ink-muted">
            <Checkbox
              checked={keepHistory}
              onChange={(event) => {
                setKeepHistory(event.target.checked);
                setErrors((value) => ({ ...value, history: "" }));
              }}
              className="mt-px"
            />
            The unit keeps its {unit.id} history for reservations, housekeeping
            and audit records.
          </label>
          {errors.history ? (
            <p className="mt-1 text-xs text-danger">{errors.history}</p>
          ) : null}
        </div>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Cancel
        </ModalButton>
        <ModalButton onClick={save} pending={pending}>
          Save changes
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function UnitRecord({
  propertyId,
  model,
  unitId,
}: {
  propertyId: string;
  model: UnitModel;
  unitId: string;
}) {
  const context = useUnitContext(model);
  if (!context) return <PageSpinner />;
  return (
    <RecordView
      propertyId={propertyId}
      model={model}
      unitId={unitId}
      {...context}
    />
  );
}

function RecordView({
  propertyId,
  model,
  unitId,
  data,
  today,
}: {
  propertyId: string;
  model: UnitModel;
  unitId: string;
} & UnitContext) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const hrefs = unitHrefs(propertyId);
  const unit = data.units.find((item) => item.id === unitId);
  const offer = unit
    ? data.offers.find((item) => item.id === unit.offerId)
    : undefined;
  if (!unit || !offer)
    return (
      <UnitNotFound
        propertyId={propertyId}
        title="Unit not found"
        description="This physical unit isn't registered for this property."
      />
    );

  const stay = inHouseStay(data, unit.id);
  const block = currentBlock(unit, today);
  const related = relatedRecord(propertyId, data, unit, today);
  const place = [offer.name, unit.location || unit.floor]
    .filter(Boolean)
    .join(" · ");

  return (
    <PageShell>
      <Breadcrumb
        separator="slash"
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: offerWords[model].many, href: hrefs.offers },
          { label: offer.name, href: hrefs.offer(offer.id) },
          { label: `Unit ${unit.id}` },
        ]}
      />
      <PageHeader
        title={`Unit ${unit.id}`}
        description={`${place} · Physical unit record`}
        action={
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit unit details
          </button>
        }
      />

      <section
        className={cn(
          cardClasses,
          "mt-5 flex flex-wrap items-center justify-between gap-3",
        )}
      >
        <div>
          <p className="text-base font-bold text-ink">Unit {unit.id}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {offer.unitType} · {plural(offer.bedrooms, "bedroom")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={stay ? "blue" : "gray"}>
            {stay ? "Occupied" : "Vacant"}
          </Pill>
          {block ? (
            <Pill tone="red">{unitReasonShort[block.reason]}</Pill>
          ) : (
            <ConditionPill state={unit.condition} />
          )}
        </div>
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Unit information</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              { label: "Internal identifier", value: unit.id },
              {
                label: model === "distinct" ? "Unit offer" : "Unit type",
                value: offer.name,
              },
              { label: "Floor", value: unit.floor || "—" },
              { label: "Location", value: unit.location || "—" },
              { label: "Internal note", value: unit.note || "—" },
            ]}
          />
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Operational status</h2>
          <SummaryRows
            className="mt-2"
            rows={[
              {
                label: "Occupancy",
                value: (
                  <Pill tone={stay ? "blue" : "gray"}>
                    {stay ? "Occupied" : "Vacant"}
                  </Pill>
                ),
              },
              {
                label: "Last condition",
                value: <ConditionPill state={unit.condition} />,
              },
              {
                label: "Current block",
                value: block
                  ? `${unitReasonShort[block.reason]} · ${spanLabel(block.from, block.until)}`
                  : "None",
              },
              {
                label: "Inventory state",
                value: <Pill tone="blue">Registered</Pill>,
              },
            ]}
          />
          {related ? (
            <div className="mt-2 flex justify-end border-t border-line pt-3">
              <Link href={related.href} className={linkClasses}>
                {related.label === "View issue"
                  ? "View maintenance issue"
                  : related.label}
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </section>
      </div>

      {editing ? (
        <EditUnitModal
          model={model}
          unit={unit}
          offerName={offer.name}
          units={data.units}
          onClose={() => setEditing(false)}
          onSaved={(next) => {
            if (next !== unit.id) router.replace(hrefs.unit(next));
          }}
        />
      ) : null}
    </PageShell>
  );
}

export function PhysicalUnits({
  propertyId,
  model,
}: {
  propertyId: string;
  model: UnitModel;
}) {
  const context = useUnitContext(model);
  const hrefs = unitHrefs(propertyId);
  if (!context) return <PageSpinner />;
  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: "Physical units" },
        ]}
      />
      <PageHeader
        title="Physical units"
        description={
          model === "distinct"
            ? "Each registered unit is sold under exactly one unit offer."
            : "Registered units that share each unit type's listing and capacity."
        }
      />
      <section className={cn(cardClasses, "mt-5")}>
        <h2 className="text-lg font-bold text-ink">Registered units</h2>
        <UnitsTable
          propertyId={propertyId}
          data={context.data}
          today={context.today}
          units={context.data.units}
        />
      </section>
      <Note
        tone="info"
        title={model === "distinct" ? "Exact physical unit" : "Pool allocation"}
        className="mt-4"
      >
        {model === "distinct"
          ? "A reservation keeps the exact unit it was booked for."
          : "Check capacity for the full stay at booking. Allocate a compatible Ready unit at check-in."}
      </Note>
    </PageShell>
  );
}
