"use client";

import { useId, useState } from "react";
import {
  Archive,
  BedDouble,
  Building2,
  CalendarDays,
  CircleCheck,
  Lock,
  Pause,
  Pencil,
  Plus,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Activity,
  type ActivationChecklist,
  type Offer,
  type Space,
} from "@/lib/api/inventory";
import { fieldError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import {
  formatMoney,
  isOccupiedSpace,
  isRetiredSpace,
  offerImages,
  offerName,
  useActivationChecklist,
  useActivities,
  useAllSpaces,
  useInventoryRefresh,
  useOffer,
  useOffers,
  useToday,
} from "@/lib/rooms/inventory";
import { shiftDay } from "@/lib/rooms/format";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { Pagination } from "../reservations/pagination";
import { Checkbox } from "../ui/checkbox";
import { FormAlert } from "../ui/form-alert";
import { OptionSelect } from "../ui/option-select";
import { LoadError } from "../ui/load-error";
import { Menu, menuItemClasses } from "../ui/menu";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalFieldClasses,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import { StopSellingModal } from "./restriction-modals";
import { primaryButton } from "./room-parts";
import {
  bedSummary,
  guestCapacity,
  offerStatus,
  offerToForm,
} from "./room-type-form";
import {
  ActivityDetailsModal,
  ActivityRow,
  ActivityTable,
  Breadcrumb,
  CheckChips,
  GalleryModal,
  Note,
  PhotoCard,
  Pill,
  TypePhoto,
  cardClasses,
  photoLabel,
  smallOutlineButton,
} from "./type-parts";
import {
  InfoBox,
  PageShell,
  offerWords,
  plural,
  unitHrefs,
} from "./unit-parts";
import { UnitsTable } from "./unit-record";
import { dispositionOf } from "./units-overview";

type TabKey = "overview" | "units" | "amenities" | "activity";

type Modals = "stop" | "deactivate" | "retire" | null;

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

export function UnitOfferDetail({
  propertyId,
  offerId,
}: {
  propertyId: string;
  offerId: string;
}) {
  const offer = useOffer(offerId);
  const spaces = useAllSpaces({ offerId });
  const failed = offer.error ?? spaces.error;
  if (failed)
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          if (offer.error) offer.refetch();
          if (spaces.error) spaces.refetch();
        }}
        retrying={offer.isFetching || spaces.isFetching}
      />
    );
  if (!offer.data || !spaces.data) return <PageSpinner />;
  return (
    <DetailView
      propertyId={propertyId}
      offer={offer.data}
      units={spaces.data.filter((space) => !isRetiredSpace(space))}
    />
  );
}

function DetailView({
  propertyId,
  offer,
  units,
}: {
  propertyId: string;
  offer: Offer;
  units: Space[];
}) {
  const searchParams = useSearchParams();
  const { can } = useWorkspace();
  const checklist = useActivationChecklist(offer.id);
  const [gallery, setGallery] = useState<number | null>(null);
  const [openActivity, setOpenActivity] = useState<Activity | null>(null);
  const [modal, setModal] = useState<Modals>(null);
  const hrefs = unitHrefs(propertyId);
  const words = offerWords[offer.kind];
  const distinct = offer.kind === "SHORTLET_UNIT";
  const name = offerName(offer);
  const images = offerImages(offer).map((image) => image.url);
  const form = offerToForm(offer);
  const canWrite = can("inventory.write");
  const active = checklist.data?.offer.isActive ?? offer.isActive ?? false;
  const status = checklist.data
    ? {
        label: humanize(checklist.data.offer.status),
        tone: checklist.data.offer.isActive
          ? ("green" as const)
          : ("gray" as const),
      }
    : offerStatus(offer);
  const requested = searchParams.get("tab");
  const tab: TabKey =
    requested === "units" ||
    requested === "amenities" ||
    requested === "activity"
      ? requested
      : "overview";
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
          { label: name },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">{name}</h1>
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
                {canWrite ? (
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
                    <Link
                      role="menuitem"
                      href={hrefs.register(offer.id)}
                      onClick={close}
                      className={cn(menuItemClasses, "items-start")}
                    >
                      <MenuEntry
                        icon={Plus}
                        title="Add physical units"
                        description="Register units under this offer"
                      />
                    </Link>
                  </>
                ) : null}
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
                {canWrite ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        setModal("stop");
                      }}
                      className={cn(menuItemClasses, "items-start")}
                    >
                      <MenuEntry
                        icon={Lock}
                        title="Stop selling"
                        description="Pause new bookings by channel/date"
                      />
                    </button>
                    {active ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          close();
                          setModal("deactivate");
                        }}
                        className={cn(menuItemClasses, "items-start")}
                      >
                        <MenuEntry
                          icon={Pause}
                          title="Deactivate"
                          description="Stop new sales for this offer"
                        />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        setModal("retire");
                      }}
                      className={cn(menuItemClasses, "items-start")}
                    >
                      <MenuEntry
                        icon={Archive}
                        title="Retire"
                        description="Permanently withdraw this offer"
                      />
                    </button>
                  </>
                ) : null}
              </>
            )}
          </Menu>
          {canWrite ? (
            <Link
              href={hrefs.edit(offer.id)}
              className={cn(primaryButton, "h-10 px-4 text-[13px]")}
            >
              <Pencil className="size-4" aria-hidden="true" />
              {editLabel}
            </Link>
          ) : null}
        </div>
      </header>

      <section className="mt-5 flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:p-5">
        <button
          type="button"
          onClick={() => images.length && setGallery(0)}
          aria-label={`Open ${name} photos`}
          className={cn("shrink-0 overflow-hidden rounded-lg", focusRing)}
        >
          <TypePhoto
            url={images[0]}
            alt={name}
            sizes="240px"
            priority
            className="aspect-[4/3] w-full sm:w-[230px]"
          />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-ink">{name}</h2>
            {status ? <Pill tone={status.tone}>{status.label}</Pill> : null}
          </div>
          {offer.description ? (
            <p className="mt-1 text-[13px] text-ink-muted">
              {offer.description}
            </p>
          ) : null}
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            <InfoBox
              icon={UserRound}
              label="Guest capacity"
              value={guestCapacity(form)}
            />
            <InfoBox
              icon={BedDouble}
              label="Bed configuration"
              value={bedSummary(form)}
            />
            <InfoBox
              icon={Building2}
              label={distinct ? "Physical unit" : "Physical units"}
              value={
                distinct
                  ? (units[0]?.identifier ?? "Awaiting registration")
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

      <div className="mt-5">
        {tab === "overview" ? (
          <OverviewTab
            propertyId={propertyId}
            offer={offer}
            units={units}
            active={active}
            checklist={checklist}
            onOpenActivity={setOpenActivity}
          />
        ) : tab === "units" ? (
          <UnitsTab propertyId={propertyId} offer={offer} units={units} />
        ) : tab === "amenities" ? (
          <AmenitiesTab
            propertyId={propertyId}
            offer={offer}
            images={images}
            onOpenGallery={setGallery}
          />
        ) : (
          <ActivityTab offerId={offer.id} onOpenActivity={setOpenActivity} />
        )}
      </div>

      {gallery !== null ? (
        <GalleryModal
          name={name}
          images={images}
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
      {modal === "stop" ? (
        <StopSellingModal
          propertyId={propertyId}
          initialOfferId={offer.id}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "deactivate" || modal === "retire" ? (
        <ReasonModal
          propertyId={propertyId}
          offer={offer}
          action={modal}
          onClose={() => setModal(null)}
        />
      ) : null}
    </PageShell>
  );
}

function ReasonModal({
  propertyId,
  offer,
  action,
  onClose,
}: {
  propertyId: string;
  offer: Offer;
  action: "deactivate" | "retire";
  onClose: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const [reason, setReason] = useState("");
  const name = offerName(offer);
  const retire = action === "retire";

  const submit = useMutation({
    mutationFn: () =>
      retire
        ? inventoryApi.retireOffer(
            workspace.propertyId,
            offer.id,
            reason.trim(),
          )
        : inventoryApi.deactivate(
            workspace.propertyId,
            offer.id,
            reason.trim(),
          ),
    onSuccess: async () => {
      await refresh();
      toast({
        title: retire ? `${name} retired` : `${name} deactivated`,
        description: retire
          ? "It no longer takes new bookings."
          : "New sales are stopped for this offer.",
      });
      onClose();
      if (retire) router.push(unitHrefs(propertyId).offers);
    },
  });
  const message = fieldError(submit.error, "reason");

  return (
    <Modal
      onClose={onClose}
      busy={submit.isPending}
      size="md"
      title={retire ? `Retire ${name}` : `Deactivate ${name}`}
      description={
        retire
          ? "Retirement is permanent and refused while anything is committed."
          : "Deactivation stops new sales. Existing bookings are kept."
      }
    >
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <FormAlert error={submit.error} />
        <div>
          <label htmlFor={`${id}-reason`} className={modalLabelClasses}>
            Reason <span className="text-danger">*</span>
          </label>
          <OptionSelect
            group="inventory.offerRetirementReasons"
            id={`${id}-reason`}
            value={reason}
            required
            aria-invalid={Boolean(message)}
            onChange={setReason}
            placeholder="Select a reason"
            className={cn(modalFieldClasses, "aria-invalid:border-danger")}
          />
          {message ? (
            <p className="mt-1 text-xs text-danger">{message}</p>
          ) : null}
        </div>
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={submit.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          tone="danger"
          onClick={() => submit.mutate()}
          pending={submit.isPending}
          disabled={!reason.trim()}
        >
          {retire ? "Retire" : "Deactivate"}
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function OverviewTab({
  propertyId,
  offer,
  units,
  active,
  checklist,
  onOpenActivity,
}: {
  propertyId: string;
  offer: Offer;
  units: Space[];
  active: boolean;
  checklist: ReturnType<typeof useActivationChecklist>;
  onOpenActivity: (activity: Activity) => void;
}) {
  const hrefs = unitHrefs(propertyId);
  const activities = useActivities({
    relatedRecordType: "OFFER",
    relatedRecordId: offer.id,
    pageSize: 1,
  });
  const latest = activities.data?.items[0];
  const form = offerToForm(offer);
  const count = (state: ReturnType<typeof dispositionOf>) =>
    units.filter((unit) => dispositionOf(unit) === state).length;
  const occupied = units.filter(isOccupiedSpace).length;
  const summary = [
    { label: "Registered", value: String(units.length) },
    { label: "Occupied", value: String(occupied) },
    { label: "Vacant · Ready", value: String(count("ready")) },
    { label: "Vacant · Not Ready", value: String(count("not-ready")) },
    { label: "Vacant · Blocked", value: String(count("blocked")) },
    {
      label: "Current occupancy",
      value: units.length
        ? `${Math.round((occupied / units.length) * 100)}%`
        : "0%",
    },
  ];
  const info = [
    { label: "Public name", value: offerName(offer) },
    ...(offer.internalName
      ? [{ label: "Internal name", value: offer.internalName }]
      : []),
    ...(offer.proposedPublicName
      ? [
          {
            label: "Proposed public name",
            value: `${offer.proposedPublicName}${
              offer.proposedNameStatus
                ? ` · ${humanize(offer.proposedNameStatus)}`
                : ""
            }`,
          },
        ]
      : []),
    { label: "Description", value: offer.description || "—" },
    { label: "Maximum adults", value: form.adults || "—" },
    { label: "Maximum children", value: form.children || "—" },
    { label: "Maximum guests", value: form.maximumGuests || "—" },
    { label: "Bed configuration", value: bedSummary(form) },
  ];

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
            {offer.amenities.length ? (
              <CheckChips items={offer.amenities} />
            ) : (
              <p className="mt-1.5 text-[13px] text-ink-muted">
                No amenities listed.
              </p>
            )}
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
          {activities.error ? (
            <FormAlert error={activities.error} className="mt-3" />
          ) : latest ? (
            <ul className="mt-1">
              <ActivityRow
                activity={latest}
                onOpen={() => onOpenActivity(latest)}
              />
            </ul>
          ) : activities.data ? (
            <p className="mt-3 text-[13px] text-ink-muted">
              No activity has been recorded yet.
            </p>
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

        {!active ? (
          <ActivationCard
            propertyId={propertyId}
            offer={offer}
            checklist={checklist}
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
                  {formatMoney(offer.nightlyRate, offer.currency) ?? "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Weekend nightly rate</dt>
                <dd className="font-semibold text-ink">
                  {formatMoney(offer.weekendRate, offer.currency) ?? "—"}
                </dd>
              </div>
            </dl>
            {offer.kind === "SHORTLET_UNIT" ? (
              <Note tone="info" title="Exact unit sales" className="mt-1">
                Every booking for this offer reserves its registered unit.
              </Note>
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

function ActivationCard({
  propertyId,
  offer,
  checklist,
}: {
  propertyId: string;
  offer: Offer;
  checklist: ReturnType<typeof useActivationChecklist>;
}) {
  const id = useId();
  const workspace = useWorkspace();
  const refresh = useInventoryRefresh();
  const hrefs = unitHrefs(propertyId);
  const [declared, setDeclared] = useState(false);
  const data: ActivationChecklist | undefined = checklist.data;

  const activate = useMutation({
    mutationFn: () =>
      inventoryApi.activate(
        workspace.propertyId,
        offer.id,
        data?.managementDeclarationRequired
          ? { managementDeclaration: true }
          : {},
      ),
    onSuccess: async () => {
      await refresh();
      toast({
        title: `${offerName(offer)} activated`,
        description: "Now available for eligible new bookings.",
      });
    },
  });

  const action = !data ? null : data.ready ? (
    workspace.can("inventory.write") ? (
      <button
        type="button"
        onClick={() => activate.mutate()}
        disabled={
          activate.isPending ||
          (data.managementDeclarationRequired && !declared)
        }
        aria-busy={activate.isPending || undefined}
        className={cn(primaryButton, "h-9 px-3.5 text-[13px]")}
      >
        Activate
      </button>
    ) : null
  ) : data.outstanding.includes("rooms") ? (
    workspace.can("inventory.write") ? (
      <Link href={hrefs.register(offer.id)} className={smallOutlineButton}>
        Register units
      </Link>
    ) : null
  ) : data.outstanding.includes("assessment") &&
    workspace.can("housekeeping.write") ? (
    <Link href={hrefs.housekeeping} className={smallOutlineButton}>
      Record assessment
    </Link>
  ) : null;

  return (
    <section className={cardClasses}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Activation requirements</h2>
        {action}
      </div>
      {checklist.error ? (
        <LoadError
          error={checklist.error}
          onRetry={() => checklist.refetch()}
          retrying={checklist.isFetching}
          className="py-8"
        />
      ) : !data ? (
        <PageSpinner />
      ) : (
        <>
          <dl className="mt-2 divide-y divide-line">
            {data.requirements.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 py-3 text-[13px] last:pb-0"
              >
                <dt className="text-ink-muted">
                  {row.label}
                  {row.detail ? (
                    <span className="mt-0.5 block text-xs">{row.detail}</span>
                  ) : null}
                </dt>
                <dd>
                  <Pill tone={row.met ? "green" : "amber"}>
                    {row.met ? "Complete" : "Incomplete"}
                  </Pill>
                </dd>
              </div>
            ))}
          </dl>
          {data.managementDeclarationRequired && data.ready ? (
            <label
              htmlFor={`${id}-declare`}
              className="mt-3 flex items-start gap-2.5 text-xs text-ink-muted"
            >
              <Checkbox
                id={`${id}-declare`}
                checked={declared}
                onChange={(event) => setDeclared(event.target.checked)}
                className="mt-px"
              />
              I confirm this offer is ready to be managed and sold.
            </label>
          ) : null}
          <FormAlert error={activate.error} className="mt-3" />
        </>
      )}
    </section>
  );
}

function UnitsTab({
  propertyId,
  offer,
  units,
}: {
  propertyId: string;
  offer: Offer;
  units: Space[];
}) {
  const { can } = useWorkspace();
  const offers = useOffers();
  const hrefs = unitHrefs(propertyId);
  const pool = offer.kind === "IDENTICAL_UNIT_POOL";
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
          {can("inventory.write") ? (
            <Link
              href={hrefs.register(offer.id)}
              className={cn(primaryButton, "h-10 px-4 text-[13px]")}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add units
            </Link>
          ) : null}
        </div>
        {units.length ? (
          <UnitsTable
            propertyId={propertyId}
            units={units}
            offers={offers.data ?? [offer]}
            showType={false}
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
              Register the units that will be sold under {offerName(offer)}.
            </p>
          </div>
        )}
      </section>
      <Note
        tone="info"
        title={pool ? "Pool allocation" : "Exact physical unit"}
        className="mt-4"
      >
        {pool
          ? "Check capacity for the full stay at booking. Allocate a compatible Ready unit at check-in."
          : "A reservation keeps the exact unit it was booked for."}
      </Note>
    </>
  );
}

function AmenitiesTab({
  propertyId,
  offer,
  images,
  onOpenGallery,
}: {
  propertyId: string;
  offer: Offer;
  images: string[];
  onOpenGallery: (index: number) => void;
}) {
  const previews = images.slice(0, 4);
  return (
    <div className="flex flex-col gap-5">
      <section className={cardClasses}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Listing photos ({images.length})
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Photos that represent this accommodation and appear on eligible
              public listings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenGallery(0)}
            disabled={!images.length}
            className={smallOutlineButton}
          >
            View all {plural(images.length, "photo")}
          </button>
        </div>
        {previews.length ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {previews.map((url, index) => (
              <li key={`${url}-${index}`}>
                <PhotoCard
                  url={url}
                  label={photoLabel(index)}
                  onOpen={() => onOpenGallery(index)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-[13px] text-ink-muted">No photos yet.</p>
        )}
      </section>

      <section className={cardClasses}>
        <h2 className="text-lg font-bold text-ink">Amenities</h2>
        {offer.amenities.length ? (
          <CheckChips items={offer.amenities} />
        ) : (
          <p className="mt-2 text-[13px] text-ink-muted">
            No amenities listed.
          </p>
        )}
        <div className="mt-4 border-t border-line pt-4">
          <h3 className="text-sm font-bold text-ink">Property rules</h3>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            Manage property-wide rules in{" "}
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
  );
}

const dateOptions = [
  { value: "all", label: "All dates" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

const activityPageSize = 7;

function ActivityTab({
  offerId,
  onOpenActivity,
}: {
  offerId: string;
  onOpenActivity: (activity: Activity) => void;
}) {
  const today = useToday();
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const from =
    range !== "all" && today
      ? shiftDay(today, -(Number(range) - 1))
      : undefined;
  const activities = useActivities(
    {
      relatedRecordType: "OFFER",
      relatedRecordId: offerId,
      from,
      sort: "desc",
      page,
      pageSize: activityPageSize,
    },
    range === "all" || Boolean(today),
  );
  const items = activities.data?.items ?? [];
  const pageCount = activities.data?.pagination.totalPages ?? 1;

  return (
    <section className={cardClasses}>
      <h2 className="text-lg font-bold text-ink">Activity history</h2>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <SelectMenu
          label="Date"
          value={range}
          options={dateOptions}
          onChange={(value) => {
            setRange(value);
            setPage(1);
          }}
          className="w-full sm:w-[150px]"
        />
      </div>
      {activities.error ? (
        <LoadError
          error={activities.error}
          onRetry={() => activities.refetch()}
          retrying={activities.isFetching}
          className="py-10"
        />
      ) : !activities.data ? (
        <PageSpinner />
      ) : items.length ? (
        <>
          <ActivityTable items={items} onOpen={onOpenActivity} />
          {pageCount > 1 ? (
            <div className="mt-4 flex justify-end">
              <Pagination
                page={page}
                pageCount={pageCount}
                onChange={setPage}
              />
            </div>
          ) : null}
        </>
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
            {range === "all"
              ? "No activity has been recorded yet."
              : "No activity matches these filters."}
          </p>
        </div>
      )}
    </section>
  );
}
