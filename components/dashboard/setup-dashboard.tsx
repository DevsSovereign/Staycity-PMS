"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  Headset,
  Info,
  RefreshCw,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { firstName, humanize } from "@/lib/api/labels";
import {
  setupApi,
  setupKeys,
  type ReadinessArea,
  type Requirement,
} from "@/lib/api/setup";
import { workspaceKeys } from "@/lib/api/workspace";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import { RequirementsModal } from "./dashboard-modals";
import {
  areaIcon,
  destinationLink,
  ownerLabels,
  requirementTone,
  toneClasses,
} from "./setup-parts";

const textLink = cn(
  "inline-flex items-center gap-1.5 rounded text-[13px] font-semibold whitespace-nowrap text-brand-600 hover:text-brand-700 hover:underline",
  focusRing,
);

function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        toneClasses[requirementTone(status)],
      )}
    >
      {status === "COMPLETE" ? (
        <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
      ) : null}
      {humanize(status)}
    </span>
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

function Card({
  title,
  aside,
  children,
}: {
  title: string;
  aside: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface px-4 pt-4 pb-3 sm:px-5">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h3 className="text-[17px] font-bold text-ink">{title}</h3>
        <span className="text-xs font-medium text-ink-muted">{aside}</span>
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

function focusRequirement(area: ReadinessArea) {
  return area.outstanding[0] ?? area.requirements[0] ?? null;
}

function AreaRow({
  area,
  routeKey,
  recommended,
  onView,
}: {
  area: ReadinessArea;
  routeKey: string;
  recommended: boolean;
  onView: () => void;
}) {
  const { can } = useWorkspace();
  const focus = focusRequirement(area);
  const link = focus ? destinationLink(focus.destination, routeKey, can) : null;
  return (
    <li
      className={cn(
        "flex items-start gap-4 rounded-lg border px-3.5 py-3.5",
        recommended
          ? "border-brand-500/25 bg-brand-50"
          : "border-transparent border-b-line last:border-b-transparent",
      )}
    >
      <IconCircle
        icon={areaIcon(area.code)}
        done={area.status === "COMPLETE"}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-stretch sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h4 className="text-[15px] font-bold text-ink">{area.name}</h4>
          {focus ? (
            <p className="mt-1 text-[13px] text-ink">{focus.label}</p>
          ) : null}
          {focus?.nextAction ? (
            <p className="mt-2 text-xs text-ink-subtle">{focus.nextAction}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-between">
          <StatusPill status={area.status} />
          {link ? (
            <Link href={link.href} className={textLink}>
              {link.action}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <button type="button" onClick={onView} className={textLink}>
              View status
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function CheckRow({
  area,
  onView,
}: {
  area: ReadinessArea;
  onView: () => void;
}) {
  const focus = focusRequirement(area);
  return (
    <li className="border-t border-line py-3.5 first:border-t-0 first:pt-2">
      <div className="flex items-start gap-3.5">
        <IconCircle
          icon={areaIcon(area.code)}
          done={area.status === "COMPLETE"}
        />
        <div className="min-w-0">
          <h4 className="text-[15px] font-bold text-ink">{area.name}</h4>
          <div className="mt-1.5">
            <StatusPill status={area.status} />
          </div>
        </div>
      </div>
      {focus ? (
        <p className="mt-3 text-[13px] text-ink">{focus.label}</p>
      ) : null}
      {focus?.nextAction ? (
        <p className="mt-1 text-xs text-ink-subtle">{focus.nextAction}</p>
      ) : null}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-ink-subtle">
          {focus ? (ownerLabels[focus.responsibleParty] ?? "") : ""}
        </span>
        <button type="button" onClick={onView} className={textLink}>
          View status
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

type NextKind = "recommended" | "waiting" | "automatic" | "staycity";

const nextKinds: Record<
  NextKind,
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

function nextKind(step: Requirement | null, readyToPublish: boolean): NextKind {
  if (!step) return readyToPublish ? "automatic" : "waiting";
  if (step.responsibleParty === "PMS_STAFF") return "recommended";
  if (step.responsibleParty === "ADMINISTRATION") return "staycity";
  return "waiting";
}

function NextStepBox({
  step,
  readyToPublish,
  routeKey,
  onView,
}: {
  step: Requirement | null;
  readyToPublish: boolean;
  routeKey: string;
  onView: () => void;
}) {
  const kind = nextKind(step, readyToPublish);
  const style = nextKinds[kind];
  const Icon = style.icon;
  const { can } = useWorkspace();
  const link = step ? destinationLink(step.destination, routeKey, can) : null;
  const buttonClasses =
    kind === "recommended"
      ? cn(primaryButton, "h-10 gap-3 px-4 text-[13px]")
      : cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:bg-brand-50",
          focusRing,
        );
  const label = link?.action ?? "View publication status";

  return (
    <div
      className={cn(
        "flex w-full flex-col rounded-xl border p-4 lg:w-[38%] lg:shrink-0",
        style.box,
      )}
    >
      <p
        className={cn(
          "flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase",
          style.labelTone,
        )}
      >
        {Icon ? (
          <Icon
            className={cn(
              "size-3.5",
              kind === "automatic" && "animate-spin [animation-duration:2.5s]",
            )}
            strokeWidth={2.25}
            aria-hidden="true"
          />
        ) : null}
        {style.label}
      </p>
      {step ? (
        <>
          <p className="mt-2 text-lg font-bold text-ink">{step.label}</p>
          {step.nextAction ? (
            <p className="mt-1 text-[13px] text-ink-muted">{step.nextAction}</p>
          ) : null}
        </>
      ) : null}
      <div className="mt-4">
        {link ? (
          <Link href={link.href} className={buttonClasses}>
            {label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <button type="button" onClick={onView} className={buttonClasses}>
            {label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

function isExternal(area: ReadinessArea) {
  return area.requirements.every(
    (requirement) => requirement.responsibleParty !== "PMS_STAFF",
  );
}

function failureMessage(failure: unknown) {
  if (!failure) return null;
  if (typeof failure === "string") return failure;
  if (typeof failure === "object" && "message" in failure) {
    return String((failure as { message: unknown }).message);
  }
  return null;
}

type ModalState = { kind: "publication" } | { kind: "area"; code: string };

export function SetupDashboard() {
  const queryClient = useQueryClient();
  const { property, propertyId, routeKey, actor, can } = useWorkspace();
  const [modal, setModal] = useState<ModalState | null>(null);

  const readiness = useQuery({
    queryKey: setupKeys.readiness(propertyId),
    queryFn: () => setupApi.readiness(propertyId),
    refetchOnMount: "always",
  });
  const publication = useQuery({
    queryKey: setupKeys.publication(propertyId),
    queryFn: () => setupApi.publication(propertyId),
    refetchOnMount: "always",
  });

  const retry = useMutation({
    mutationFn: () => setupApi.retryPublication(propertyId),
    onSuccess: () => {
      toast({ title: "Publication retried" });
      queryClient.invalidateQueries({
        queryKey: setupKeys.publication(propertyId),
      });
      queryClient.invalidateQueries({
        queryKey: setupKeys.readiness(propertyId),
      });
      queryClient.invalidateQueries({
        queryKey: workspaceKeys.context(propertyId),
      });
    },
  });

  if (readiness.isPending || publication.isPending) return <PageSpinner />;
  const failed = readiness.error ?? publication.error;
  if (failed || !readiness.data || !publication.data) {
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          readiness.refetch();
          publication.refetch();
        }}
        retrying={readiness.isFetching || publication.isFetching}
      />
    );
  }

  const data = readiness.data;
  const status = publication.data;
  const name = firstName(actor.name);
  const pmsAreas = data.areas.filter((area) => !isExternal(area));
  const externalAreas = data.areas.filter(isExternal);
  const completeCount = (areas: ReadinessArea[]) =>
    areas.filter((area) => area.status === "COMPLETE").length;
  const complete = completeCount(data.areas);
  const lastFailure = failureMessage(status.lastFailure);
  const recommendedCode = data.recommendedNextStep?.code;
  const recommendedArea = pmsAreas.find((area) =>
    area.outstanding.some((item) => item.code === recommendedCode),
  );

  const heading = lastFailure
    ? `Publication is delayed${name ? `, ${name}` : ""}`
    : data.readyToPublish
      ? `Final checks are underway${name ? `, ${name}` : ""}`
      : complete === 0
        ? `Welcome to StayCity${name ? `, ${name}` : ""}`
        : `Welcome back${name ? `, ${name}` : ""}`;

  const openArea = (code: string) => setModal({ kind: "area", code });
  const openPublication = () => setModal({ kind: "publication" });
  const modalArea =
    modal?.kind === "area"
      ? data.areas.find((area) => area.code === modal.code)
      : null;

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <p className="text-[13px] font-medium text-ink-muted">Dashboard</p>

      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-bold text-ink sm:text-[32px]">
            {heading}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Complete setup to start receiving Marketplace bookings.
          </p>
        </div>
        <span className="mt-2 inline-flex h-7 items-center gap-1 rounded-full bg-[#f2f4f7] px-3 text-xs font-medium text-ink-muted">
          {humanize(status.publicationStatus)}
        </span>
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
              {complete} of {data.areas.length} complete
            </p>
            <p className="pb-1 text-sm font-semibold text-brand-500">
              {data.overallProgress}%
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Publication readiness"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={data.overallProgress}
            className="mt-4 h-2 overflow-hidden rounded-full bg-brand-50"
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500",
                data.overallProgress === 100 ? "bg-success" : "bg-brand-500",
              )}
              style={{ width: `${data.overallProgress}%` }}
            />
          </div>
          {lastFailure ? (
            <NoteLine className="mt-5">{lastFailure}</NoteLine>
          ) : null}
        </div>
        <NextStepBox
          step={data.recommendedNextStep}
          readyToPublish={data.readyToPublish}
          routeKey={routeKey}
          onView={openPublication}
        />
      </section>

      <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-2xl font-bold text-ink">Setup checklist</h2>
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
        <Card
          title="PMS setup"
          aside={`${completeCount(pmsAreas)} of ${pmsAreas.length} complete`}
        >
          <ul className="mt-2 flex flex-col">
            {pmsAreas.map((area) => (
              <AreaRow
                key={area.code}
                area={area}
                routeKey={routeKey}
                recommended={area.code === recommendedArea?.code}
                onView={() => openArea(area.code)}
              />
            ))}
          </ul>
        </Card>

        <div className="flex flex-col gap-4">
          <Card
            title="Host & StayCity checks"
            aside={`${completeCount(externalAreas)} of ${externalAreas.length} complete`}
          >
            <ul>
              {externalAreas.map((area) => (
                <CheckRow
                  key={area.code}
                  area={area}
                  onView={() => openArea(area.code)}
                />
              ))}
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
                  Need help setting up?
                </h3>
                <p className="mt-0.5 text-[13px] text-ink-muted">
                  Find setup guidance and support for your property.
                </p>
                <Link
                  href={`/properties/${routeKey}/help`}
                  className={cn(textLink, "mt-4")}
                >
                  Help & Support
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      {modal?.kind === "publication" ? (
        <RequirementsModal
          title="Publication status"
          propertyName={property.name}
          heading="Final checks"
          requirements={status.finalChecks}
          note={lastFailure}
          onClose={() => {
            retry.reset();
            setModal(null);
          }}
          retry={
            lastFailure && can("setup.write")
              ? {
                  pending: retry.isPending,
                  error: retry.error,
                  onRetry: () => retry.mutate(),
                }
              : undefined
          }
        />
      ) : null}
      {modalArea ? (
        <RequirementsModal
          title={modalArea.name}
          propertyName={property.name}
          heading="Requirements"
          requirements={modalArea.requirements}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}
