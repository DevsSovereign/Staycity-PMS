"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  Headset,
  Info,
  Landmark,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { rateStatus } from "@/components/rooms/rates-restrictions";
import { useStaff } from "@/components/staff/use-staff";
import { currentUser } from "@/lib/data/current-user";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  advancePublication,
  usePublication,
  type FinalChecksStatus,
} from "@/lib/dashboard/publication-store";
import {
  useCalendarConfirmation,
  useRegisteredRooms,
} from "@/lib/rooms/registration-store";
import { useRoomTypeRates } from "@/lib/rooms/rates-store";
import { useChargesConfirmation } from "@/lib/rooms/setup-store";
import { emptyRate } from "@/lib/data/room-rates";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import { PayoutModal, PublicationModal } from "./dashboard-modals";

type SetupDashboardProps = {
  propertyId: string;
  propertyName: string;
  roomTypes: ApprovedRoomType[];
};

type StepStatus =
  "not-started" | "in-progress" | "incomplete" | "under-review" | "complete";

type StepId = "rooms" | "calendar" | "rates" | "coverage";

type Step = {
  id: StepId;
  icon: LucideIcon;
  title: string;
  status: StepStatus;
  description: string;
  note: string;
  action: string;
  href: string;
};

type Phase = "welcome" | "back" | "almost" | "checking" | "ready" | "delayed";

const statusLabels: Record<StepStatus, string> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  incomplete: "Incomplete",
  "under-review": "Under review",
  complete: "Complete",
};

const amber = "bg-[#fef3e6] text-[#b25e09]";

const statusTones: Record<StepStatus, string> = {
  "not-started": "bg-line/70 text-ink-muted",
  "in-progress": amber,
  incomplete: amber,
  "under-review": amber,
  complete: "bg-success-50 text-success",
};

const coverageRoles = [
  { id: "front-desk", label: "Front Desk" },
  { id: "housekeeping", label: "Housekeeping" },
  { id: "maintenance", label: "Maintenance" },
] as const;

function Pill({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

function StatusPill({ status }: { status: StepStatus }) {
  return (
    <Pill className={statusTones[status]}>
      {status === "complete" ? (
        <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
      ) : null}
      {statusLabels[status]}
    </Pill>
  );
}

function IconCircle({ icon: Icon, done }: { icon: LucideIcon; done: boolean }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        done ? "bg-success-50 text-success" : "bg-brand-50 text-brand-500",
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

const textLink = cn(
  "inline-flex items-center gap-1.5 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700 hover:underline",
  focusRing,
);

function StepRow({ step, recommended }: { step: Step; recommended: boolean }) {
  return (
    <li
      className={cn(
        "flex items-start gap-4 rounded-lg border px-3.5 py-3.5",
        recommended
          ? "border-brand-500/25 bg-brand-50"
          : "border-transparent border-b-line last:border-b-transparent",
      )}
    >
      <IconCircle icon={step.icon} done={step.status === "complete"} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-stretch sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h4 className="text-[15px] font-bold text-ink">{step.title}</h4>
          <p className="mt-1 text-[13px] text-ink">{step.description}</p>
          <p className="mt-2 text-xs text-ink-subtle">{step.note}</p>
        </div>
        <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-between">
          <StatusPill status={step.status} />
          <Link href={step.href} className={textLink}>
            {step.action}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </li>
  );
}

function CheckRow({
  icon,
  title,
  done,
  pill,
  description,
  note,
  owner,
  onView,
}: {
  icon: LucideIcon;
  title: string;
  done: boolean;
  pill: ReactNode;
  description: string;
  note?: string;
  owner: string;
  onView: () => void;
}) {
  return (
    <li className="border-t border-line py-3.5 first:border-t-0 first:pt-2">
      <div className="flex items-start gap-3.5">
        <IconCircle icon={icon} done={done} />
        <div className="min-w-0">
          <h4 className="text-[15px] font-bold text-ink">{title}</h4>
          <div className="mt-1.5">{pill}</div>
        </div>
      </div>
      <p className="mt-3 text-[13px] text-ink">{description}</p>
      {note ? <p className="mt-1 text-xs text-ink-subtle">{note}</p> : null}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-ink-subtle">{owner}</span>
        <button type="button" onClick={onView} className={textLink}>
          View status
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

function Card({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-line bg-surface px-4 pt-4 pb-3 sm:px-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h3 className="text-[17px] font-bold text-ink">{title}</h3>
        {aside ? (
          <span className="text-xs font-medium text-ink-muted">{aside}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function NoteLine({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 text-[13px] text-ink-muted",
        className,
      )}
    >
      <Info
        className="mt-0.5 size-4 shrink-0 text-ink-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {children}
    </p>
  );
}

type NextStep = {
  kind: "recommended" | "waiting" | "automatic" | "staycity";
  title: string;
  description: string;
  action: string;
  href?: string;
  onClick?: () => void;
};

const nextKinds: Record<
  NextStep["kind"],
  { label: string; icon?: LucideIcon; box: string; labelTone: string }
> = {
  recommended: {
    label: "Recommended next step",
    box: "border-brand-500/20 bg-brand-50",
    labelTone: "text-brand-600",
  },
  waiting: {
    label: "Waiting for an external action",
    icon: Clock,
    box: "border-[#f7d9b5] bg-[#fef3e6]",
    labelTone: "text-[#b25e09]",
  },
  automatic: {
    label: "Automatic publication",
    icon: RefreshCw,
    box: "border-brand-500/20 bg-brand-50",
    labelTone: "text-brand-600",
  },
  staycity: {
    label: "StayCity action required",
    icon: CircleAlert,
    box: "border-danger/20 bg-[#fdecec]",
    labelTone: "text-danger",
  },
};

function NextStepBox({ next }: { next: NextStep }) {
  const kind = nextKinds[next.kind];
  const Icon = kind.icon;
  const content = (
    <>
      {next.action}
      <ArrowRight className="size-4" aria-hidden="true" />
    </>
  );
  const buttonClasses =
    next.kind === "recommended"
      ? cn(primaryButton, "h-10 gap-3 px-4 text-[13px]")
      : cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
          focusRing,
        );
  return (
    <div
      className={cn(
        "flex w-full flex-col rounded-xl border p-4 lg:w-[38%] lg:shrink-0",
        kind.box,
      )}
    >
      <p
        className={cn(
          "flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase",
          kind.labelTone,
        )}
      >
        {Icon ? (
          <Icon
            className={cn(
              "size-3.5",
              next.kind === "automatic" &&
                "animate-spin [animation-duration:2.5s]",
            )}
            strokeWidth={2.25}
            aria-hidden="true"
          />
        ) : null}
        {kind.label}
      </p>
      <p className="mt-2 text-lg font-bold text-ink">{next.title}</p>
      <p className="mt-1 text-[13px] text-ink-muted">{next.description}</p>
      <div className="mt-4">
        {next.href ? (
          <Link href={next.href} className={buttonClasses}>
            {content}
          </Link>
        ) : (
          <button
            type="button"
            onClick={next.onClick}
            className={buttonClasses}
          >
            {content}
          </button>
        )}
      </div>
    </div>
  );
}

const finalPills: Record<FinalChecksStatus, { label: string; tone: string }> = {
  waiting: { label: "Waiting", tone: "bg-[#f2f4f7] text-ink-muted" },
  checking: { label: "Checking", tone: "bg-brand-50 text-brand-600" },
  passed: { label: "Complete", tone: "bg-success-50 text-success" },
  failed: { label: "Check failed", tone: "bg-[#fdecec] text-danger" },
};

export function SetupDashboard({
  propertyId,
  propertyName,
  roomTypes,
}: SetupDashboardProps) {
  const [modal, setModal] = useState<"payout" | "publication" | null>(null);
  const rooms = useRegisteredRooms(propertyId);
  const calendar = useCalendarConfirmation(propertyId);
  const rates = useRoomTypeRates(propertyId);
  const charges = useChargesConfirmation(propertyId);
  const staff = useStaff(propertyId);
  const publication = usePublication(propertyId);
  const firstName = currentUser.name.split(" ")[0];
  const base = `/properties/${propertyId}`;

  const approved = roomTypes.reduce((sum, type) => sum + type.approved, 0);
  const counts = roomTypes.map((type) => ({
    type,
    registered: Math.min(
      rooms.filter((room) => room.roomTypeId === type.id).length,
      type.approved,
    ),
  }));
  const registered = counts.reduce((sum, item) => sum + item.registered, 0);
  const remaining = approved - registered;
  const nextType = counts.find((item) => item.registered < item.type.approved);
  const typeCount = `${roomTypes.length} room ${roomTypes.length === 1 ? "type" : "types"}`;

  const roomsStep: Step = {
    id: "rooms",
    icon: BedDouble,
    title: "Rooms & Inventory",
    ...(remaining === 0
      ? {
          status: "complete",
          description: `All ${approved} approved rooms registered and assessed.`,
          note: "Required inventory checks passed.",
          action: "View rooms",
          href: `${base}/rooms/physical`,
        }
      : registered > 0
        ? {
            status: "in-progress",
            description: `${registered} of ${approved} approved rooms registered.`,
            note: `${remaining} rooms remaining · Room assessment to follow`,
            action: "Continue registration",
            href: `${base}/rooms/register/${nextType?.type.id}`,
          }
        : {
            status: "not-started",
            description: "Register physical rooms in the approved inventory.",
            note: `${approved} approved rooms · ${typeCount}`,
            action: "Register rooms",
            href: `${base}/rooms/register/${nextType?.type.id}`,
          }),
  };

  const calendarStep: Step = {
    id: "calendar",
    icon: CalendarDays,
    title: "Opening calendar",
    ...(calendar
      ? {
          status: "complete",
          description: "Existing bookings and blocked dates confirmed.",
          note: "Opening availability has been confirmed.",
          action: "View calendar",
        }
      : {
          status: remaining === 0 ? "incomplete" : "not-started",
          description:
            remaining === 0
              ? "Existing bookings and opening availability not confirmed."
              : "Add existing bookings and block unavailable dates.",
          note: "Confirm even if there are no existing bookings.",
          action: "Review calendar",
        }),
    href: `${base}/rooms/calendar`,
  };

  const rateRows = roomTypes.map((type) => ({
    type,
    status: rateStatus(rates[type.id] ?? emptyRate),
  }));
  const confirmedRates = rateRows.filter(
    (row) => row.status === "confirmed" || row.status === "approved",
  );
  const pendingRates = rateRows.filter((row) => row.status === "pending");
  const ratesStarted =
    Boolean(charges) || rateRows.some((row) => row.status !== "needs");

  const ratesStep: Step = {
    id: "rates",
    icon: Tag,
    title: "Rates & guest terms",
    ...(pendingRates.length > 0
      ? {
          status: "under-review",
          description: `${pendingRates.length} room ${pendingRates.length === 1 ? "type is" : "types are"} awaiting rate approval.`,
          note: `No confirmed effective rate for ${pendingRates.map((row) => row.type.name).join(", ")}.`,
          action: "View rate proposal",
          href: `${base}/rooms/rates/${pendingRates[0].type.id}`,
        }
      : confirmedRates.length === roomTypes.length && charges
        ? {
            status: "complete",
            description:
              "Effective rates, charges and guest policies confirmed.",
            note: "All commercial readiness checks passed.",
            action: "View rates & terms",
            href: `${base}/rooms/rates`,
          }
        : {
            status: ratesStarted ? "in-progress" : "not-started",
            description:
              "Confirm approved rates, charges and booking policies.",
            note: "Includes applicable fees and cancellation terms.",
            action: "Review rates & terms",
            href: `${base}/rooms/rates`,
          }),
  };

  const activeStaff = staff.filter(
    (member) => member.status === "Active" || member.status === "Pending",
  );
  const covered = coverageRoles.filter((role) =>
    activeStaff.some((member) => member.roles.includes(role.id)),
  ).length;

  const coverageStep: Step = {
    id: "coverage",
    icon: Users,
    title: "Operational coverage",
    ...(covered === coverageRoles.length
      ? {
          status: "complete",
          description: "Front Desk, Housekeeping and Maintenance covered.",
          note: "3 of 3 functions covered",
          action: "View coverage",
        }
      : {
          status: covered > 0 ? "in-progress" : "not-started",
          description:
            "Assign accountable staff for three operational functions.",
          note: `Front Desk, Housekeeping and Maintenance · ${covered} of 3`,
          action: "Set up coverage",
        }),
    href: `${base}/staff`,
  };

  const steps = [roomsStep, calendarStep, ratesStep, coverageStep];
  const completeSteps = steps.filter(
    (step) => step.status === "complete",
  ).length;
  const setupComplete = completeSteps === steps.length;
  const actionsSubmitted = steps.every(
    (step) => step.status === "complete" || step.status === "under-review",
  );
  const underReview = pendingRates.length > 0;
  const payoutVerified = publication.payout === "verified";
  const finalChecks = publication.finalChecks;
  const readiness =
    completeSteps +
    (payoutVerified ? 1 : 0) +
    (finalChecks === "passed" ? 1 : 0);
  const percent = Math.round((readiness / 6) * 100);

  useEffect(() => {
    if (actionsSubmitted) advancePublication(propertyId, setupComplete);
  }, [actionsSubmitted, setupComplete, publication.payout, propertyId]);

  const started =
    registered > 0 || Boolean(calendar) || ratesStarted || covered > 0;

  const phase: Phase =
    finalChecks === "failed"
      ? "delayed"
      : finalChecks === "passed"
        ? "ready"
        : finalChecks === "checking" || (setupComplete && payoutVerified)
          ? "checking"
          : actionsSubmitted
            ? "almost"
            : started
              ? "back"
              : "welcome";

  const headings: Record<Phase, [string, string]> = {
    welcome: [
      `Welcome to StayCity, ${firstName}`,
      "Your property has been approved. Complete setup to start receiving Marketplace bookings.",
    ],
    back: [
      `Welcome back, ${firstName}`,
      "Continue setting up your property to start receiving Marketplace bookings.",
    ],
    almost: [
      `Almost there, ${firstName}`,
      underReview
        ? "Your setup actions are submitted. One commercial requirement is awaiting review."
        : "Your setup actions are complete. We're waiting for the remaining checks.",
    ],
    checking: [
      `Final checks are underway, ${firstName}`,
      "Your PMS setup and payout verification are complete. StayCity is checking publication readiness.",
    ],
    ready: [
      `Your property is ready, ${firstName}`,
      "All readiness checks have passed. StayCity is making your listing available on the Marketplace.",
    ],
    delayed: [
      `Publication is delayed, ${firstName}`,
      "Your setup is saved, but StayCity could not complete a required Marketplace connection check.",
    ],
  };

  const openPublication = () => setModal("publication");
  const openPayout = () => setModal("payout");

  const recommendedStep = steps.find(
    (step) => step.status !== "complete" && step.status !== "under-review",
  );

  const recommendations: Record<StepId, Omit<NextStep, "kind" | "href">> = {
    rooms:
      registered > 0
        ? {
            title: "Finish room registration",
            description: `${remaining} of ${approved} approved rooms still need to be registered.`,
            action: "Continue registration",
          }
        : {
            title: "Register your rooms",
            description: `${approved} approved rooms across ${typeCount}.`,
            action: "Register rooms",
          },
    calendar: {
      title: "Confirm your opening calendar",
      description:
        "Add existing bookings and block unavailable dates before opening availability.",
      action: "Review calendar",
    },
    rates: {
      title: "Confirm rates & guest terms",
      description: "Confirm approved rates, charges and booking policies.",
      action: "Review rates & terms",
    },
    coverage: {
      title: "Set up operational coverage",
      description: `Assign staff for Front Desk, Housekeeping and Maintenance · ${covered} of 3 covered.`,
      action: "Set up coverage",
    },
  };

  const next: NextStep =
    phase === "delayed"
      ? {
          kind: "staycity",
          title: "Marketplace connection issue",
          description:
            "StayCity could not verify the connection. No setup changes are needed for this issue.",
          action: "View publication status",
          onClick: openPublication,
        }
      : phase === "ready"
        ? {
            kind: "automatic",
            title: "Publishing to Marketplace",
            description:
              "Your setup is complete. We're waiting for confirmation that your listing is live.",
            action: "View publication status",
            onClick: openPublication,
          }
        : phase === "checking"
          ? {
              kind: "automatic",
              title: "Completing final checks",
              description:
                "Checking listing content, rates and availability. No action is needed right now.",
              action: "View publication status",
              onClick: openPublication,
            }
          : recommendedStep
            ? {
                kind: "recommended",
                ...recommendations[recommendedStep.id],
                href: recommendedStep.href,
              }
            : underReview
              ? {
                  kind: "waiting",
                  title: "Awaiting Administration review",
                  description:
                    "A proposed rate needs approval before it can become effective.",
                  action: "View rate proposal",
                  href: ratesStep.href,
                }
              : {
                  kind: "waiting",
                  title: "Awaiting Host action",
                  description: "The Host must complete payout verification.",
                  action: "View payout status",
                  onClick: openPayout,
                };

  const checklistSubtitle =
    phase === "welcome" || phase === "back"
      ? "Complete the remaining requirements in the relevant modules."
      : phase === "almost"
        ? "See completed requirements and the remaining publication blockers."
        : "All manager-owned requirements are complete. Follow the remaining publication status.";

  const bottomNote =
    phase === "welcome"
      ? "Your approved property details and room types are already available in PMS. You do not need to enter them again."
      : phase === "delayed"
        ? "You can continue authorised PMS operations while the Marketplace listing remains unpublished."
        : "Your setup progress is retained. The Dashboard will update as the outstanding checks are completed.";

  const finalPill = finalPills[finalChecks];
  const listingContent: Record<FinalChecksStatus, string> = {
    waiting:
      "StayCity will verify listing readiness and Marketplace synchronisation.",
    checking:
      "StayCity is validating listing readiness and Marketplace synchronisation.",
    passed: "All required listing and Marketplace readiness checks passed.",
    failed: "Marketplace synchronisation could not be verified.",
  };
  const listingNote =
    finalChecks !== "waiting"
      ? undefined
      : !payoutVerified
        ? "Final checks will run when payout verification is complete."
        : underReview
          ? "Final checks will run when the outstanding rate requirement is resolved."
          : "Final checks will run when PMS setup is complete.";

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <p className="text-[13px] font-medium text-ink-muted">Dashboard</p>

      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-bold text-ink sm:text-[32px]">
            {headings[phase][0]}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">{headings[phase][1]}</p>
        </div>
        <Pill className="mt-2 h-7 bg-success-50 px-3 text-xs font-medium text-success">
          <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
          Property approved
        </Pill>
      </div>

      <section className="mt-6 flex flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:p-5 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
            <ShieldCheck
              className="size-[18px] text-ink"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Publication readiness
          </h2>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="text-[28px] leading-tight font-bold text-ink">
              {readiness} of 6 complete
            </p>
            <p className="pb-1 text-sm font-semibold text-brand-500">
              {percent}%
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Publication readiness"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-4 h-2 overflow-hidden rounded-full bg-brand-50"
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500",
                readiness === 6 ? "bg-success" : "bg-brand-500",
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
          <NoteLine className="mt-5">
            {phase === "delayed"
              ? "Marketplace bookings remain unavailable until publication is confirmed."
              : "Your listing goes live automatically once all required checks pass."}
          </NoteLine>
        </div>
        <NextStepBox next={next} />
      </section>

      <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Setup checklist</h2>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            {checklistSubtitle}
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ink-muted">
          <CircleCheck
            className="size-4 text-success"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          Progress saved automatically
        </p>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <Card title="PMS setup" aside={`${completeSteps} of 4 complete`}>
          <ul className="mt-2 flex flex-col">
            {steps.map((step) => (
              <StepRow
                key={step.id}
                step={step}
                recommended={
                  next.kind === "recommended" && step.id === recommendedStep?.id
                }
              />
            ))}
          </ul>
        </Card>

        <div className="flex flex-col gap-4">
          <Card
            title="Host & StayCity checks"
            aside={`${(payoutVerified ? 1 : 0) + (finalChecks === "passed" ? 1 : 0)} of 2 complete`}
          >
            <ul>
              <CheckRow
                icon={Landmark}
                title="Payout verification"
                done={payoutVerified}
                pill={
                  payoutVerified ? (
                    <StatusPill status="complete" />
                  ) : (
                    <Pill className={amber}>Awaiting Host</Pill>
                  )
                }
                description={
                  payoutVerified
                    ? "The payout account has been verified."
                    : "The Host needs to complete payout setup in the Host workspace."
                }
                owner="Managed by Host"
                onView={openPayout}
              />
              <CheckRow
                icon={ShieldCheck}
                title="Listing & final checks"
                done={finalChecks === "passed"}
                pill={
                  <Pill className={finalPill.tone}>
                    {finalChecks === "passed" ? (
                      <Check
                        className="size-3"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    ) : null}
                    {finalPill.label}
                  </Pill>
                }
                description={listingContent[finalChecks]}
                note={listingNote}
                owner="Managed by StayCity"
                onView={openPublication}
              />
            </ul>
          </Card>

          <section className="rounded-xl border border-brand-500/15 bg-brand-50 px-4 py-4 sm:px-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink">
                <Headset
                  className="size-[18px]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-ink">
                  {phase === "delayed"
                    ? "Need help with publication?"
                    : "Need help setting up?"}
                </h3>
                <p className="mt-0.5 text-[13px] text-ink-muted">
                  {phase === "delayed"
                    ? "Get support if the publication issue persists."
                    : "Find setup guidance and support for your property."}
                </p>
                <Link href={`${base}/help`} className={cn(textLink, "mt-4")}>
                  Help & Support
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <NoteLine className="mt-5">{bottomNote}</NoteLine>

      {modal === "payout" ? (
        <PayoutModal
          propertyName={propertyName}
          status={publication.payout}
          onClose={() => setModal(null)}
        />
      ) : null}
      {modal === "publication" ? (
        <PublicationModal
          propertyName={propertyName}
          status={finalChecks}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}
