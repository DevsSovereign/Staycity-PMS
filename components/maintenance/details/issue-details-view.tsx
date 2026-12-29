"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  Info,
  LockOpen,
  MessageSquare,
  Paperclip,
  Play,
  Plus,
  Settings,
  ShieldCheck,
  TriangleAlert,
  User,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import {
  maintenanceApi,
  maintenanceKeys,
  toBlock,
  toIssue,
  type IssueRecord,
  type IssueSeverity,
  type RosterMember,
} from "@/lib/api/operations";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  formatDay,
  formatLongStamp,
  formatStamp,
  issueEvents,
  severityOptions,
} from "@/lib/maintenance/model";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { useToday } from "@/lib/hooks/use-today";
import { UPLOAD_LIMITS } from "@/lib/api/upload";
import { parseDateKey, startOfDay } from "@/lib/utils/dates";
import { SeverityPill, StatusPill, focusRing } from "../maintenance-parts";
import { uploadEvidence, type EvidenceFile } from "../report/evidence-field";
import { TechnicianAvatar } from "../team/team-parts";
import {
  useIssueList,
  useRefreshMaintenance,
  useTechnicians,
} from "../use-maintenance";
import { AssignModal } from "./assign-modal";
import {
  AttachmentItem,
  BlockPill,
  Card,
  DirtyPill,
  Fact,
  FactRow,
  InfoBox,
  Timeline,
  pillBase,
} from "./details-parts";
import {
  BlockRoomModal,
  ExtendBlockModal,
  ProgressNoteModal,
  ReleaseBlockModal,
  ResolveModal,
  StartWorkModal,
  type BlockDraft,
} from "./issue-modals";

type ModalKind =
  "start" | "note" | "resolve" | "release" | "extend" | "block" | "assign";

const primaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
  focusRing,
);

const secondaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-brand-500/50 bg-surface px-5 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

const smallButton = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-brand-500/50 bg-surface px-3.5 text-[13px] font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50",
  focusRing,
);

const textLink = cn(
  "inline-flex items-center gap-1 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
  focusRing,
);

const rolesOf = (member: RosterMember | undefined) =>
  member?.roles.map((role) => humanize(role)).join(", ") ?? "";

export function IssueDetailsView({ issueId }: { issueId: string }) {
  const { propertyId, routeKey, can } = useWorkspace();
  const refresh = useRefreshMaintenance();
  const statusOp = useOperationReference("OP-ISSUE-STATUS");
  const blockOp = useOperationReference("OP-BLOCK");
  const [modal, setModal] = useState<ModalKind | null>(null);
  const todayKey = useToday();
  const [browserToday] = useState(() => startOfDay(new Date()));
  const today = todayKey ? parseDateKey(todayKey) : browserToday;
  const fileRef = useRef<HTMLInputElement>(null);

  const query = useQuery({
    queryKey: maintenanceKeys.issue(propertyId, issueId),
    queryFn: () => maintenanceApi.issue(propertyId, issueId),
    select: toIssue,
  });
  const roster = useTechnicians();
  const openList = useIssueList();
  const spaceId = query.data?.spaceId ?? "";
  const blockQuery = { status: "ACTIVE" as const, spaceId, pageSize: 100 };
  const activeBlocks = useQuery({
    queryKey: maintenanceKeys.blocks(propertyId, blockQuery),
    queryFn: () => maintenanceApi.blocks(propertyId, blockQuery),
    enabled: Boolean(spaceId),
    select: (data) => (data.items ?? []).map(toBlock),
  });

  const update = (body: Parameters<typeof maintenanceApi.updateIssue>[2]) =>
    maintenanceApi.updateIssue(propertyId, issueId, body);

  const evidenceUpload = useMutation({
    mutationFn: async (list: File[]) => {
      const added = await uploadEvidence(
        propertyId,
        list.slice(0, UPLOAD_LIMITS.maxFiles),
        "PROGRESS",
      );
      await update({
        evidence: {
          files: [...(query.data?.evidence ?? []), ...added],
        },
      });
      return added;
    },
    onSuccess: async (added) => {
      await refresh();
      toast({
        title: "Evidence added",
        description:
          added.length === 1
            ? `${added[0].name} was attached to ${query.data?.reference ?? "this issue"}.`
            : `${added.length} files were attached to ${query.data?.reference ?? "this issue"}.`,
      });
    },
  });

  const severityChange = useMutation({
    mutationFn: (severity: IssueSeverity) => update({ severity }),
    onSuccess: () => refresh(),
  });

  if (query.isPending) return <PageSpinner />;
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const detail: IssueRecord = query.data;
  const maintenanceHref = `/properties/${routeKey}/maintenance`;
  const roomHref = detail.spaceId
    ? can("housekeeping.read")
      ? `/properties/${routeKey}/housekeeping/rooms/${detail.spaceId}`
      : null
    : can("inventory.read")
      ? `/properties/${routeKey}/rooms`
      : null;
  const issuesHref = `${maintenanceHref}/issues`;
  const canWrite = can("maintenance.write");
  const isRoom = detail.locationType === "SPACE";
  const resolved = detail.status === "RESOLVED";
  const location = detail.location;
  const technicians = roster.data?.technicians ?? [];
  const technician = technicians.find(
    (item) => item.staffIdentityId === detail.technicianId,
  );
  const activeTechnicians = technicians.filter((item) => item.assignable);
  const openCounts = (openList.data?.items ?? [])
    .filter((issue) => issue.status !== "RESOLVED")
    .reduce<Record<string, number>>((counts, issue) => {
      if (issue.technicianId)
        counts[issue.technicianId] = (counts[issue.technicianId] ?? 0) + 1;
      return counts;
    }, {});
  const otherBlocks = (activeBlocks.data ?? []).filter(
    (block) => block.issueId !== detail.id && block.id !== detail.block?.id,
  ).length;
  const blockId = detail.block?.id ?? "";

  const closeModal = () => setModal(null);

  const finish = async (title: string, description: string) => {
    await refresh();
    closeModal();
    toast({ title, description });
  };

  const technicianOf = (value: string) =>
    technicians.find((item) => item.staffIdentityId === value);

  const startWork = async ({
    technician: next,
    note,
  }: {
    technician: string;
    note: string;
  }) => {
    if (next && next !== detail.technicianId) {
      await update({
        technicianId: next,
        technicianName: technicianOf(next)?.fullName,
      });
    }
    try {
      await maintenanceApi.setStatus(propertyId, issueId, {
        status: "IN_PROGRESS",
        ...(note ? { note } : {}),
        operationReference: statusOp.current(),
      });
      statusOp.settle();
    } catch (error) {
      statusOp.settle(error);
      throw error;
    }
    await finish("Work started", `${detail.reference} is now In Progress.`);
  };

  const saveNote = async (note: string) => {
    await update({ note });
    await finish(
      "Progress note saved",
      `Your update was added to ${detail.reference}.`,
    );
  };

  const resolve = async ({
    note,
    evidence,
  }: {
    note: string;
    evidence: EvidenceFile[];
  }) => {
    if (evidence.length) {
      const uploaded = await uploadEvidence(
        propertyId,
        evidence.map((item) => item.file),
        "RESOLUTION",
      );
      await update({
        evidence: { files: [...detail.evidence, ...uploaded] },
      });
    }
    try {
      await maintenanceApi.setStatus(propertyId, issueId, {
        status: "RESOLVED",
        resolutionNote: note,
        operationReference: statusOp.current(),
      });
      statusOp.settle();
    } catch (error) {
      statusOp.settle(error);
      throw error;
    }
    await finish(
      "Issue resolved",
      detail.block?.status === "ACTIVE" && otherBlocks === 0
        ? `${detail.reference} was resolved and ${location} was returned to Housekeeping as Dirty.`
        : `${detail.reference} was marked as resolved.`,
    );
  };

  const release = async (reason: string) => {
    const scheduled = detail.block?.status === "SCHEDULED";
    await maintenanceApi.releaseBlock(propertyId, blockId, reason);
    if (scheduled) {
      await finish(
        "Scheduled block cancelled",
        `${location} will stay in eligible inventory.`,
      );
      return;
    }
    await finish(
      "Maintenance block released",
      otherBlocks === 0
        ? `${location} was returned to Housekeeping as Dirty.`
        : `Another active block remains on ${location}.`,
    );
  };

  const extend = async ({ end, reason }: { end: string; reason: string }) => {
    await maintenanceApi.updateBlock(propertyId, blockId, {
      expectedEndDate: end,
    });
    if (reason) await update({ note: reason });
    await finish(
      "Maintenance block extended",
      `${location} will stay blocked until ${formatDay(end)}.`,
    );
  };

  const blockRoom = async ({ mode, start, end, reason, note }: BlockDraft) => {
    const now = mode === "now";
    try {
      await maintenanceApi.createBlock(propertyId, {
        spaceId: detail.spaceId ?? "",
        issueId: detail.id,
        reason,
        startDate: start,
        expectedEndDate: end,
        operationReference: blockOp.current(),
      });
      blockOp.settle();
    } catch (error) {
      blockOp.settle(error);
      throw error;
    }
    if (note) await update({ note });
    await finish(
      now ? "Room blocked" : "Maintenance block scheduled",
      now
        ? `${location} was removed from eligible inventory.`
        : `${location} will be blocked from ${formatDay(start)} to ${formatDay(end)}.`,
    );
  };

  const assign = async ({
    technician: next,
    reason,
  }: {
    technician: string;
    reason: string;
  }) => {
    const target = technicianOf(next);
    const reassigned = Boolean(detail.technicianId);
    await update({
      technicianId: next,
      technicianName: target?.fullName,
      ...(reason ? { note: reason } : {}),
    });
    await finish(
      reassigned ? "Technician reassigned" : "Technician assigned",
      `${target?.fullName ?? ""} is now handling ${detail.reference}.`,
    );
  };

  const meta = [
    detail.reference,
    location,
    ...(isRoom
      ? [detail.roomType, detail.floor ? `Floor ${detail.floor}` : null]
      : ["Facility"]),
  ].filter(Boolean);

  const reportEvidence = detail.evidence.filter(
    (file) => file.stage !== "RESOLUTION",
  );
  const resolutionEvidence = detail.evidence.filter(
    (file) => file.stage === "RESOLUTION",
  );
  const latestNote = detail.notes.at(-1);

  const addEvidenceButton = (className?: string) =>
    canWrite ? (
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={evidenceUpload.isPending}
        className={cn(smallButton, className)}
      >
        <Plus className="size-4" />
        Add evidence
      </button>
    ) : null;

  const severityControl =
    canWrite && !resolved ? (
      <Menu
        floating
        align="start"
        triggerLabel="Change severity"
        triggerClassName={cn(
          "inline-flex items-center gap-1 rounded-full",
          focusRing,
        )}
        trigger={
          <>
            <SeverityPill
              value={detail.severity}
              label={detail.severityLabel}
            />
            <ChevronDown className="size-3.5 text-ink-muted" />
          </>
        }
      >
        {(close) => (
          <>
            {severityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  if (option.value !== detail.severity)
                    severityChange.mutate(option.value);
                }}
                className={cn(menuItemClasses, "text-[13px]")}
              >
                <SeverityPill value={option.value} />
              </button>
            ))}
          </>
        )}
      </Menu>
    ) : (
      <SeverityPill value={detail.severity} label={detail.severityLabel} />
    );

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              href={maintenanceHref}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Maintenance
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-placeholder">
            /
          </li>
          <li>
            <Link
              href={issuesHref}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              All Issues
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-placeholder">
            /
          </li>
          <li aria-current="page" className="text-ink-muted">
            Issue details
          </li>
        </ol>
      </nav>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-heading font-bold text-ink">{detail.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-sm text-ink-muted">{meta.join(" · ")}</p>
            <span className="flex items-center gap-2">
              {resolved ? (
                <span className={cn(pillBase, "bg-success-50 text-success")}>
                  <CircleCheck className="size-3.5" strokeWidth={2} />
                  Resolved
                </span>
              ) : (
                <StatusPill value={detail.status} label={detail.statusLabel} />
              )}
              {severityControl}
            </span>
          </div>
          <FormAlert error={severityChange.error} className="mt-3" />
        </div>
        {!canWrite ? null : detail.status === "REPORTED" ? (
          <button
            type="button"
            onClick={() => setModal("start")}
            className={primaryButton}
          >
            <Play className="size-4" strokeWidth={2} />
            Start work
          </button>
        ) : detail.status === "IN_PROGRESS" ? (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setModal("note")}
              className={secondaryButton}
            >
              <MessageSquare className="size-4" strokeWidth={1.75} />
              Add progress note
            </button>
            <button
              type="button"
              onClick={() => setModal("resolve")}
              className={primaryButton}
            >
              <Check className="size-4" strokeWidth={2.25} />
              Resolve issue
            </button>
          </div>
        ) : null}
      </header>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept={UPLOAD_LIMITS.accept}
        aria-label="Add evidence"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          if (list.length) evidenceUpload.mutate(list);
          e.target.value = "";
        }}
      />

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card title="Issue description">
            <FactRow>
              <Fact
                icon={<User className="size-4" strokeWidth={1.75} />}
                label="Reported by"
                value={
                  <>
                    {detail.reportedBy ?? "—"}
                    {detail.reportedByRole ? (
                      <span className="font-normal">
                        {" "}
                        ({humanize(detail.reportedByRole)})
                      </span>
                    ) : null}
                  </>
                }
              />
              <Fact
                icon={<Calendar className="size-4" strokeWidth={1.75} />}
                label="Reported on"
                value={formatLongStamp(detail.reportedAt)}
              />
            </FactRow>
            <div className="mt-4 border-t border-line pt-4">
              <p className="text-xs font-semibold text-ink-muted">
                Description
              </p>
              <p className="mt-1 text-[13px] text-ink">{detail.description}</p>
            </div>
          </Card>

          <Card
            title="Evidence & attachments"
            action={
              reportEvidence.length && !resolved ? addEvidenceButton() : null
            }
          >
            <FormAlert error={evidenceUpload.error} className="mb-3" />
            {reportEvidence.length ? (
              <ul className="flex flex-col gap-3">
                {reportEvidence.map((file, index) => (
                  <AttachmentItem key={`${file.name}-${index}`} file={file} />
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center py-8 text-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-[#eef2f7] text-ink-muted">
                  <Paperclip className="size-6" strokeWidth={1.5} />
                </span>
                <p className="mt-3 text-sm font-semibold text-ink-muted">
                  No evidence attached
                </p>
                {resolved ? null : addEvidenceButton("mt-3")}
              </div>
            )}
          </Card>

          {detail.startedAt && !resolved ? (
            <Card title="Work progress">
              <FactRow>
                <Fact
                  icon={<Calendar className="size-4" strokeWidth={1.75} />}
                  label="Started on"
                  value={formatLongStamp(detail.startedAt)}
                />
                <Fact
                  icon={<User className="size-4" strokeWidth={1.75} />}
                  label="Started by"
                  value={detail.startedBy ?? "—"}
                />
              </FactRow>
              {latestNote?.body ? (
                <div className="mt-4 border-t border-line pt-4">
                  <p className="text-xs font-semibold text-ink-muted">
                    Progress note
                  </p>
                  <p className="mt-1 text-[13px] text-ink">{latestNote.body}</p>
                </div>
              ) : null}
            </Card>
          ) : null}

          {resolved ? (
            <Card
              title="Resolution details"
              icon={
                <CircleCheck
                  className="size-5 text-success"
                  strokeWidth={1.75}
                />
              }
            >
              <FactRow>
                <Fact
                  label="Resolved on"
                  value={formatLongStamp(detail.resolvedAt)}
                />
                <Fact label="Resolved by" value={detail.resolvedBy ?? "—"} />
              </FactRow>
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-[13px] font-bold text-ink">
                  Resolution note
                </p>
                <p className="mt-1 text-[13px] text-ink">
                  {detail.resolutionNote ?? "—"}
                </p>
                {resolutionEvidence.length ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {resolutionEvidence.map((file, index) => (
                      <AttachmentItem
                        key={`${file.name}-${index}`}
                        file={file}
                      />
                    ))}
                  </ul>
                ) : null}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <ImpactCard
            detail={detail}
            isRoom={isRoom}
            resolved={resolved || !canWrite}
            otherBlocks={otherBlocks}
            roomHref={roomHref}
            onBlock={() => setModal("block")}
            onExtend={() => setModal("extend")}
            onRelease={() => setModal("release")}
          />

          <Card title="Technician assignment">
            {detail.technicianId || detail.technicianName ? (
              <div className="flex flex-wrap items-center gap-3">
                <TechnicianAvatar
                  name={technician?.fullName ?? detail.technicianName ?? ""}
                  index={Math.max(
                    0,
                    technicians.findIndex(
                      (item) => item.staffIdentityId === detail.technicianId,
                    ),
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-ink">
                    {technician?.fullName ?? detail.technicianName}
                  </p>
                  {technician ? (
                    <p className="text-xs text-ink-muted">
                      {rolesOf(technician)}
                    </p>
                  ) : null}
                  {!resolved && detail.assignedAt ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Assigned {formatStamp(detail.assignedAt)}
                    </p>
                  ) : null}
                </div>
                {resolved ? (
                  <span className="text-xs text-ink-muted">
                    Last assigned technician
                  </span>
                ) : canWrite ? (
                  <button
                    type="button"
                    onClick={() => setModal("assign")}
                    className={smallButton}
                  >
                    <ArrowLeftRight className="size-4" strokeWidth={1.75} />
                    Reassign technician
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef2f7] text-ink-muted">
                    <UserRound className="size-5" strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold text-ink">
                      {resolved
                        ? "No technician was assigned"
                        : "No technician assigned"}
                    </p>
                    {!resolved ? (
                      <p className="text-xs text-ink-muted">
                        Assign someone to handle this issue.
                      </p>
                    ) : null}
                  </div>
                </div>
                {!resolved && canWrite ? (
                  <button
                    type="button"
                    onClick={() => setModal("assign")}
                    className={cn(smallButton, "mt-4")}
                  >
                    Assign technician
                  </button>
                ) : null}
              </>
            )}
          </Card>

          <Card title="Issue activity">
            <Timeline events={issueEvents(detail)} resolved={resolved} />
          </Card>
        </div>
      </div>

      {modal === "start" ? (
        <StartWorkModal
          detail={detail}
          technicians={activeTechnicians}
          onClose={closeModal}
          onConfirm={startWork}
        />
      ) : null}
      {modal === "note" ? (
        <ProgressNoteModal
          detail={detail}
          onClose={closeModal}
          onConfirm={saveNote}
        />
      ) : null}
      {modal === "resolve" ? (
        <ResolveModal
          detail={detail}
          otherBlocks={otherBlocks}
          onClose={closeModal}
          onConfirm={resolve}
        />
      ) : null}
      {modal === "release" ? (
        <ReleaseBlockModal
          detail={detail}
          otherBlocks={otherBlocks}
          onClose={closeModal}
          onConfirm={release}
        />
      ) : null}
      {modal === "extend" ? (
        <ExtendBlockModal
          detail={detail}
          onClose={closeModal}
          onConfirm={extend}
        />
      ) : null}
      {modal === "block" ? (
        <BlockRoomModal
          detail={detail}
          today={today}
          onClose={closeModal}
          onConfirm={blockRoom}
        />
      ) : null}
      {modal === "assign" ? (
        <AssignModal
          detail={detail}
          technicians={activeTechnicians}
          openCounts={openCounts}
          onClose={closeModal}
          onConfirm={assign}
        />
      ) : null}
    </>
  );
}

function ImpactCard({
  detail,
  isRoom,
  resolved,
  otherBlocks,
  roomHref,
  onBlock,
  onExtend,
  onRelease,
}: {
  detail: IssueRecord;
  isRoom: boolean;
  resolved: boolean;
  otherBlocks: number;
  roomHref: string | null;
  onBlock: () => void;
  onExtend: () => void;
  onRelease: () => void;
}) {
  const block = detail.block;
  const location = detail.location;
  const viewRoom = (icon: ReactNode = <ChevronRight className="size-4" />) =>
    roomHref ? (
      <Link href={roomHref} className={textLink}>
        View room
        {icon}
      </Link>
    ) : null;
  const blockButton = (
    <button type="button" onClick={onBlock} className={smallButton}>
      Block room
    </button>
  );

  if (!isRoom) {
    return (
      <Card title="Maintenance impact">
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#eef2f7] text-[#5b6b82]">
            <Building2 className="size-6" strokeWidth={1.5} />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Facility issue</p>
            <p className="mt-0.5 text-xs text-ink-muted">
              This issue is linked to a facility. No physical room is blocked
              automatically.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (block && (block.status === "ACTIVE" || block.status === "SCHEDULED")) {
    const active = block.status === "ACTIVE";
    return (
      <Card
        title="Maintenance impact"
        tone={active ? "danger" : "default"}
        icon={
          active ? (
            <TriangleAlert className="size-5" strokeWidth={1.75} />
          ) : undefined
        }
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13px] font-bold text-ink">
            {active
              ? "Active maintenance block"
              : "Scheduled maintenance block"}
          </p>
          <BlockPill status={block.status} />
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          {active
            ? `${location} is excluded from eligible inventory during the blocked period.`
            : `${location} will be excluded from eligible inventory from ${block.startDate ? formatDay(block.startDate) : "the start date"}.`}
        </p>
        <div className="mt-3 border-t border-line pt-3">
          <FactRow>
            <Fact
              icon={<Calendar className="size-4" strokeWidth={1.75} />}
              label="Block starts"
              value={formatDay(block.startDate)}
            />
            <Fact
              icon={<Calendar className="size-4" strokeWidth={1.75} />}
              label="Expected block end"
              value={formatDay(block.expectedEndDate)}
            />
          </FactRow>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          {viewRoom(<ExternalLink className="size-3.5" />)}
          {!resolved ? (
            <Menu
              floating
              align="end"
              triggerLabel="Manage block"
              triggerClassName={cn(smallButton, "border-line-strong text-ink")}
              trigger={
                <>
                  <Settings className="size-4" strokeWidth={1.75} />
                  Manage block
                </>
              }
            >
              {(close) => (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      onExtend();
                    }}
                    className={cn(menuItemClasses, "text-[13px]")}
                  >
                    Extend block
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      onRelease();
                    }}
                    className={cn(menuItemClasses, "text-[13px] text-danger")}
                  >
                    {active ? "Release block" : "Cancel block"}
                  </button>
                </>
              )}
            </Menu>
          ) : null}
        </div>
      </Card>
    );
  }

  if (block?.status === "RELEASED") {
    const handoff = otherBlocks === 0;
    return (
      <Card title="Maintenance impact">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-50 text-success">
            <LockOpen className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-ink">
              Maintenance block released
            </p>
            {block.releasedAt ? (
              <p className="mt-0.5 text-xs text-ink-muted">
                Released {formatLongStamp(block.releasedAt)}
              </p>
            ) : null}
          </div>
          <BlockPill status="RELEASED" />
        </div>
        {handoff ? (
          <InfoBox
            tone="info"
            className="mt-4"
            icon={<Info className="size-4 text-brand-500" strokeWidth={1.75} />}
            title={
              <>
                Housekeeping handoff <DirtyPill />
              </>
            }
          >
            {location} was returned to Housekeeping as Dirty. It must be made
            Ready before guest assignment.
            <span className="mt-1.5 block">{viewRoom()}</span>
          </InfoBox>
        ) : (
          <p className="mt-3 text-xs text-ink-muted">
            {otherBlocks > 0
              ? `Another active maintenance block remains on ${location}.`
              : `${location} is back in eligible inventory.`}
          </p>
        )}
        {!resolved ? (
          <div className="mt-4 flex items-center gap-4">
            {blockButton}
            {handoff ? null : viewRoom()}
          </div>
        ) : null}
      </Card>
    );
  }

  return (
    <Card title="Maintenance impact">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-50 text-success">
          <ShieldCheck className="size-5" strokeWidth={1.75} />
        </span>
        <div>
          <p className="text-[13px] font-bold text-ink">No maintenance block</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            This issue is not currently blocking {location}.
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-4">
        {!resolved ? blockButton : null}
        {viewRoom()}
      </div>
    </Card>
  );
}
