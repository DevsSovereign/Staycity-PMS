"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  ClipboardList,
  Clock,
  ConciergeBell,
  FileText,
  Info,
  LogOut,
  Plus,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { isApiError } from "@/lib/api/errors";
import type { DeskStayRow, StayDetails as Stay } from "@/lib/api/front-desk";
import { humanize } from "@/lib/api/labels";
import {
  departureLabel,
  initials,
  money,
  nightsText,
  record,
  stamp,
  stampFull,
  stayStatusLabel,
  stayTone,
  text,
  sourceLabel,
} from "@/lib/front-desk/format";
import { useDeskOverview, useStay } from "@/lib/front-desk/queries";
import { cn } from "@/lib/utils/cn";
import { ChangeRoomFlow } from "./change-room";
import { CheckInFlow } from "./check-in";
import { CheckOutFlow } from "./check-out";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  EmptyState,
  deskHrefs,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";
import {
  EditGuestDetailsModal,
  RecordRequestModal,
  requestRow,
} from "./stay-modals";
import { ExtendStayFlow, LateCheckOutFlow, ProposalModal } from "./stay-flows";
import { RequestPill, TinyPill } from "./stay-parts";

type Modal =
  | null
  | { kind: "check-in" }
  | { kind: "checkout" }
  | { kind: "payment" }
  | { kind: "change"; preselect?: { spaceId: string; identifier: string } }
  | { kind: "edit" }
  | { kind: "request" }
  | { kind: "late" }
  | { kind: "extend" }
  | { kind: "proposal"; proposal: Record<string, unknown> };

function Banner({
  tone,
  icon: Icon,
  title,
  text: body,
  action,
}: {
  tone: "red" | "green" | "blue" | "amber";
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  const styles = {
    red: ["border-[#f7c9c9] bg-[#fdecec]", "text-danger", "text-danger"],
    green: [
      "border-success/20 bg-success-50",
      "text-[#167a3e]",
      "text-success",
    ],
    blue: [
      "border-brand-500/15 bg-[#eaf2fb]",
      "text-brand-600",
      "text-brand-500",
    ],
    amber: [
      "border-[#f6d2a5] bg-[#fef3e6]",
      "text-[#b25e09]",
      "text-[#d27b14]",
    ],
  }[tone];
  return (
    <div
      className={cn(
        "mt-4 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3",
        styles[0],
      )}
    >
      <Icon
        className={cn("size-5 shrink-0", styles[2])}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className={cn("text-[13px] font-semibold", styles[1])}>{title}</p>
        {body ? <p className={cn("text-xs", styles[1])}>{body}</p> : null}
      </div>
      {action}
    </div>
  );
}

function Card({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 py-3.5 sm:px-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
        <h2 className="text-[17px] font-bold text-ink">{title}</h2>
        {action}
      </div>
      <div className="flex flex-1 flex-col pt-2">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-xs">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right font-semibold text-ink">{value}</dd>
    </div>
  );
}

export function rowOf(stay: Stay): DeskStayRow {
  return {
    stayId: stay.stayId,
    reservationId: stay.reservation.id,
    reservationReference: stay.reservation.reference,
    guestName: stay.reservation.leadGuestName,
    offerName: stay.offer.name,
    checkInDate: stay.dates.checkInDate,
    checkOutDate: stay.dates.checkOutDate,
    status: stay.status,
    assignedRoom: stay.room
      ? { id: stay.room.id, identifier: stay.room.identifier }
      : null,
    expectedCheckOutTime: stay.dates.expectedCheckOutTime,
    actualCheckInAt: stay.dates.actualCheckInAt,
    actualCheckOutAt: stay.dates.actualCheckOutAt,
  };
}

export function StayDetails({
  stayId,
  from,
}: {
  stayId: string;
  from?: string;
}) {
  const { routeKey } = useWorkspace();
  const hrefs = deskHrefs(routeKey);
  const query = useStay(stayId);
  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: "Front Desk", href: hrefs.frontDesk },
        from === "departures"
          ? { label: "Departures", href: hrefs.departures }
          : from === "arrivals"
            ? { label: "Arrivals", href: hrefs.arrivals }
            : { label: "In-house guests", href: hrefs.inHouse },
        { label: "Stay details" },
      ]}
    />
  );

  if (query.error && !query.data) {
    const missing = isApiError(query.error) && query.error.status === 404;
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
        {breadcrumb}
        <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
          Stay details
        </h1>
        <section className="mt-5 rounded-xl border border-line bg-surface">
          {missing ? (
            <EmptyState
              icon={BedDouble}
              title="Stay not found"
              description={query.error.message}
              action={
                <Link href={hrefs.inHouse} className={secondaryAction}>
                  Back to in-house guests
                </Link>
              }
            />
          ) : (
            <LoadError
              error={query.error}
              onRetry={() => query.refetch()}
              retrying={query.isFetching}
            />
          )}
        </section>
      </div>
    );
  }
  if (!query.data) return <PageSpinner />;
  return <StayView stay={query.data} breadcrumb={breadcrumb} />;
}

function StayView({ stay, breadcrumb }: { stay: Stay; breadcrumb: ReactNode }) {
  const router = useRouter();
  const { routeKey, property, can } = useWorkspace();
  const overview = useDeskOverview();
  const hrefs = deskHrefs(routeKey);
  const [modal, setModal] = useState<Modal>(null);
  const shortlet = property.propertyKind === "SHORTLET";
  const Word = shortlet ? "Unit" : "Room";
  const today = overview.data?.date;
  const desk = can("frontdesk.write");
  const done = stay.status === "CHECKED_OUT";
  const guest = stay.reservation.leadGuestName;
  const reference = stay.reservation.reference;
  const currency = stay.money.currency;
  const balance = Number(stay.money.balance) || 0;
  const overdue = Boolean(
    today && stay.status === "CHECKED_IN" && stay.dates.checkOutDate < today,
  );
  const expected = departureLabel(
    stay.dates.checkOutDate,
    stay.dates.expectedCheckOutTime ?? property.checkOutTime,
  );
  const row = rowOf(stay);
  const toDepartures = () => router.push(hrefs.departures);
  const close = () => setModal(null);
  const subtitle = `${reference}${stay.room ? ` · ${Word} ${stay.room.identifier}` : ""} · ${stay.offer.name}`;
  const icon = "size-4 text-ink-muted";

  const item = (
    key: string,
    Icon: LucideIcon,
    label: string,
    onClick: () => void,
    closeMenu: () => void,
  ) => (
    <button
      key={key}
      type="button"
      role="menuitem"
      onClick={() => {
        closeMenu();
        onClick();
      }}
      className={cn(menuItemClasses, "text-[13px]")}
    >
      <Icon className={icon} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </button>
  );

  const editable =
    stay.reservation.contactEditable && can("reservations.write");
  const recordable = can("guestservice.write") && !done;
  const viewable = can("reservations.read");
  const menuable =
    editable ||
    (desk && (stay.can.lateCheckOut || stay.can.extend)) ||
    recordable ||
    viewable;

  const moreMenu = menuable ? (
    <Menu
      align="end"
      triggerLabel="More"
      triggerClassName={cn(secondaryAction, "px-3")}
      trigger={
        <>
          <ChevronDown className="size-4" aria-hidden="true" />
          More
        </>
      }
      panelClassName="mt-1 w-56"
    >
      {(closeMenu) => (
        <>
          {editable
            ? item(
                "edit",
                UserRound,
                "Edit guest details",
                () => setModal({ kind: "edit" }),
                closeMenu,
              )
            : null}
          {desk && stay.can.lateCheckOut
            ? item(
                "late",
                Clock,
                "Late check-out",
                () => setModal({ kind: "late" }),
                closeMenu,
              )
            : null}
          {desk && stay.can.extend
            ? item(
                "extend",
                CalendarDays,
                "Extend stay",
                () => setModal({ kind: "extend" }),
                closeMenu,
              )
            : null}
          {recordable
            ? item(
                "request",
                ClipboardList,
                "Record request",
                () => setModal({ kind: "request" }),
                closeMenu,
              )
            : null}
          {viewable ? (
            <Link
              href={hrefs.reservation(stay.reservation.id)}
              role="menuitem"
              onClick={closeMenu}
              className={cn(menuItemClasses, "text-[13px]")}
            >
              <FileText
                className={icon}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              View reservation
            </Link>
          ) : null}
        </>
      )}
    </Menu>
  ) : null;

  const activity = stay.activity.slice(0, 5);
  const requests = stay.requests.map(requestRow);

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {breadcrumb}
      <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
        Stay details
      </h1>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[15px] font-bold text-brand-600">
            {initials(guest)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[22px] leading-tight font-bold text-ink">
                {guest}
              </p>
              <TinyPill tone={stayTone(stay.status)}>
                {stayStatusLabel(stay.status, stay.statusLabel)}
              </TinyPill>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {desk && stay.can.checkIn ? (
            <button
              type="button"
              onClick={() => setModal({ kind: "check-in" })}
              className={primaryAction}
            >
              <ConciergeBell
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Check in
            </button>
          ) : null}
          {desk && stay.can.checkOut ? (
            <button
              type="button"
              onClick={() => setModal({ kind: "checkout" })}
              className={primaryAction}
            >
              <LogOut
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Check out
            </button>
          ) : null}
          {desk && !done ? (
            <button
              type="button"
              disabled={!stay.can.changeRoom}
              onClick={() => setModal({ kind: "change" })}
              className={cn(
                secondaryAction,
                "disabled:border-transparent disabled:bg-[#e4e7ec] disabled:text-ink-subtle disabled:opacity-100",
              )}
            >
              Change room
            </button>
          ) : null}
          {moreMenu}
        </div>
      </div>

      {stay.notice ? (
        <Banner tone="amber" icon={Info} title={stay.notice} />
      ) : null}
      {overdue ? (
        <Banner
          tone="red"
          icon={TriangleAlert}
          title="Departure overdue"
          text={`Expected check-out: ${expected}. Verify actual departure.`}
        />
      ) : null}
      {stay.openProposals.map((value, index) => {
        const proposal = record(value);
        return (
          <Banner
            key={text(proposal.id) || index}
            tone="blue"
            icon={Clock}
            title="Extension proposal awaiting guest"
            text={`${humanize(text(proposal.status)) || "Open"}${
              proposal.expiresAt
                ? ` · Expires ${stampFull(text(proposal.expiresAt))}`
                : ""
            }. Original departure and balance remain unchanged.`}
            action={
              <ArrowButton
                onClick={() => setModal({ kind: "proposal", proposal })}
                className="text-xs"
              >
                View proposal
              </ArrowButton>
            }
          />
        );
      })}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card
          title="Guest & stay information"
          action={
            editable && !done ? (
              <ArrowButton
                onClick={() => setModal({ kind: "edit" })}
                className="text-xs"
              >
                Edit contact details
              </ArrowButton>
            ) : undefined
          }
        >
          <dl>
            <Row label="Booking contact" value={guest} />
            <Row
              label="Contact email"
              value={stay.reservation.leadGuestEmail || "—"}
            />
            <Row label="Phone" value={stay.reservation.leadGuestPhone || "—"} />
            <Row
              label="Guests"
              value={`${stay.guests.adults} adult${stay.guests.adults === 1 ? "" : "s"}${
                stay.guests.children > 0
                  ? ` · ${stay.guests.children} child${stay.guests.children === 1 ? "" : "ren"}`
                  : ""
              }`}
            />
            <Row
              label="Booking source"
              value={sourceLabel(
                stay.reservation.source,
                stay.reservation.sourceLabel,
              )}
            />
            <Row label="Length of stay" value={nightsText(stay.dates.nights)} />
            <Row
              label="Actual check-in"
              value={stampFull(stay.dates.actualCheckInAt)}
            />
            <Row
              label={done ? "Actual check-out" : "Expected check-out"}
              value={
                done ? (
                  stampFull(stay.dates.actualCheckOutAt)
                ) : (
                  <span className={overdue ? "text-danger" : undefined}>
                    {expected}
                  </span>
                )
              }
            />
          </dl>
        </Card>

        <Card
          title={
            done
              ? `Last assigned ${Word.toLowerCase()}`
              : `Current ${Word.toLowerCase()}`
          }
        >
          <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex w-full shrink-0 flex-col items-center justify-center rounded-lg bg-[#eaf2fb] px-4 py-5 text-center sm:w-[150px]">
              <BedDouble
                className="size-7 text-brand-500"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className="mt-2 text-lg font-bold text-ink">
                {stay.room ? `${Word} ${stay.room.identifier}` : "Not assigned"}
              </p>
              <p className="text-xs text-ink-muted">{stay.offer.name}</p>
            </div>
            <div className="min-w-0 flex-1">
              <dl className="flex flex-col gap-2">
                <Row
                  label="Occupancy"
                  value={
                    stay.room ? (
                      <TinyPill
                        tone={
                          stay.room.occupancy === "OCCUPIED" ? "blue" : "gray"
                        }
                      >
                        {stay.room.occupancyLabel ||
                          humanize(stay.room.occupancy)}
                      </TinyPill>
                    ) : (
                      "—"
                    )
                  }
                />
                <Row
                  label="Housekeeping"
                  value={
                    stay.room ? (
                      <TinyPill
                        tone={
                          stay.room.condition === "READY" ? "green" : "amber"
                        }
                      >
                        {stay.room.conditionLabel ||
                          humanize(stay.room.condition)}
                      </TinyPill>
                    ) : (
                      "—"
                    )
                  }
                />
                <Row label="Floor" value={stay.room?.floor ?? "—"} />
              </dl>
              <Link
                href={hrefs.stayActivity(stay.stayId)}
                className={cn(textLink, "mt-3 text-xs")}
              >
                Stay activity
              </Link>
            </div>
          </div>
        </Card>

        <Card title="Payment summary">
          <dl>
            <Row
              label="Total charges"
              value={money(stay.money.total, currency)}
            />
            <Row
              label="Amount received"
              value={money(stay.money.paid, currency)}
            />
            <Row
              label="Outstanding balance"
              value={
                <span className={balance > 0 ? "text-[#d27b14]" : undefined}>
                  {money(balance, currency)}
                </span>
              }
            />
            {stay.money.paymentDueDate ? (
              <Row label="Payment due" value={stay.money.paymentDueDate} />
            ) : null}
          </dl>
          <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
            {can("payments.record") ? (
              <button
                type="button"
                disabled={balance <= 0}
                onClick={() => setModal({ kind: "payment" })}
                className={cn(primaryAction, "w-full")}
              >
                Record payment
              </button>
            ) : null}
            <Link
              href={hrefs.stayPayments(stay.stayId)}
              className={cn(
                secondaryAction,
                "w-full",
                !can("payments.record") && "col-span-2",
              )}
            >
              View payment history
            </Link>
          </div>
        </Card>

        <Card title="Guest requests">
          <ul className="flex flex-col gap-1.5">
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <span className="flex items-center gap-2 font-semibold text-ink">
                  {request.status === "RESOLVED" ||
                  request.status === "CLOSED" ? (
                    <CircleCheck
                      className="size-4 text-success"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="size-4 text-brand-500"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  {request.subject}
                </span>
                <RequestPill status={request.status} />
              </li>
            ))}
            {requests.length === 0 ? (
              <li className="text-xs text-ink-muted">
                No requests recorded for this stay.
              </li>
            ) : null}
          </ul>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            <ArrowLink
              href={hrefs.stayRequests(stay.stayId)}
              className="text-xs"
            >
              View requests
            </ArrowLink>
            {recordable ? (
              <button
                type="button"
                onClick={() => setModal({ kind: "request" })}
                className={cn(textLink, "text-xs")}
              >
                Record request
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </Card>

        <Card
          title="Recent stay activity"
          className="lg:col-span-2"
          action={
            <ArrowLink
              href={hrefs.stayActivity(stay.stayId)}
              className="text-xs"
            >
              View activity
            </ArrowLink>
          }
        >
          <ul className="pb-4">
            {activity.map((entry) => (
              <li
                key={entry.id}
                className="grid grid-cols-[120px_minmax(0,1fr)_auto] items-center gap-3 py-1.5 text-xs sm:grid-cols-[180px_minmax(0,1fr)_auto]"
              >
                <span className="flex items-center gap-2.5 text-ink-muted">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-brand-500"
                  />
                  {stamp(entry.occurredAt)}
                </span>
                <span className="font-semibold text-ink">
                  {entry.title}
                  {entry.description ? (
                    <span className="block font-normal text-ink-muted">
                      {entry.description}
                    </span>
                  ) : null}
                </span>
                <span className="text-ink-muted">{entry.actorName ?? ""}</span>
              </li>
            ))}
            {activity.length === 0 ? (
              <li className="py-1.5 text-xs text-ink-muted">
                No activity recorded for this stay yet.
              </li>
            ) : null}
          </ul>
        </Card>
      </div>

      {modal?.kind === "check-in" ? (
        <CheckInFlow rows={[row]} onClose={close} />
      ) : null}
      {modal?.kind === "checkout" ? (
        <CheckOutFlow
          rows={[row]}
          onClose={close}
          onViewStay={close}
          onBackToDepartures={toDepartures}
        />
      ) : null}
      {modal?.kind === "payment" ? (
        <CheckOutFlow rows={[row]} mode="payment" standalone onClose={close} />
      ) : null}
      {modal?.kind === "change" ? (
        <ChangeRoomFlow
          stayId={stay.stayId}
          preselect={modal.preselect}
          onClose={close}
        />
      ) : null}
      {modal?.kind === "edit" ? (
        <EditGuestDetailsModal stay={stay} onClose={close} />
      ) : null}
      {modal?.kind === "request" ? (
        <RecordRequestModal stay={stay} onClose={close} />
      ) : null}
      {modal?.kind === "late" ? (
        <LateCheckOutFlow
          stayId={stay.stayId}
          onClose={close}
          onBackToDepartures={toDepartures}
          onViewStay={close}
        />
      ) : null}
      {modal?.kind === "extend" ? (
        <ExtendStayFlow
          stayId={stay.stayId}
          onClose={close}
          onBackToDepartures={toDepartures}
          onViewStay={close}
          onReviewRoomChange={(preselect) =>
            setModal({ kind: "change", preselect })
          }
        />
      ) : null}
      {modal?.kind === "proposal" ? (
        <ProposalModal stay={stay} proposal={modal.proposal} onClose={close} />
      ) : null}
    </div>
  );
}
