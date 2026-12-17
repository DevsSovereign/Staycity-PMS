"use client";

import { useState } from "react";
import {
  BedDouble,
  Building2,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Lock,
  Pencil,
  Plus,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatNaira } from "@/lib/data/room-rates";
import {
  bedConfiguration,
  guestCapacity,
  minPhotos,
  type ActivityKind,
  type RoomTypeActivity,
} from "@/lib/data/room-type-details";
import {
  currentBlock,
  inHouseStay,
  spanLabel,
  tally,
  unitReasonShort,
  type PhysicalUnit,
  type UnitModel,
  type UnitOffer,
} from "@/lib/data/unit-records";
import {
  activateOffer,
  assessUnits,
  registerUnits,
  useUnitNotice,
} from "@/lib/rooms/unit-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { parseDateKey } from "@/lib/utils/dates";
import { Menu, menuItemClasses } from "../ui/menu";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { comingSoon } from "./rates-restrictions";
import { primaryButton } from "./room-parts";
import {
  ActivityDetailsModal,
  ActivityRow,
  Breadcrumb,
  BulletList,
  CheckChips,
  GalleryModal,
  Note,
  PhotoCard,
  Pill,
  TypePhoto,
  cardClasses,
  linkClasses,
  smallOutlineButton,
  type PillTone,
} from "./type-parts";
import {
  ConditionPill,
  InfoBox,
  PageShell,
  UnitNotFound,
  offerWords,
  unitHrefs,
  useUnitContext,
  type UnitContext,
} from "./unit-parts";
import { EditUnitModal, UnitsTable } from "./unit-record";

type TabKey = "overview" | "units" | "amenities" | "activity";

type DetailProps = {
  propertyId: string;
  model: UnitModel;
  offerId: string;
};

function MenuEntry({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <>
      <Icon
        className="mt-0.5 size-4 shrink-0 self-start text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-brand-600">
          {title}
        </span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </>
  );
}

export function UnitOfferDetail(props: DetailProps) {
  const context = useUnitContext(props.model);
  if (!context) return <PageSpinner />;
  return <DetailView {...props} {...context} />;
}

function DetailView({
  propertyId,
  model,
  offerId,
  data,
  today,
}: DetailProps & UnitContext) {
  const searchParams = useSearchParams();
  const notice = useUnitNotice(model, offerId);
  const [gallery, setGallery] = useState<number | null>(null);
  const [openActivity, setOpenActivity] = useState<RoomTypeActivity | null>(
    null,
  );
  const [editingUnit, setEditingUnit] = useState(false);
  const hrefs = unitHrefs(propertyId);
  const words = offerWords[model];
  const distinct = model === "distinct";
  const offer = data.offers.find((item) => item.id === offerId);
  if (!offer)
    return (
      <UnitNotFound
        propertyId={propertyId}
        title={`${words.one} not found`}
        description={`This ${words.lower} isn't set up for this property.`}
      />
    );

  const units = data.units.filter((unit) => unit.offerId === offer.id);
  const linked = distinct
    ? (units.find((unit) => unit.id === offer.reference) ?? units[0] ?? null)
    : null;
  const requested = searchParams.get("tab");
  const tab: TabKey =
    requested === "units" ||
    requested === "amenities" ||
    requested === "activity"
      ? requested
      : "overview";
  const showNotice = searchParams.get("saved") === "1" && notice;
  const offerHref = hrefs.offer(offer.id);
  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    {
      key: "units",
      label: distinct ? "Physical unit" : `Physical units (${units.length})`,
    },
    { key: "amenities", label: "Amenities & Images" },
    { key: "activity", label: "Activity" },
  ];
  const editLabel = distinct ? "Edit unit details" : "Edit unit type";

  return (
    <PageShell>
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: hrefs.rooms },
          { label: words.many, href: hrefs.offers },
          { label: offer.name },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">{offer.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {distinct ? "Distinct shortlet" : "Identical-unit pool"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Menu
            align="end"
            triggerClassName={(open) =>
              cn(
                "inline-flex h-10 items-center rounded-lg border bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
                open ? "border-brand-500" : "border-line-strong",
                focusRing,
              )
            }
            trigger="More actions"
            panelClassName="w-[290px] p-1.5"
          >
            {(close) => (
              <>
                <Link
                  role="menuitem"
                  href={hrefs.edit(offer.id)}
                  onClick={close}
                  className={cn(menuItemClasses, "items-start")}
                >
                  <MenuEntry
                    icon={Pencil}
                    title={distinct ? "Edit unit" : "Edit unit type"}
                    description="Update public information and photos"
                  />
                </Link>
                {distinct ? (
                  linked ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        setEditingUnit(true);
                      }}
                      className={cn(menuItemClasses, "items-start")}
                    >
                      <MenuEntry
                        icon={Building2}
                        title="Edit internal details"
                        description={`Floor, location and notes for ${linked.id}`}
                      />
                    </button>
                  ) : null
                ) : (
                  <Link
                    role="menuitem"
                    href={hrefs.register(offer.id)}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Plus}
                      title="Add physical units"
                      description="Register more units in this pool"
                    />
                  </Link>
                )}
                <Link
                  role="menuitem"
                  href={hrefs.calendar}
                  onClick={close}
                  className={cn(menuItemClasses, "items-start")}
                >
                  <MenuEntry
                    icon={CalendarDays}
                    title="Availability calendar"
                    description="Review nightly availability"
                  />
                </Link>
                <Link
                  role="menuitem"
                  href={hrefs.rates}
                  onClick={close}
                  className={cn(menuItemClasses, "items-start")}
                >
                  <MenuEntry
                    icon={SlidersHorizontal}
                    title="Rates & restrictions"
                    description="Configure rate and booking rules"
                  />
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    comingSoon("Stop selling");
                  }}
                  className={cn(menuItemClasses, "items-start")}
                >
                  <MenuEntry
                    icon={Lock}
                    title="Stop selling"
                    description="Pause new bookings by channel/date"
                  />
                </button>
              </>
            )}
          </Menu>
          <Link
            href={hrefs.edit(offer.id)}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Pencil className="size-4" aria-hidden="true" />
            {editLabel}
          </Link>
        </div>
      </header>

      <section className="mt-5 flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:p-5">
        <button
          type="button"
          onClick={() => offer.photos.length && setGallery(0)}
          aria-label={`Open ${offer.name} photos`}
          className={cn("shrink-0 overflow-hidden rounded-lg", focusRing)}
        >
          <TypePhoto
            photo={offer.photos[0]}
            sizes="240px"
            priority
            className="aspect-[4/3] w-full sm:w-[230px]"
          />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-ink">{offer.name}</h2>
            <Pill
              tone={
                offer.status === "active"
                  ? "green"
                  : offer.status === "draft"
                    ? "amber"
                    : "gray"
              }
            >
              {offer.status === "active"
                ? "Active"
                : offer.status === "draft"
                  ? "Setup incomplete"
                  : "Inactive"}
            </Pill>
          </div>
          <p className="mt-1 text-[13px] text-ink-muted">{offer.description}</p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            <InfoBox
              icon={UserRound}
              label="Guest capacity"
              value={guestCapacity(offer)}
            />
            <InfoBox
              icon={BedDouble}
              label="Bed configuration"
              value={bedConfiguration(offer)}
            />
            <InfoBox
              icon={Building2}
              label={distinct ? "Physical unit" : "Physical units"}
              value={
                distinct
                  ? (linked?.id ?? `${offer.reference} · Awaiting registration`)
                  : `${units.length} registered`
              }
            />
          </div>
        </div>
      </section>

      <nav
        aria-label={`${words.one} sections`}
        className="mt-5 flex gap-6 overflow-x-auto border-b border-line"
      >
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={
              item.key === "overview"
                ? offerHref
                : `${offerHref}?tab=${item.key}`
            }
            scroll={false}
            aria-current={tab === item.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-0.5 pb-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
              tab === item.key
                ? "border-brand-500 text-brand-600"
                : "border-transparent text-ink-muted hover:text-ink",
              focusRing,
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {showNotice ? (
        <Note tone="success" title="Changes saved" className="mt-5">
          {notice}
        </Note>
      ) : null}

      <div className="mt-5">
        {tab === "overview" ? (
          <OverviewTab
            propertyId={propertyId}
            model={model}
            offer={offer}
            units={units}
            linked={linked}
            data={data}
            today={today}
            onOpenActivity={setOpenActivity}
          />
        ) : tab === "units" ? (
          distinct ? (
            <UnitTab
              propertyId={propertyId}
              model={model}
              offer={offer}
              linked={linked}
              data={data}
              today={today}
              onEdit={() => setEditingUnit(true)}
            />
          ) : (
            <PoolUnitsTab
              propertyId={propertyId}
              offer={offer}
              units={units}
              data={data}
              today={today}
            />
          )
        ) : tab === "amenities" ? (
          <AmenitiesTab
            propertyId={propertyId}
            offer={offer}
            onOpenGallery={setGallery}
          />
        ) : (
          <ActivityTab
            activity={data.activity[offer.id] ?? []}
            today={today}
            onOpenActivity={setOpenActivity}
          />
        )}
      </div>

      {gallery !== null ? (
        <GalleryModal
          name={offer.name}
          photos={offer.photos}
          start={gallery}
          onClose={() => setGallery(null)}
        />
      ) : null}
      {openActivity ? (
        <ActivityDetailsModal
          activity={openActivity}
          onClose={() => setOpenActivity(null)}
        />
      ) : null}
      {editingUnit && linked ? (
        <EditUnitModal
          model={model}
          unit={linked}
          offerName={offer.name}
          units={data.units}
          onClose={() => setEditingUnit(false)}
        />
      ) : null}
    </PageShell>
  );
}

type TabProps = {
  propertyId: string;
  model: UnitModel;
  offer: UnitOffer;
  linked: PhysicalUnit | null;
} & UnitContext;

function OverviewTab({
  propertyId,
  model,
  offer,
  units,
  linked,
  data,
  today,
  onOpenActivity,
}: TabProps & {
  units: PhysicalUnit[];
  onOpenActivity: (activity: RoomTypeActivity) => void;
}) {
  const hrefs = unitHrefs(propertyId);
  const latest = (data.activity[offer.id] ?? [])[0];
  const counts = tally(data, units, today);
  const summary = [
    { label: "Registered", value: String(units.length) },
    { label: "Occupied", value: String(counts.occupied) },
    { label: "Vacant · Ready", value: String(counts.ready) },
    { label: "Vacant · Not Ready", value: String(counts["not-ready"]) },
    { label: "Vacant · Blocked", value: String(counts.blocked) },
    {
      label: "Current occupancy",
      value: units.length
        ? `${Math.round((counts.occupied / units.length) * 100)}%`
        : "0%",
    },
  ];
  const info = [
    { label: "Public name", value: offer.name },
    { label: "Description", value: offer.description },
    { label: "Unit type", value: offer.unitType },
    { label: "Maximum adults", value: String(offer.maxAdults) },
    { label: "Maximum children", value: String(offer.maxChildren) },
    { label: "Bed configuration", value: bedConfiguration(offer) },
    { label: "Bedrooms", value: String(offer.bedrooms) },
    { label: "Bathrooms", value: String(offer.bathrooms) },
  ];
  const upcoming = linked
    ? data.stays
        .filter(
          (stay) =>
            stay.unitId === linked.id &&
            stay.status === "confirmed" &&
            stay.checkOut > today,
        )
        .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0]
    : undefined;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Accommodation Information
          </h2>
          <dl className="mt-2 divide-y divide-line">
            {info.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] gap-4 py-3 text-[13px]"
              >
                <dt className="text-ink-muted">{row.label}</dt>
                <dd className="text-right font-semibold text-ink">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-1 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Amenities</h3>
            <CheckChips items={offer.amenities} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Included services</h3>
            <CheckChips items={offer.services} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Accommodation rules</h3>
            <BulletList items={offer.rules} />
          </div>
        </section>

        <section className={cardClasses}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Recent activity</h2>
            <Link
              href={`${hrefs.offer(offer.id)}?tab=activity`}
              className={smallOutlineButton}
            >
              View activity
            </Link>
          </div>
          {latest ? (
            <ul className="mt-1">
              <ActivityRow
                activity={latest}
                onOpen={() => onOpenActivity(latest)}
              />
            </ul>
          ) : null}
        </section>
      </div>

      <div className="flex flex-col gap-5">
        <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Accommodation Summary</h2>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {summary.map((tile) => (
              <div
                key={tile.label}
                className="flex flex-col-reverse rounded-lg border border-line bg-surface px-3 py-3"
              >
                <dt className="mt-1 text-[11px] text-ink-muted">
                  {tile.label}
                </dt>
                <dd className="text-xl leading-none font-bold text-ink">
                  {tile.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {offer.status === "draft" ? (
          <ActivationCard
            propertyId={propertyId}
            model={model}
            offer={offer}
            units={units}
            today={today}
          />
        ) : (
          <section className={cardClasses}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Rates &amp; sales</h2>
              <Link href={hrefs.rates} className={smallOutlineButton}>
                View rates
              </Link>
            </div>
            <dl className="mt-2 divide-y divide-line">
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Standard nightly rate</dt>
                <dd className="font-semibold text-ink">
                  {formatNaira(offer.nightlyRate)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Direct sales</dt>
                <dd>
                  <Pill tone="green">Open</Pill>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Marketplace sales</dt>
                <dd>
                  <Pill tone="green">Open</Pill>
                </dd>
              </div>
            </dl>
            {model === "distinct" ? (
              upcoming ? (
                <Note
                  tone="info"
                  title={`Confirmed stay · ${spanLabel(upcoming.checkIn, upcoming.checkOut)}`}
                  className="mt-1"
                >
                  Reservation {upcoming.reference} is for this exact unit.
                  Actual occupancy remains Vacant until check-in.
                </Note>
              ) : (
                <Note tone="info" title="Exact unit sales" className="mt-1">
                  Every booking for this offer reserves{" "}
                  {linked?.id ?? offer.reference}.
                </Note>
              )
            ) : (
              <Note tone="info" title="Allocation at check-in" className="mt-1">
                Allocate an eligible Ready unit from this group when the guest
                checks in.
              </Note>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

type Requirement = "Complete" | "Incomplete" | "Not started";

const requirementTones: Record<Requirement | "Draft", PillTone> = {
  Complete: "green",
  Incomplete: "amber",
  "Not started": "gray",
  Draft: "gray",
};

function ActivationCard({
  propertyId,
  model,
  offer,
  units,
  today,
}: {
  propertyId: string;
  model: UnitModel;
  offer: UnitOffer;
  units: PhysicalUnit[];
  today: string;
}) {
  const account = useAccount();
  const hrefs = unitHrefs(propertyId);
  const listing: Requirement =
    offer.photos.length >= minPhotos && offer.description.trim()
      ? "Complete"
      : "Incomplete";
  const registration: Requirement = units.length ? "Complete" : "Not started";
  const pending = units.filter((unit) => unit.condition === "not-assessed");
  const assessment: Requirement = !units.length
    ? "Not started"
    : pending.length
      ? "Incomplete"
      : "Complete";
  const rows: { label: string; status: Requirement | "Draft" }[] = [
    { label: "Listing information", status: listing },
    { label: "Physical registration", status: registration },
    { label: "Unit assessment", status: assessment },
    { label: "Offer status", status: "Draft" },
  ];

  const registerLinked = useRegisterLinked(model, today, offer);

  const action =
    registration !== "Complete" ? (
      model === "distinct" ? (
        <button
          type="button"
          onClick={registerLinked}
          className={smallOutlineButton}
        >
          Register unit
        </button>
      ) : (
        <Link href={hrefs.register(offer.id)} className={smallOutlineButton}>
          Register units
        </Link>
      )
    ) : pending.length ? (
      <button
        type="button"
        onClick={() => {
          assessUnits(
            model,
            today,
            pending.map((unit) => unit.id),
          );
          toast({
            title: "Assessment recorded",
            description: `${pending.map((unit) => unit.id).join(", ")} marked Ready.`,
          });
        }}
        className={smallOutlineButton}
      >
        Record assessment
      </button>
    ) : listing !== "Complete" ? (
      <Link href={hrefs.edit(offer.id)} className={smallOutlineButton}>
        Complete listing
      </Link>
    ) : (
      <button
        type="button"
        onClick={() => {
          activateOffer(model, today, offer.id, account.name);
          toast({
            title: `${offer.name} activated`,
            description: "Now available for eligible new bookings.",
          });
        }}
        className={cn(primaryButton, "h-9 px-3.5 text-[13px]")}
      >
        Activate
      </button>
    );

  return (
    <section className={cardClasses}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Activation requirements</h2>
        {action}
      </div>
      <dl className="mt-2 divide-y divide-line">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3 text-[13px] last:pb-0"
          >
            <dt className="text-ink-muted">{row.label}</dt>
            <dd>
              <Pill tone={requirementTones[row.status]}>{row.status}</Pill>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function UnitTab({
  propertyId,
  model,
  offer,
  linked,
  data,
  today,
  onEdit,
}: TabProps & { onEdit: () => void }) {
  const hrefs = unitHrefs(propertyId);
  if (!linked)
    return (
      <section
        className={cn(
          cardClasses,
          "flex flex-col items-center py-10 text-center",
        )}
      >
        <Building2
          className="size-6 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="mt-2 text-[13px] font-semibold text-ink">
          {offer.reference} is awaiting registration
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Register the physical unit before this offer can be activated.
        </p>
        <ActivationCardAction model={model} offer={offer} today={today} />
      </section>
    );

  const stay = inHouseStay(data, linked.id);
  const block = currentBlock(linked, today);
  const stays = data.stays
    .filter((item) => item.unitId === linked.id && item.checkOut > today)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const sources = [
    {
      label: "Housekeeping",
      action: "View history",
      href: hrefs.housekeeping,
    },
    {
      label: "Maintenance",
      action: "View history",
      href: `/properties/${propertyId}/maintenance/history`,
    },
    {
      label: "Availability",
      action: "View unit calendar",
      href: hrefs.calendar,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">
              Physical unit details
            </h2>
            <button
              type="button"
              onClick={onEdit}
              className={smallOutlineButton}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit internal details
            </button>
          </div>
          <dl className="mt-2 divide-y divide-line">
            {[
              { label: "Physical identifier", value: linked.id },
              { label: "Floor", value: linked.floor || "—" },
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
                value: <ConditionPill state={linked.condition} />,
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
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 py-3 text-[13px]"
              >
                <dt className="text-ink-muted">{row.label}</dt>
                <dd className="text-right font-semibold text-ink">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Source records</h2>
          <dl className="mt-2 divide-y divide-line">
            {sources.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 py-3 text-[13px]"
              >
                <dt className="text-ink-muted">{row.label}</dt>
                <dd>
                  <Link href={row.href} className={linkClasses}>
                    {row.action}
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className={cardClasses}>
        <h2 className="text-lg font-bold text-ink">Upcoming stays</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                {[
                  "Guest",
                  "Reservation",
                  "Stay dates",
                  "Booking status",
                  "Physical unit",
                ].map((column, index, all) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-3 py-2.5 font-semibold",
                      index === 0 && "rounded-l-lg",
                      index === all.length - 1 && "rounded-r-lg",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stays.map((item) => (
                <tr
                  key={item.reference}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-3 font-semibold text-ink">
                    {item.guest}
                  </td>
                  <td className="px-3 py-3">
                    <Link href={hrefs.reservations} className={linkClasses}>
                      {item.reference}
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {spanLabel(item.checkIn, item.checkOut, true)}
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={item.status === "confirmed" ? "green" : "blue"}>
                      {item.status === "confirmed" ? "Confirmed" : "In-house"}
                    </Pill>
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {linked.id} · Fixed unit
                  </td>
                </tr>
              ))}
              {stays.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-8 text-center text-xs text-ink-muted"
                  >
                    No upcoming stays for {linked.id}.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function useRegisterLinked(model: UnitModel, today: string, offer: UnitOffer) {
  const account = useAccount();
  return () => {
    registerUnits(
      model,
      today,
      offer.id,
      [offer.reference],
      { floor: "", location: "", note: "" },
      account.name,
    );
    toast({
      title: `${offer.reference} registered`,
      description: "Record the housekeeping assessment before activating.",
    });
  };
}

function ActivationCardAction({
  model,
  offer,
  today,
}: {
  model: UnitModel;
  offer: UnitOffer;
  today: string;
}) {
  const registerLinked = useRegisterLinked(model, today, offer);
  return (
    <button
      type="button"
      onClick={registerLinked}
      className={cn(primaryButton, "mt-5 h-10 px-4 text-[13px]")}
    >
      <Plus className="size-4" aria-hidden="true" />
      Register {offer.reference}
    </button>
  );
}

function PoolUnitsTab({
  propertyId,
  offer,
  units,
  data,
  today,
}: {
  propertyId: string;
  offer: UnitOffer;
  units: PhysicalUnit[];
} & UnitContext) {
  const hrefs = unitHrefs(propertyId);
  return (
    <>
      <section className={cardClasses}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Physical units</h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Manage registered units in this accommodation.
            </p>
          </div>
          <Link
            href={hrefs.register(offer.id)}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add units
          </Link>
        </div>
        {units.length ? (
          <UnitsTable
            propertyId={propertyId}
            data={data}
            today={today}
            units={units}
          />
        ) : (
          <div className="mt-4 flex flex-col items-center rounded-lg bg-canvas px-4 py-10 text-center">
            <Building2
              className="size-6 text-ink-muted"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p className="mt-2 text-[13px] font-semibold text-ink">
              No physical units registered
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Register the units that will be sold under {offer.name}.
            </p>
          </div>
        )}
      </section>
      <Note tone="info" title="Pool allocation" className="mt-4">
        Check capacity for the full stay at booking. Allocate a compatible Ready
        unit at check-in.
      </Note>
    </>
  );
}

function AmenitiesTab({
  propertyId,
  offer,
  onOpenGallery,
}: {
  propertyId: string;
  offer: UnitOffer;
  onOpenGallery: (index: number) => void;
}) {
  const previews = offer.photos.slice(0, 4);
  return (
    <div className="flex flex-col gap-5">
      <section className={cardClasses}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Listing photos ({offer.photos.length})
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Photos that represent this accommodation and appear on eligible
              public listings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenGallery(0)}
            disabled={!offer.photos.length}
            className={smallOutlineButton}
          >
            View all {offer.photos.length} photos
          </button>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {previews.map((photo, index) => (
            <li key={photo.id}>
              <PhotoCard photo={photo} onOpen={() => onOpenGallery(index)} />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-muted">
          Showing {previews.length} photo previews. Open the gallery to browse
          all {offer.photos.length} photos.
        </p>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">
            Amenities &amp; services
          </h2>
          <h3 className="mt-3 text-sm font-bold text-ink">
            Included amenities
          </h3>
          <CheckChips items={offer.amenities} />
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Included services</h3>
            <CheckChips items={offer.services} />
          </div>
        </section>
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Rules</h2>
          <h3 className="mt-3 text-sm font-bold text-ink">
            Accommodation rules
          </h3>
          <BulletList items={offer.rules} />
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Property rules</h3>
            <p className="mt-1.5 text-[13px] text-ink-muted">
              Quiet hours · 10:00 pm–7:00 am. Manage property-wide rules in{" "}
              <Link
                href={`/properties/${propertyId}/settings/stay-policies`}
                className={cn(
                  "rounded font-semibold text-brand-600 hover:text-brand-700",
                  focusRing,
                )}
              >
                Property Settings
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

const actionOptions: { value: "all" | ActivityKind; label: string }[] = [
  { value: "all", label: "All actions" },
  { value: "photos", label: "Photos updated" },
  { value: "details", label: "Listing details updated" },
  { value: "rooms", label: "Units registered" },
  { value: "registered", label: "Accommodation registered" },
];

const dateOptions = [
  { value: "all", label: "All dates" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

function ActivityTab({
  activity,
  today,
  onOpenActivity,
}: {
  activity: RoomTypeActivity[];
  today: string;
  onOpenActivity: (activity: RoomTypeActivity) => void;
}) {
  const [action, setAction] = useState("all");
  const [range, setRange] = useState("all");
  const cutoff =
    range !== "all"
      ? parseDateKey(today).getTime() - (Number(range) - 1) * 86400000
      : null;
  const visible = activity.filter(
    (item) =>
      (action === "all" || item.kind === action) &&
      (cutoff === null || new Date(item.at).getTime() >= cutoff),
  );

  return (
    <section className={cardClasses}>
      <h2 className="text-lg font-bold text-ink">Activity history</h2>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <SelectMenu
          label="Action"
          value={action}
          options={actionOptions}
          onChange={setAction}
          className="w-full sm:w-[160px]"
        />
        <SelectMenu
          label="Date"
          value={range}
          options={dateOptions}
          onChange={setRange}
          className="w-full sm:w-[150px]"
        />
      </div>
      {visible.length ? (
        <ul className="mt-2 divide-y divide-line">
          {visible.map((item) => (
            <ActivityRow
              key={item.id}
              activity={item}
              onOpen={() => onOpenActivity(item)}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-lg bg-canvas px-4 py-10 text-center">
          <CircleCheck
            className="size-6 text-ink-muted"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="mt-2 text-[13px] font-semibold text-ink">
            No activity found
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            No activity matches these filters.
          </p>
        </div>
      )}
    </section>
  );
}
