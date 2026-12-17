"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  FileText,
  LogOut,
  MessageSquareText,
  Plus,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import {
  dayMonth,
  fullDay,
  naira,
  nightsOf,
  phoneLabel,
} from "@/lib/data/front-desk";
import {
  balanceOf,
  expectedLabel,
  guestsLabel,
  isOverdue,
  remainingRooms,
  roomCheckOut,
  shortStamp,
  shortTime,
  stampFull,
  totalOf,
  type Departure,
} from "@/lib/data/front-desk-departures";
import {
  acknowledgeProposal,
  checkExtensionStatus,
  checkRoomChangeStatus,
  findDeparture,
  useDepartureData,
} from "@/lib/front-desk/departures-store";
import { useToday } from "@/lib/rooms/registration-store";
import { cn } from "@/lib/utils/cn";
import {
  ChangeRoomFlow,
  startRoomChange,
  type ChangeRoomStep,
} from "./change-room";
import { CheckOutFlow } from "./check-out";
import {
  ArrowButton,
  ArrowLink,
  Breadcrumb,
  DeskPreviewBar,
  EmptyState,
  deskHrefs,
  primaryAction,
  secondaryAction,
  textLink,
} from "./front-desk-parts";
import {
  EditGuestDetailsModal,
  RecordRequestModal,
  RoomChangeHistoryModal,
} from "./stay-modals";
import {
  ExtendStayFlow,
  FollowUpModal,
  LateCheckOutFlow,
  ProposalAcceptedModal,
  ProposalModal,
  type ExtendStep,
} from "./stay-flows";
import { RequestPill, TinyPill } from "./stay-parts";

type Modal =
  | null
  | { kind: "checkout" }
  | { kind: "payment" }
  | { kind: "change"; initial: ChangeRoomStep }
  | { kind: "edit" }
  | { kind: "request" }
  | { kind: "history" }
  | { kind: "late" }
  | { kind: "extend"; initial: ExtendStep }
  | { kind: "follow-up" }
  | { kind: "proposal" };

function Banner({
  tone,
  icon: Icon,
  title,
  text,
  action,
}: {
  tone: "red" | "green" | "blue" | "amber";
  icon: LucideIcon;
  title: string;
  text: string;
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
        <p className={cn("text-xs", styles[1])}>{text}</p>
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

export function StayDetails({
  propertyId,
  reference,
  date: dateParam,
  from,
}: {
  propertyId: string;
  reference: string;
  date?: string;
  from?: string;
}) {
  const today = useToday();
  const date = dateParam ?? today;
  const data = useDepartureData(date, today);
  const router = useRouter();
  const hrefs = deskHrefs(propertyId);
  const [modal, setModal] = useState<Modal>(null);
  if (!today || !date || !data) return <PageSpinner />;

  const stay = findDeparture(data, reference);
  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: "Front Desk", href: hrefs.frontDesk },
        from === "departures"
          ? { label: "Departures", href: hrefs.departures }
          : { label: "In-house guests", href: hrefs.inHouse },
        { label: "Stay details" },
      ]}
    />
  );

  if (!stay) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
        {breadcrumb}
        <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
          Stay details
        </h1>
        <section className="mt-5 rounded-xl border border-line bg-surface">
          <EmptyState
            icon={BedDouble}
            title="Stay not found"
            description="This stay isn't available for the selected date."
            action={
              <Link href={hrefs.inHouse} className={secondaryAction}>
                Back to in-house guests
              </Link>
            }
          />
        </section>
      </div>
    );
  }

  const multi = stay.rooms.length > 1;
  const live = remainingRooms(stay);
  const done = stay.rooms.every((room) => room.checkedOut);
  const awaiting = stay.rooms.filter((room) => !room.checkedIn).length;
  const checkedOutCount = stay.rooms.filter((room) => room.checkedOut).length;
  const pending = stay.roomChange;
  const balance = balanceOf(stay);
  const dateQuery = dateParam;
  const initials = stay.stayingGuest
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
  const types = [...new Set(stay.rooms.map((room) => room.typeName))];
  const overdue = isOverdue(stay, today);
  const notice = stay.notice;
  const simple = from === "departures" && !multi;
  const pastDate = stay.checkOut < today;
  const toDepartures = () => router.push(hrefs.departures);
  const accepted =
    notice?.kind === "proposal" && notice.status === "accepted" && !notice.seen;

  const checkExtension = () => {
    if (notice?.kind !== "unconfirmed") return;
    const requested = notice.requested;
    const result = checkExtensionStatus(date, today, stay.reference);
    setModal({
      kind: "extend",
      initial:
        result === "not-completed"
          ? { kind: "not-completed", requested }
          : { kind: "still", requested },
    });
  };

  const openChange = (roomId?: string) =>
    setModal({ kind: "change", initial: startRoomChange(stay, roomId) });

  const checkStatus = () => {
    if (!pending) return;
    const { roomId, from, to } = pending;
    const result = checkRoomChangeStatus(date, today, stay.reference);
    setModal({
      kind: "change",
      initial:
        result === "not-completed"
          ? { kind: "not-completed", roomId, from, to }
          : { kind: "unconfirmed", from, to },
    });
  };

  const subtitle = multi
    ? `${stay.reference} · ${
        types.length === 1
          ? `${stay.rooms.length} ${types[0]} rooms`
          : `${stay.rooms.length} rooms · Mixed types`
      } · ${stay.source}`
    : `${stay.reference} · Room ${stay.rooms[0].number} · ${types[0]}`;

  const activity = stay.activity.slice(0, 3);
  const icon = "size-4 text-ink-muted";

  const item = (
    key: string,
    Icon: LucideIcon,
    label: string,
    onClick: () => void,
    close: () => void,
  ) => (
    <button
      key={key}
      type="button"
      role="menuitem"
      onClick={() => {
        close();
        onClick();
      }}
      className={cn(menuItemClasses, "text-[13px]")}
    >
      <Icon className={icon} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </button>
  );

  const moreMenu = (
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
      {(close) => (
        <>
          {overdue
            ? item(
                "follow-up",
                MessageSquareText,
                "Record departure follow-up",
                () => setModal({ kind: "follow-up" }),
                close,
              )
            : null}
          {simple
            ? null
            : item(
                "edit",
                UserRound,
                "Edit guest details",
                () => setModal({ kind: "edit" }),
                close,
              )}
          {pastDate ? (
            <div
              role="menuitem"
              aria-disabled="true"
              className={cn(
                menuItemClasses,
                "cursor-not-allowed items-start text-[13px] opacity-60 hover:bg-transparent",
              )}
            >
              <Clock
                className={cn(icon, "mt-0.5")}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                <span className="block">Late check-out</span>
                <span className="block text-[11px] text-ink-muted">
                  Scheduled departure date has passed
                </span>
              </span>
            </div>
          ) : (
            item(
              "late",
              Clock,
              "Late check-out",
              () => setModal({ kind: "late" }),
              close,
            )
          )}
          {item(
            "extend",
            CalendarDays,
            "Extend stay",
            () => setModal({ kind: "extend", initial: { kind: "form" } }),
            close,
          )}
          {simple
            ? null
            : item(
                "request",
                ClipboardList,
                "Record request",
                () => setModal({ kind: "request" }),
                close,
              )}
          <Link
            href={hrefs.reservation(stay.reference)}
            role="menuitem"
            onClick={close}
            className={cn(menuItemClasses, "text-[13px]")}
          >
            <FileText className={icon} strokeWidth={1.75} aria-hidden="true" />
            View reservation
          </Link>
        </>
      )}
    </Menu>
  );

  const paymentCard = (
    <Card title="Payment summary">
      <dl>
        <Row label="Total charges" value={naira(totalOf(stay))} />
        <Row label="Amount received" value={naira(stay.received)} />
        <Row
          label="Outstanding balance"
          value={
            <span className={balance > 0 ? "text-[#d27b14]" : undefined}>
              {naira(balance)}
            </span>
          }
        />
      </dl>
      <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <button
          type="button"
          disabled={balance === 0}
          onClick={() => setModal({ kind: "payment" })}
          className={cn(primaryAction, "w-full")}
        >
          Record payment
        </button>
        <Link
          href={hrefs.stayPayments(stay.reference, dateQuery)}
          className={cn(secondaryAction, "w-full")}
        >
          View payment history
        </Link>
      </div>
    </Card>
  );

  const activityCard = (
    <Card
      title="Recent stay activity"
      className="lg:col-span-2"
      action={
        <ArrowLink
          href={hrefs.stayActivity(stay.reference, dateQuery)}
          className="text-xs"
        >
          View activity
        </ArrowLink>
      }
    >
      {simple ? (
        <ul className="pb-4">
          {activity.map((entry) => (
            <li key={entry.id} className="py-1.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 font-semibold text-ink">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-brand-500"
                  />
                  {entry.text}
                </span>
                <span className="text-right text-ink-muted">
                  {stampFull(entry.at)} · {entry.by}
                </span>
              </div>
              {entry.note ? (
                <p className="mt-1 pl-[18px] text-ink-muted">{entry.note}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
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
                {shortStamp(entry.at)}
              </span>
              <span className="font-semibold text-ink">
                {entry.text}
                {entry.note ? (
                  <span className="block font-normal text-ink-muted">
                    {entry.note}
                  </span>
                ) : null}
              </span>
              <span className="text-ink-muted">{entry.by}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28 sm:px-6">
      {breadcrumb}
      <h1 className="mt-2 text-[28px] leading-tight font-bold text-ink">
        Stay details
      </h1>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[15px] font-bold text-brand-600">
            {initials}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[22px] leading-tight font-bold text-ink">
                {stay.stayingGuest}
              </p>
              {done ? (
                <TinyPill tone="gray">Checked out</TinyPill>
              ) : multi ? (
                <TinyPill tone="green">Active reservation</TinyPill>
              ) : (
                <TinyPill tone="green">Checked in</TinyPill>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {done ? (
            <Link
              href={hrefs.reservation(stay.reference)}
              className={secondaryAction}
            >
              View reservation
            </Link>
          ) : (
            <>
              <button
                type="button"
                disabled={Boolean(pending) || live.length === 0}
                onClick={() => setModal({ kind: "checkout" })}
                className={primaryAction}
              >
                <LogOut
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {multi ? "Check out rooms" : "Check out"}
              </button>
              <button
                type="button"
                disabled={Boolean(pending) || live.length === 0}
                onClick={() => openChange()}
                className={cn(
                  secondaryAction,
                  "disabled:border-transparent disabled:bg-[#e4e7ec] disabled:text-ink-subtle disabled:opacity-100",
                )}
              >
                Change room
              </button>
              {moreMenu}
            </>
          )}
        </div>
      </div>

      {overdue && !done ? (
        <Banner
          tone="red"
          icon={TriangleAlert}
          title="Departure overdue"
          text={`Expected check-out: ${expectedLabel(stay)}. Recorded occupancy: Occupied. Verify actual departure.`}
        />
      ) : null}
      {notice?.kind === "late" && !done ? (
        <Banner
          tone="blue"
          icon={Clock}
          title="Late check-out confirmed"
          text={`New expected check-out: ${expectedLabel(stay)}. No automatic check-out.`}
        />
      ) : null}
      {(notice?.kind === "extended" ||
        (notice?.kind === "proposal" && notice.status === "accepted")) &&
      !done ? (
        <Banner
          tone="green"
          icon={CircleCheck}
          title="Stay extended"
          text={`New expected check-out: ${fullDay(notice.checkOut)} · ${stay.time}. Existing room assignment retained.`}
        />
      ) : null}
      {notice?.kind === "proposal" && notice.status !== "accepted" ? (
        <Banner
          tone={notice.status === "declined" ? "amber" : "blue"}
          icon={notice.status === "declined" ? TriangleAlert : Clock}
          title={
            notice.status === "declined"
              ? "Extension proposal not accepted"
              : "Extension proposal awaiting guest"
          }
          text={`Requested departure: ${dayMonth(notice.checkOut)} · ${stay.time}. Original departure time and balance remain unchanged.`}
          action={
            <ArrowButton
              onClick={() => setModal({ kind: "proposal" })}
              className="text-xs"
            >
              View proposal
            </ArrowButton>
          }
        />
      ) : null}
      {notice?.kind === "unconfirmed" ? (
        <Banner
          tone="amber"
          icon={TriangleAlert}
          title="Stay update unconfirmed"
          text={`Requested departure: ${fullDay(notice.requested)} · ${stay.time}. Last confirmed departure: ${expectedLabel(stay)}.`}
          action={
            <ArrowButton onClick={checkExtension} className="text-xs">
              Check status
            </ArrowButton>
          }
        />
      ) : null}

      {pending ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-[#f6d2a5] bg-[#fef3e6] px-4 py-3">
          <TriangleAlert
            className="size-4 shrink-0 text-[#d27b14]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-[#b25e09]">
              Room change unconfirmed
            </p>
            <p className="text-xs text-[#b25e09]">
              Last confirmed room: {pending.from}. Requested room: {pending.to}.
              Check the operation status before another change.
            </p>
          </div>
          <ArrowButton onClick={checkStatus} className="text-xs">
            Check status
          </ArrowButton>
        </div>
      ) : null}

      {multi ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-[#eaf2fb] px-4 py-3">
          <BedDouble
            className="size-5 shrink-0 text-brand-500"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-brand-600">
              {awaiting > 0
                ? `${stay.rooms.length - awaiting} of ${stay.rooms.length} rooms checked in`
                : checkedOutCount > 0
                  ? `${live.length} of ${stay.rooms.length} rooms still in-house`
                  : `${stay.rooms.length} rooms checked in`}
            </p>
            <p className="text-xs text-brand-600">
              One reservation · Shared payment balance · Manage individual room
              stays
            </p>
          </div>
          {awaiting > 0 ? (
            <ArrowLink href={hrefs.arrivals} className="text-xs">
              Continue check-in
            </ArrowLink>
          ) : null}
        </div>
      ) : null}

      {multi ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card
            title="Room stays"
            className="lg:col-span-2"
            action={
              <span className="text-xs text-ink-muted">
                Departure shown per room stay
              </span>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#eef1f5] text-ink-muted">
                    {[
                      "Booked room stay",
                      "Physical room",
                      "Booked room type",
                      "Guests",
                      "Expected departure",
                      "Stay status",
                      "Actions",
                    ].map((label, index, list) => (
                      <th
                        key={label}
                        scope="col"
                        className={cn(
                          "px-3 py-2.5 font-medium",
                          index === 0 && "rounded-l-md",
                          index === list.length - 1 && "rounded-r-md",
                        )}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stay.rooms.map((room, index) => (
                    <tr key={room.id} className="border-b border-line">
                      <td className="px-3 py-3 font-semibold text-ink">
                        Room stay {index + 1}
                      </td>
                      <td className="px-3 py-3 text-ink">
                        {room.checkedIn ? `Room ${room.number}` : "—"}
                      </td>
                      <td className="px-3 py-3 text-ink">{room.typeName}</td>
                      <td className="px-3 py-3 text-ink">
                        {room.adults} adults
                      </td>
                      <td className="px-3 py-3 text-ink">
                        {dayMonth(roomCheckOut(stay, room))} ·{" "}
                        {shortTime(stay.time)}
                      </td>
                      <td className="px-3 py-3">
                        {!room.checkedIn ? (
                          <TinyPill tone="amber">Awaiting check-in</TinyPill>
                        ) : room.checkedOut ? (
                          <TinyPill tone="gray">Checked out</TinyPill>
                        ) : (
                          <TinyPill tone="green">Checked in</TinyPill>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {!room.checkedIn ? (
                          <ArrowLink href={hrefs.arrivals} className="text-xs">
                            Continue check-in
                          </ArrowLink>
                        ) : room.checkedOut ? (
                          <ArrowButton
                            onClick={() => setModal({ kind: "history" })}
                            className="text-xs"
                          >
                            View history
                          </ArrowButton>
                        ) : (
                          <ArrowButton
                            onClick={() => openChange(room.id)}
                            className="text-xs"
                          >
                            Change room
                          </ArrowButton>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">
              Only checked-in room stays can be changed or checked out.
            </p>
          </Card>
          <Card
            title="Booking contact"
            action={
              <ArrowButton
                onClick={() => setModal({ kind: "edit" })}
                className="text-xs"
              >
                Edit details
              </ArrowButton>
            }
          >
            <dl>
              <Row label="Lead guest / booking contact" value={stay.guest} />
              <Row label="Email" value={stay.email} />
              <Row label="Phone" value={phoneLabel(stay.phone)} />
            </dl>
          </Card>
          {paymentCard}
          {activityCard}
        </div>
      ) : simple ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="Guest & stay information">
            <dl>
              <Row label="Check-in" value={stampFull(stay.checkedInAt)} />
              <Row
                label="Expected check-out"
                value={
                  <span className={overdue ? "text-danger" : undefined}>
                    {expectedLabel(stay)}
                  </span>
                }
              />
              <Row label="Booking source" value={stay.source} />
              <Row
                label="Length of stay"
                value={`${nightsOf(stay)} night${nightsOf(stay) === 1 ? "" : "s"}`}
              />
              <Row label="Phone" value={phoneLabel(stay.phone)} />
              <Row label="Email" value={stay.email} />
            </dl>
          </Card>
          <Card title={done ? "Last assigned room" : "Current room"}>
            <dl>
              <Row label="Physical room" value={stay.rooms[0].number} />
              <Row label="Room type" value={stay.rooms[0].typeName} />
              <Row label="Occupancy" value={done ? "Vacant" : "Occupied"} />
              <Row
                label="Housekeeping"
                value={
                  done
                    ? "Dirty"
                    : stay.rooms[0].housekeeping === "ready"
                      ? "Ready"
                      : "Clean"
                }
              />
              <Row
                label="Maintenance blockers"
                value={
                  stay.rooms[0].blocked && !done
                    ? "Maintenance blocked"
                    : "None"
                }
              />
            </dl>
          </Card>
          {paymentCard}
          <Card title="Guest requests">
            <ul className="flex flex-col gap-2">
              {stay.requests
                .filter((request) => request.status !== "completed")
                .map((request) => (
                  <li
                    key={request.id}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-semibold text-ink">
                      {request.title}
                    </span>
                    <RequestPill status={request.status} />
                  </li>
                ))}
              {stay.requests.every(
                (request) => request.status === "completed",
              ) ? (
                <li className="text-xs text-ink-muted">No open requests</li>
              ) : null}
            </ul>
          </Card>
          {activityCard}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card
            title="Guest & stay information"
            action={
              done ? undefined : (
                <ArrowButton
                  onClick={() => setModal({ kind: "edit" })}
                  className="text-xs"
                >
                  Edit contact details
                </ArrowButton>
              )
            }
          >
            <dl>
              <Row label="Staying guest" value={stay.stayingGuest} />
              <Row label="Booking contact" value={stay.guest} />
              <Row label="Contact email" value={stay.email} />
              <Row label="Phone" value={phoneLabel(stay.phone)} />
              <Row label="Guests" value={guestsLabel(stay)} />
              <Row label="Booking source" value={stay.source} />
              <Row
                label="Actual check-in"
                value={stampFull(stay.checkedInAt)}
              />
              <Row label="Expected check-out" value={expectedLabel(stay)} />
            </dl>
          </Card>
          <CurrentRoomCard
            stay={stay}
            done={done}
            onHistory={() => setModal({ kind: "history" })}
          />
          {paymentCard}
          <Card title="Guest requests">
            <ul className="flex flex-col gap-1.5">
              {stay.requests.map((request) => (
                <li
                  key={request.id}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    {request.status === "completed" ||
                    request.status === "confirmed" ? (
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
                    {request.summary}
                  </span>
                  <RequestPill status={request.status} />
                </li>
              ))}
              {stay.requests.length === 0 ? (
                <li className="text-xs text-ink-muted">
                  No requests recorded for this stay.
                </li>
              ) : null}
            </ul>
            <div className="mt-auto flex items-center justify-between gap-3 pt-4">
              <ArrowLink
                href={hrefs.stayRequests(stay.reference, dateQuery)}
                className="text-xs"
              >
                View requests
              </ArrowLink>
              {done ? null : (
                <button
                  type="button"
                  onClick={() => setModal({ kind: "request" })}
                  className={cn(textLink, "text-xs")}
                >
                  Record request
                  <Plus className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </Card>
          {activityCard}
        </div>
      )}

      {modal?.kind === "checkout" ? (
        <CheckOutFlow
          date={date}
          today={today}
          data={data}
          reference={stay.reference}
          stayHref={hrefs.stay(stay.reference, dateQuery)}
          onClose={() => setModal(null)}
          onViewStay={() => setModal(null)}
          onBackToDepartures={() => router.push(hrefs.departures)}
        />
      ) : null}
      {modal?.kind === "payment" ? (
        <CheckOutFlow
          date={date}
          today={today}
          data={data}
          reference={stay.reference}
          mode="payment"
          standalone
          stayHref={hrefs.stay(stay.reference, dateQuery)}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "change" ? (
        <ChangeRoomFlow
          date={date}
          today={today}
          data={data}
          reference={stay.reference}
          initial={modal.initial}
          inHouseHref={hrefs.inHouse}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "edit" ? (
        <EditGuestDetailsModal
          date={date}
          today={today}
          stay={stay}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "request" ? (
        <RecordRequestModal
          date={date}
          today={today}
          stay={stay}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "follow-up" ? (
        <FollowUpModal
          date={date}
          today={today}
          stay={stay}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "late" ? (
        <LateCheckOutFlow
          date={date}
          today={today}
          stay={stay}
          onClose={() => setModal(null)}
          onBackToDepartures={toDepartures}
          onViewStay={() => setModal(null)}
        />
      ) : null}
      {modal?.kind === "extend" ? (
        <ExtendStayFlow
          date={date}
          today={today}
          data={data}
          stay={stay}
          initial={modal.initial}
          onClose={() => setModal(null)}
          onBackToDepartures={toDepartures}
          onViewStay={() => setModal(null)}
          onReviewRoomChange={(roomId, to) =>
            setModal({
              kind: "change",
              initial: { kind: "confirm", roomId, to },
            })
          }
        />
      ) : null}
      {modal?.kind === "proposal" ? (
        <ProposalModal stay={stay} onClose={() => setModal(null)} />
      ) : null}
      {accepted && !modal ? (
        <ProposalAcceptedModal
          stay={stay}
          onClose={() => acknowledgeProposal(date, today, stay.reference)}
          onBackToDepartures={() => {
            acknowledgeProposal(date, today, stay.reference);
            toDepartures();
          }}
        />
      ) : null}
      {modal?.kind === "history" ? (
        <RoomChangeHistoryModal stay={stay} onClose={() => setModal(null)} />
      ) : null}
      <DeskPreviewBar page="in-house" />
    </div>
  );
}

function CurrentRoomCard({
  stay,
  done,
  onHistory,
}: {
  stay: Departure;
  done: boolean;
  onHistory: () => void;
}) {
  const room = stay.rooms[0];
  return (
    <Card title={done ? "Last assigned room" : "Current room"}>
      <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex w-full shrink-0 flex-col items-center justify-center rounded-lg bg-[#eaf2fb] px-4 py-5 text-center sm:w-[150px]">
          <BedDouble
            className="size-7 text-brand-500"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="mt-2 text-lg font-bold text-ink">Room {room.number}</p>
          <p className="text-xs text-ink-muted">{room.typeName}</p>
        </div>
        <div className="min-w-0 flex-1">
          <dl className="flex flex-col gap-2">
            <Row
              label="Occupancy"
              value={
                done ? (
                  <TinyPill tone="gray">Vacant</TinyPill>
                ) : (
                  <TinyPill tone="blue">Occupied</TinyPill>
                )
              }
            />
            <Row
              label="Housekeeping"
              value={
                done ? (
                  <TinyPill tone="amber">Dirty</TinyPill>
                ) : (
                  <TinyPill tone="green">
                    {room.housekeeping === "ready" ? "Ready" : "Clean"}
                  </TinyPill>
                )
              }
            />
            <Row
              label="Active blockers"
              value={
                room.blocked && !done ? (
                  <TinyPill tone="red">Maintenance blocked</TinyPill>
                ) : (
                  <TinyPill tone="gray">None</TinyPill>
                )
              }
            />
          </dl>
          <button
            type="button"
            onClick={onHistory}
            className={cn(textLink, "mt-3 text-xs")}
          >
            Room change history
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Card>
  );
}
