"use client";

import { useState } from "react";
import {
  Archive,
  BedDouble,
  Building2,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CirclePause,
  Lock,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  inventoryApi,
  type Activity,
  type ActivationChecklist,
  type Offer,
  type Space,
  type SpaceCondition,
  type SpaceQuery,
} from "@/lib/api/inventory";
import { humanize } from "@/lib/api/labels";
import { floorLabel, shiftDay } from "@/lib/rooms/format";
import {
  conditionLabel,
  formatMoney,
  isOccupiedSpace,
  isRetiredSpace,
  offerImages,
  offerName,
  publicName,
  useActivationChecklist,
  useActivities,
  useAllSpaces,
  useInventoryRefresh,
  useRestrictions,
  useSpaces,
  useToday,
} from "@/lib/rooms/inventory";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { FormAlert } from "../ui/form-alert";
import { LoadError } from "../ui/load-error";
import { Menu, menuItemClasses } from "../ui/menu";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalLabelClasses,
} from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { SelectMenu } from "../ui/select-menu";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  AssessRoomsModal,
  requirementLabel,
  requirementTone,
} from "./activate-room-type";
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
  Breadcrumb,
  CheckChips,
  GalleryModal,
  PhotoCard,
  Pill,
  TypePhoto,
  cardClasses,
  linkClasses,
  photoLabel,
  smallOutlineButton,
  type PillTone,
} from "./type-parts";

type TabKey = "overview" | "rooms" | "amenities" | "activity";

type DetailProps = {
  propertyId: string;
  offer: Offer;
};

const conditionTones: Record<SpaceCondition, PillTone> = {
  READY: "green",
  CLEAN: "blue",
  DIRTY: "amber",
  NOT_ASSESSED: "gray",
};

type Counts = {
  registered: number;
  occupied: number;
  ready: number;
  notReady: number;
  blocked: number;
};

function countSpaces(spaces: Space[]): Counts {
  const active = spaces.filter((space) => !isRetiredSpace(space));
  const state = (value: string) =>
    active.filter((space) => space.sellingState === value).length;
  return {
    registered: active.length,
    occupied: active.filter(isOccupiedSpace).length,
    ready: state("VACANT_READY"),
    notReady: state("VACANT_NOT_READY"),
    blocked: state("VACANT_BLOCKED"),
  };
}

function InfoBox({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-canvas px-3 py-2.5">
      <Icon
        className="mt-0.5 size-4 shrink-0 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-[11px] text-ink-muted">{label}</p>
        <p className="mt-0.5 text-[13px] font-semibold text-ink">{value}</p>
      </div>
    </div>
  );
}

function MenuEntry({
  icon: Icon,
  title,
  description,
  danger,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  danger?: boolean;
}) {
  return (
    <>
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0 self-start",
          danger ? "text-danger" : "text-ink-muted",
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="min-w-0">
        <span
          className={cn(
            "block text-[13px] font-semibold",
            danger ? "text-danger" : "text-brand-600",
          )}
        >
          {title}
        </span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </>
  );
}

export function RoomTypeDetail({ propertyId, offer }: DetailProps) {
  const searchParams = useSearchParams();
  const { can } = useWorkspace();
  const spaces = useAllSpaces({ offerId: offer.id });
  const checklist = useActivationChecklist(offer.id);
  const [gallery, setGallery] = useState<number | null>(null);
  const [openActivity, setOpenActivity] = useState<Activity | null>(null);
  const [modal, setModal] = useState<"sale" | "deactivate" | null>(null);

  const name = offerName(offer);
  const images = offerImages(offer).map((image) => image.url);
  const form = offerToForm(offer);
  const counts = spaces.data ? countSpaces(spaces.data) : null;
  const active = checklist.data?.offer.isActive ?? offer.isActive ?? null;
  const status = offerStatus({
    status: offer.status ?? checklist.data?.offer.status,
    isActive: active ?? undefined,
  });
  const draft = active === false && offer.registered === 0;
  const writable = can("inventory.write");

  const requested = searchParams.get("tab");
  const tab: TabKey =
    requested === "rooms" ||
    requested === "amenities" ||
    requested === "activity"
      ? requested
      : "overview";
  const roomsHref = `/properties/${propertyId}/rooms`;
  const typeHref = `${roomsHref}/types/${offer.id}`;
  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "rooms", label: `Physical rooms (${offer.registered})` },
    { key: "amenities", label: "Amenities & Images" },
    { key: "activity", label: "Activity" },
  ];

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-10 sm:px-6">
      <Breadcrumb
        items={[
          { label: "Rooms & Inventory", href: roomsHref },
          { label: "Room types", href: `${roomsHref}/types` },
          { label: name },
        ]}
      />
      <header className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">{name}</h1>
          <p className="mt-1 text-sm text-ink-muted">{humanize(offer.kind)}</p>
        </div>
        {!writable ? null : draft ? (
          <Link
            href={`${typeHref}/register`}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Register rooms
          </Link>
        ) : (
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
                    href={`${typeHref}/edit`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Pencil}
                      title="Edit room type"
                      description="Update public information and photos"
                    />
                  </Link>
                  <Link
                    role="menuitem"
                    href={`${typeHref}/register`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Plus}
                      title="Add physical rooms"
                      description="Register actual rooms under this type"
                    />
                  </Link>
                  <Link
                    role="menuitem"
                    href={`${roomsHref}/rates`}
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
                      setModal("sale");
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
                        icon={CirclePause}
                        title="Deactivate room type"
                        description="Stop new sales of this offer"
                      />
                    </button>
                  ) : (
                    <Link
                      role="menuitem"
                      href={`${typeHref}/activate`}
                      onClick={close}
                      className={cn(menuItemClasses, "items-start")}
                    >
                      <MenuEntry
                        icon={CircleCheck}
                        title="Activate room type"
                        description="Review the checklist and open sales"
                      />
                    </Link>
                  )}
                  <Link
                    role="menuitem"
                    href={`${typeHref}/retire`}
                    onClick={close}
                    className={cn(menuItemClasses, "items-start")}
                  >
                    <MenuEntry
                      icon={Archive}
                      title="Retire room type"
                      description="Protect commitments and retain history"
                      danger
                    />
                  </Link>
                </>
              )}
            </Menu>
            <Link
              href={`${typeHref}/edit`}
              className={cn(primaryButton, "h-10 px-4 text-[13px]")}
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit room type
            </Link>
          </div>
        )}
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
              label="Physical rooms"
              value={`${offer.registered} registered`}
            />
          </div>
        </div>
      </section>

      <nav
        aria-label="Room type sections"
        className="mt-5 flex gap-6 overflow-x-auto border-b border-line"
      >
        {tabs.map((item) => (
          <Link
            key={item.key}
            href={
              item.key === "overview" ? typeHref : `${typeHref}?tab=${item.key}`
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
            offer={offer}
            counts={counts}
            countsError={spaces.error}
            checklist={checklist.data ?? null}
            checklistError={checklist.error}
            spaces={spaces.data ?? []}
            propertyId={propertyId}
            onOpenActivity={setOpenActivity}
          />
        ) : tab === "rooms" ? (
          <RoomsTab offer={offer} propertyId={propertyId} />
        ) : tab === "amenities" ? (
          <AmenitiesTab
            offer={offer}
            images={images}
            onOpenGallery={setGallery}
          />
        ) : (
          <ActivityTab offer={offer} onOpenActivity={setOpenActivity} />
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
      {modal === "sale" ? (
        <StopSellingModal
          propertyId={propertyId}
          initialOfferId={offer.id}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "deactivate" ? (
        <DeactivateModal offer={offer} onClose={() => setModal(null)} />
      ) : null}
    </div>
  );
}

function DeactivateModal({
  offer,
  onClose,
}: {
  offer: Offer;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const refresh = useInventoryRefresh();
  const [reason, setReason] = useState("");
  const deactivate = useMutation({
    mutationFn: () =>
      inventoryApi.deactivate(propertyId, offer.id, reason.trim()),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Room type deactivated", description: offerName(offer) });
      onClose();
    },
  });
  return (
    <Modal
      onClose={onClose}
      busy={deactivate.isPending}
      title="Deactivate room type"
      description="New sales stop. Existing reservations are kept."
    >
      <label htmlFor="deactivate-reason" className={modalLabelClasses}>
        Reason <span className="text-danger">*</span>
      </label>
      <textarea
        id="deactivate-reason"
        rows={3}
        required
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none focus:border-brand-500"
      />
      <FormAlert error={deactivate.error} className="mt-4" />
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={deactivate.isPending}
        >
          Cancel
        </ModalButton>
        <ModalButton
          tone="danger"
          pending={deactivate.isPending}
          disabled={!reason.trim()}
          onClick={() => deactivate.mutate()}
        >
          Deactivate
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

function OverviewTab({
  offer,
  counts,
  countsError,
  checklist,
  checklistError,
  spaces,
  propertyId,
  onOpenActivity,
}: {
  offer: Offer;
  counts: Counts | null;
  countsError: unknown;
  checklist: ActivationChecklist | null;
  checklistError: unknown;
  spaces: Space[];
  propertyId: string;
  onOpenActivity: (activity: Activity) => void;
}) {
  const activity = useActivities({
    relatedRecordType: "OFFER",
    relatedRecordId: offer.id,
    sort: "desc",
    pageSize: 1,
  });
  const pauses = useRestrictions({
    offerId: offer.id,
    kind: "STOP_SELL",
    activeOnly: true,
  });
  const latest = activity.data?.items[0];
  const value = (number: number | undefined) =>
    counts && number !== undefined ? String(number) : "—";
  const summary = [
    { label: "Registered", value: value(counts?.registered) },
    { label: "Occupied", value: value(counts?.occupied) },
    { label: "Vacant · Ready", value: value(counts?.ready) },
    { label: "Vacant · Not Ready", value: value(counts?.notReady) },
    { label: "Vacant · Blocked", value: value(counts?.blocked) },
    {
      label: "Current occupancy",
      value:
        counts && counts.registered
          ? `${Math.round((counts.occupied / counts.registered) * 100)}%`
          : "—",
    },
  ];
  const typeHref = `/properties/${propertyId}/rooms/types/${offer.id}`;
  const form = offerToForm(offer);
  const info = [
    { label: "Public name", value: publicName(offer) },
    ...(offer.proposedPublicName
      ? [
          {
            label: "Proposed public name",
            value: offer.proposedNameStatus
              ? `${offer.proposedPublicName} · ${humanize(offer.proposedNameStatus)}`
              : offer.proposedPublicName,
          },
        ]
      : []),
    { label: "Internal name", value: offer.internalName ?? "—" },
    { label: "Description", value: offer.description ?? "—" },
    { label: "Accommodation type", value: humanize(offer.kind) },
    { label: "Maximum adults", value: form.adults || "—" },
    { label: "Maximum children", value: form.children || "—" },
    { label: "Maximum guests", value: form.maximumGuests || "—" },
    { label: "Bed configuration", value: bedSummary(form) },
  ];
  const paused = (channel: "DIRECT" | "MARKETPLACE") =>
    pauses.data?.items.some(
      (item) => item.channel === channel || item.channel === "BOTH",
    );
  const salesPill = (channel: "DIRECT" | "MARKETPLACE") =>
    pauses.error ? (
      <span className="text-ink-muted">—</span>
    ) : pauses.data ? (
      paused(channel) ? (
        <Pill tone="amber">Paused</Pill>
      ) : (
        <Pill tone="green">Open</Pill>
      )
    ) : null;
  const notAssessed = spaces.filter(
    (space) => !isRetiredSpace(space) && space.condition === "NOT_ASSESSED",
  );

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <section className={cardClasses}>
          <h2 className="text-lg font-bold text-ink">Room Type Information</h2>
          <dl className="mt-3">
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
          <div className="mt-2 border-t border-line pt-4">
            <h3 className="text-sm font-bold text-ink">Amenities</h3>
            <CheckChips items={offer.amenities} />
          </div>
        </section>

        <section className={cardClasses}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Recent activity</h2>
            <Link
              href={`${typeHref}?tab=activity`}
              className={smallOutlineButton}
            >
              View activity
            </Link>
          </div>
          {activity.error ? (
            <FormAlert error={activity.error} className="mt-3" />
          ) : latest ? (
            <ul className="mt-1">
              <ActivityRow
                activity={latest}
                onOpen={() => onOpenActivity(latest)}
              />
            </ul>
          ) : activity.data ? (
            <p className="mt-3 text-xs text-ink-muted">
              No activity recorded yet.
            </p>
          ) : null}
        </section>
      </div>

      <div className="flex flex-col gap-5">
        <section className="rounded-xl border border-brand-500/15 bg-brand-50/70 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">Room Type Summary</h2>
          {countsError ? (
            <FormAlert error={countsError} className="mt-3" />
          ) : null}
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

        {checklistError ? (
          <FormAlert error={checklistError} />
        ) : checklist && !checklist.offer.isActive ? (
          <ActivationCard
            propertyId={propertyId}
            offer={offer}
            checklist={checklist}
            notAssessed={notAssessed}
          />
        ) : (
          <section className={cardClasses}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Rates &amp; sales</h2>
              <Link
                href={`/properties/${propertyId}/rooms/rates`}
                className={smallOutlineButton}
              >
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
              {offer.weekendRate !== null ? (
                <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                  <dt className="text-ink-muted">Weekend nightly rate</dt>
                  <dd className="font-semibold text-ink">
                    {formatMoney(offer.weekendRate, offer.currency) ?? "—"}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
                <dt className="text-ink-muted">Direct sales</dt>
                <dd>{salesPill("DIRECT")}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 pt-3 text-[13px]">
                <dt className="text-ink-muted">Marketplace sales</dt>
                <dd>{salesPill("MARKETPLACE")}</dd>
              </div>
            </dl>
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
  notAssessed,
}: {
  propertyId: string;
  offer: Offer;
  checklist: ActivationChecklist;
  notAssessed: Space[];
}) {
  const { can } = useWorkspace();
  const [assessing, setAssessing] = useState(false);
  const typeHref = `/properties/${propertyId}/rooms/types/${offer.id}`;
  const outstanding = new Set(checklist.outstanding);

  return (
    <section className={cardClasses}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Activation requirements</h2>
        {!can("inventory.write") ? null : outstanding.has("rooms") ? (
          <Link href={`${typeHref}/register`} className={smallOutlineButton}>
            Register rooms
          </Link>
        ) : outstanding.has("assessment") &&
          notAssessed.length &&
          can("housekeeping.write") ? (
          <button
            type="button"
            onClick={() => setAssessing(true)}
            className={smallOutlineButton}
          >
            Record assessment
          </button>
        ) : checklist.ready ? (
          <Link
            href={`${typeHref}/activate`}
            className={cn(primaryButton, "h-9 px-3.5 text-[13px]")}
          >
            Activate
          </Link>
        ) : (
          <Link href={`${typeHref}/edit`} className={smallOutlineButton}>
            Complete listing
          </Link>
        )}
      </div>
      <dl className="mt-2 divide-y divide-line">
        {checklist.requirements.map((row) => (
          <div
            key={row.key}
            className="flex items-center justify-between gap-4 py-3 text-[13px]"
          >
            <dt className="text-ink-muted">{row.label}</dt>
            <dd>
              <Pill tone={requirementTone(row.met)}>
                {requirementLabel(row.met)}
              </Pill>
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 py-3 text-[13px] last:pb-0">
          <dt className="text-ink-muted">Offer status</dt>
          <dd>
            <Pill tone="gray">{humanize(checklist.offer.status)}</Pill>
          </dd>
        </div>
      </dl>
      {assessing ? (
        <AssessRoomsModal
          rooms={notAssessed}
          onClose={() => setAssessing(false)}
        />
      ) : null}
    </section>
  );
}

const pageSize = 6;

const occupancyOptions = [
  { value: "all", label: "All occupancy" },
  { value: "OCCUPIED", label: "Occupied" },
  { value: "VACANT", label: "Vacant" },
];

const conditionOptions = [
  { value: "all", label: "All conditions" },
  ...(["READY", "CLEAN", "DIRTY", "NOT_ASSESSED"] as SpaceCondition[]).map(
    (value) => ({ value, label: conditionLabel(value) }),
  ),
];

const blockOptions = [
  { value: "all", label: "All blocks" },
  { value: "blocked", label: "Blocked" },
  { value: "none", label: "Not blocked" },
];

function RoomsTab({ offer, propertyId }: { offer: Offer; propertyId: string }) {
  const { can } = useWorkspace();
  const [search, setSearch] = useState("");
  const [occupancy, setOccupancy] = useState("all");
  const [condition, setCondition] = useState("all");
  const [block, setBlock] = useState("all");
  const [page, setPage] = useState(1);
  const roomsHref = `/properties/${propertyId}/rooms`;
  const name = offerName(offer);
  const query: SpaceQuery = {
    offerId: offer.id,
    search: search.trim() || undefined,
    occupancy: occupancy === "all" ? undefined : occupancy,
    condition: condition === "all" ? undefined : (condition as SpaceCondition),
    blocked: block === "all" ? undefined : block === "blocked",
    page,
    pageSize,
  };
  const spaces = useSpaces(query);
  const filtering =
    Boolean(search.trim()) ||
    occupancy !== "all" ||
    condition !== "all" ||
    block !== "all";
  const filter = (set: (value: string) => void) => (value: string) => {
    set(value);
    setPage(1);
  };
  const visible = spaces.data?.items ?? [];
  const pages = Math.max(spaces.data?.pagination.totalPages ?? 1, 1);
  const total = spaces.data?.pagination.total ?? 0;
  const current = Math.min(page, pages);
  const addRooms = can("inventory.write");

  if (spaces.error)
    return (
      <section className={cardClasses}>
        <LoadError
          error={spaces.error}
          onRetry={() => spaces.refetch()}
          retrying={spaces.isFetching}
          className="py-10"
        />
      </section>
    );

  if (!spaces.data) return <PageSpinner />;

  if (!total && !filtering) {
    return (
      <section
        className={cn(
          cardClasses,
          "flex flex-col items-center pt-10 text-center",
        )}
      >
        <BedDouble
          className="size-6 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="mt-2 text-[13px] font-semibold text-ink">
          No physical rooms registered
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Register the physical rooms that will be sold under {name}.
        </p>
        {addRooms ? (
          <Link
            href={`${roomsHref}/types/${offer.id}/register`}
            className={cn(
              primaryButton,
              "mt-5 h-11 w-full justify-start px-4 text-[13px]",
            )}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add rooms
          </Link>
        ) : null}
      </section>
    );
  }

  return (
    <section className={cardClasses}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Physical rooms</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Manage registered rooms in this accommodation.
          </p>
        </div>
        {addRooms ? (
          <Link
            href={`${roomsHref}/types/${offer.id}/register`}
            className={cn(primaryButton, "h-10 px-4 text-[13px]")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add rooms
          </Link>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label className="flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[220px]">
          <Search
            className="size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search room number"
            aria-label="Search room number"
            className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <SelectMenu
          label="Occupancy"
          value={occupancy}
          options={occupancyOptions}
          onChange={filter(setOccupancy)}
          className="w-full sm:w-[160px]"
        />
        <SelectMenu
          label="Condition"
          value={condition}
          options={conditionOptions}
          onChange={filter(setCondition)}
          className="w-full sm:w-[160px]"
        />
        <SelectMenu
          label="Block"
          value={block}
          options={blockOptions}
          onChange={filter(setBlock)}
          className="w-full sm:w-[150px]"
        />
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead>
            <tr className="bg-canvas text-xs text-ink-muted">
              {[
                "Room",
                "Type",
                "Location",
                "Occupancy",
                "Last condition",
                "Current block",
                "Action",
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
            {visible.map((room) => {
              const occupied = isOccupiedSpace(room);
              const currentBlock =
                room.currentBlock &&
                room.currentBlock.status !== "RELEASED" &&
                room.currentBlock.status !== "CANCELLED"
                  ? room.currentBlock
                  : null;
              return (
                <tr
                  key={room.id}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="px-3 py-3 font-semibold text-ink">
                    {room.identifier}
                  </td>
                  <td className="px-3 py-3 text-ink">{name}</td>
                  <td className="px-3 py-3 text-ink">
                    {floorLabel(room.floor)}
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={occupied ? "blue" : "gray"}>
                      {occupied ? "Occupied" : "Vacant"}
                    </Pill>
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={conditionTones[room.condition] ?? "gray"}>
                      {conditionLabel(room.condition)}
                    </Pill>
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {currentBlock ? (
                      <Pill tone="red">{currentBlock.reason}</Pill>
                    ) : (
                      "None"
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`${roomsHref}/physical/${encodeURIComponent(room.id)}`}
                      className={linkClasses}
                    >
                      View details
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-10 text-center text-[13px] text-ink-muted"
                >
                  No rooms match your search or filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Showing {visible.length} of {total} {total === 1 ? "room" : "rooms"} ·
          Page {current} of {pages}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous page"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
            className={cn(
              "flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40",
              focusRing,
            )}
          >
            <ChevronLeft className="size-4" />
          </button>
          {Array.from({ length: pages }, (_, index) => index + 1).map(
            (number) => (
              <button
                key={number}
                type="button"
                aria-label={`Page ${number}`}
                aria-current={number === current ? "page" : undefined}
                onClick={() => setPage(number)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg border text-xs font-semibold transition-colors",
                  number === current
                    ? "border-brand-500 bg-brand-500 text-white"
                    : "border-line text-ink hover:bg-canvas",
                  focusRing,
                )}
              >
                {number}
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="Next page"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
            className={cn(
              "flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40",
              focusRing,
            )}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function AmenitiesTab({
  offer,
  images,
  onOpenGallery,
}: {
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
            View all {images.length} photos
          </button>
        </div>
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
        <p className="mt-3 text-xs text-ink-muted">
          Showing {previews.length} photo previews. Open the gallery to browse
          all {images.length} photos.
        </p>
      </section>

      <section className={cardClasses}>
        <h2 className="text-lg font-bold text-ink">Amenities</h2>
        <h3 className="mt-3 text-sm font-bold text-ink">Included amenities</h3>
        {offer.amenities.length ? (
          <CheckChips items={offer.amenities} />
        ) : (
          <p className="mt-2 text-[13px] text-ink-muted">
            No amenities recorded.
          </p>
        )}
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

const activityPageSize = 10;

function ActivityTab({
  offer,
  onOpenActivity,
}: {
  offer: Offer;
  onOpenActivity: (activity: Activity) => void;
}) {
  const today = useToday();
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const from =
    today && range !== "all"
      ? shiftDay(today, -(Number(range) - 1))
      : undefined;
  const activity = useActivities(
    {
      relatedRecordType: "OFFER",
      relatedRecordId: offer.id,
      from,
      sort: "desc",
      page,
      pageSize: activityPageSize,
    },
    range === "all" || Boolean(today),
  );
  const items = activity.data?.items ?? [];
  const pages = activity.data?.pagination.totalPages ?? 1;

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
          className="w-full sm:w-[160px]"
        />
      </div>
      {activity.error ? (
        <LoadError
          error={activity.error}
          onRetry={() => activity.refetch()}
          retrying={activity.isFetching}
          className="py-10"
        />
      ) : !activity.data ? (
        <PageSpinner />
      ) : items.length ? (
        <>
          <ul className="mt-2 divide-y divide-line">
            {items.map((item) => (
              <ActivityRow
                key={item.id}
                activity={item}
                onOpen={() => onOpenActivity(item)}
              />
            ))}
          </ul>
          {pages > 1 ? (
            <div className="mt-3 flex items-center justify-end gap-1.5">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40",
                  focusRing,
                )}
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-2 text-xs text-ink-muted">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-canvas disabled:opacity-40",
                  focusRing,
                )}
              >
                <ChevronRight className="size-4" />
              </button>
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
              ? "Nothing has been recorded for this room type yet."
              : "No activity matches these filters."}
          </p>
        </div>
      )}
    </section>
  );
}
