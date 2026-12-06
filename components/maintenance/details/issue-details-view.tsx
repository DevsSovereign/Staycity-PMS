"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  Check,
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
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { currentUser } from "@/lib/data/current-user";
import {
  formatDay,
  formatLongStamp,
  formatStamp,
  stampOf,
  type Attachment,
  type EventKind,
  type IssueDetail,
  type IssueEvent,
} from "@/lib/data/issue-details";
import {
  isOpenIssue,
  type MaintenanceIssue,
  type Technician,
} from "@/lib/data/maintenance-issues";
import {
  saveIssueDetail,
  useIssueDetail,
  useIssues,
} from "@/lib/maintenance/issue-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { startOfDay } from "@/lib/utils/dates";
import { SeverityPill, StatusPill, focusRing } from "../maintenance-parts";
import type { EvidenceFile } from "../report/evidence-field";
import { TechnicianAvatar } from "../team/team-parts";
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

type Entry = [EventKind, string, string?, string?];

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

const fileId = () => `file-${Date.now()}-${Math.random()}`;

const toAttachments = (files: EvidenceFile[]): Attachment[] =>
  files.map(({ id, name, size, type, url }) => ({ id, name, size, type, url }));

type IssueDetailsViewProps = {
  propertyId: string;
  reference: string;
  base: IssueDetail | null;
  technicians: Technician[];
  issues: MaintenanceIssue[];
};

export function IssueDetailsView({
  propertyId,
  reference,
  base,
  technicians,
  issues: initialIssues,
}: IssueDetailsViewProps) {
  const detail = useIssueDetail(propertyId, reference, base);
  const issues = useIssues(propertyId, initialIssues);
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [today] = useState(() => startOfDay(new Date()));
  const fileRef = useRef<HTMLInputElement>(null);

  const maintenanceHref = `/properties/${propertyId}/maintenance`;
  const issuesHref = `${maintenanceHref}/issues`;
  const roomHref = `/properties/${propertyId}/rooms`;

  if (!detail) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
        <p className="text-xl font-bold text-ink">Issue not found</p>
        <p className="mt-1.5 text-sm text-ink-muted">
          We couldn&apos;t find maintenance issue {reference.toUpperCase()}.
        </p>
        <Link href={issuesHref} className={cn(primaryButton, "mt-5")}>
          Back to all issues
        </Link>
      </div>
    );
  }

  const user = currentUser.name;
  const isRoom = detail.locationKind === "rooms";
  const resolved = detail.status === "resolved";
  const block = detail.block;
  const location = detail.location;
  const technician = technicians.find(
    (item) => item.value === detail.technician,
  );
  const activeTechnicians = technicians.filter(
    (item) => item.status === "active",
  );
  const openCounts = issues
    .filter(isOpenIssue)
    .reduce<Record<string, number>>((counts, issue) => {
      if (issue.technician)
        counts[issue.technician] = (counts[issue.technician] ?? 0) + 1;
      return counts;
    }, {});
  const otherBlocks = issues.filter(
    (issue) =>
      issue.reference !== detail.reference &&
      issue.location === location &&
      issue.block === "active" &&
      isOpenIssue(issue),
  ).length;

  const closeModal = () => setModal(null);

  const update = (patch: Partial<IssueDetail>, entries: Entry[]) => {
    const at = stampOf(new Date());
    const events: IssueEvent[] = entries.map(
      ([kind, title, by, note], index) => ({
        id: `${kind}-${at}-${Math.random()}-${index}`,
        kind,
        title,
        at,
        by: by ?? user,
        note: note || undefined,
      }),
    );
    saveIssueDetail(propertyId, {
      ...detail,
      ...patch,
      events: [...events, ...detail.events],
    });
    return at;
  };

  const technicianOf = (value: string) =>
    technicians.find((item) => item.value === value);

  const startWork = ({
    technician: next,
    note,
  }: {
    technician: string;
    note: string;
  }) => {
    const changed = next !== detail.technician;
    const at = stampOf(new Date());
    update(
      {
        status: "in-progress",
        technician: next,
        assignedAt: changed ? at : detail.assignedAt,
        assignedBy: changed ? user : detail.assignedBy,
        work: { startedAt: at, startedBy: user, note: note || undefined },
      },
      [
        ["started", "Work started", undefined, note],
        ...(changed
          ? [
              [
                "assigned",
                `Technician assigned to ${technicianOf(next)?.short ?? next}`,
              ] as Entry,
            ]
          : []),
      ],
    );
    closeModal();
    toast({
      title: "Work started",
      description: `${detail.reference} is now In Progress.`,
    });
  };

  const saveNote = (note: string) => {
    update(
      {
        work: detail.work
          ? { ...detail.work, note, progressNote: true }
          : undefined,
      },
      [["note", "Progress note added", undefined, note]],
    );
    closeModal();
    toast({
      title: "Progress note saved",
      description: `Your update was added to ${detail.reference}.`,
    });
  };

  const resolve = ({
    note,
    evidence,
  }: {
    note: string;
    evidence: EvidenceFile[];
  }) => {
    const at = stampOf(new Date());
    const resolution = {
      resolvedAt: at,
      resolvedBy: user,
      note,
      evidence: toAttachments(evidence),
    };
    const entries: Entry[] = [];
    let nextBlock = block;
    if (block?.status === "active") {
      const handoff = otherBlocks === 0;
      nextBlock = { ...block, status: "released", releasedAt: at, handoff };
      if (handoff) entries.push(["handoff", "Housekeeping handoff", "System"]);
      entries.push([
        "released",
        "Maintenance block released",
        "System",
        "The linked maintenance issue was resolved.",
      ]);
    } else if (block?.status === "scheduled") {
      nextBlock = { status: "none" };
      entries.push(["released", "Scheduled block cancelled", "System"]);
    }
    entries.push(["resolved", "Issue resolved", undefined, note]);
    update({ status: "resolved", resolution, block: nextBlock }, entries);
    closeModal();
    toast({
      title: "Issue resolved",
      description:
        block?.status === "active" && otherBlocks === 0
          ? `${detail.reference} was resolved and ${location} was returned to Housekeeping as Dirty.`
          : `${detail.reference} was marked as resolved.`,
    });
  };

  const release = (reason: string) => {
    if (!block) return;
    const at = stampOf(new Date());
    if (block.status === "scheduled") {
      update({ block: { status: "none" } }, [
        ["released", "Scheduled block cancelled", undefined, reason],
      ]);
      closeModal();
      toast({
        title: "Scheduled block cancelled",
        description: `${location} will stay in eligible inventory.`,
      });
      return;
    }
    const handoff = otherBlocks === 0;
    update(
      { block: { ...block, status: "released", releasedAt: at, handoff } },
      [
        ...(handoff
          ? [["handoff", "Housekeeping handoff", "System"] as Entry]
          : []),
        ["released", "Maintenance block released", undefined, reason],
      ],
    );
    closeModal();
    toast({
      title: "Maintenance block released",
      description: handoff
        ? `${location} was returned to Housekeeping as Dirty.`
        : `Another active block remains on ${location}.`,
    });
  };

  const extend = ({ end, reason }: { end: string; reason: string }) => {
    if (!block) return;
    update({ block: { ...block, end } }, [
      ["block", "Maintenance block extended", undefined, reason],
    ]);
    closeModal();
    toast({
      title: "Maintenance block extended",
      description: `${location} will stay blocked until ${formatDay(end)}.`,
    });
  };

  const blockRoom = ({ mode, start, end, note }: BlockDraft) => {
    const now = mode === "now";
    update({ block: { status: now ? "active" : "scheduled", start, end } }, [
      [
        "block",
        now ? "Maintenance block activated" : "Maintenance block scheduled",
        undefined,
        note,
      ],
    ]);
    closeModal();
    toast({
      title: now ? "Room blocked" : "Maintenance block scheduled",
      description: now
        ? `${location} was removed from eligible inventory.`
        : `${location} will be blocked from ${formatDay(start)} to ${formatDay(end)}.`,
    });
  };

  const flagConflict = (date: string) => {
    update({}, [
      [
        "flagged",
        "Reservation conflict flagged for review",
        undefined,
        `Selected dates conflict with reservations on ${formatDay(date)}.`,
      ],
    ]);
    closeModal();
    toast({
      title: "Conflict flagged for review",
      description: `The Property Manager and Front Desk were notified about ${location} on ${formatDay(date)}.`,
      tone: "info",
    });
  };

  const assign = ({
    technician: next,
    reason,
  }: {
    technician: string;
    reason: string;
  }) => {
    const target = technicianOf(next);
    const reassigned = Boolean(detail.technician);
    update(
      { technician: next, assignedAt: stampOf(new Date()), assignedBy: user },
      [
        [
          "assigned",
          `Technician ${reassigned ? "reassigned" : "assigned"} to ${target?.short ?? next}`,
          undefined,
          reason,
        ],
      ],
    );
    closeModal();
    toast({
      title: reassigned ? "Technician reassigned" : "Technician assigned",
      description: `${target?.label ?? next} is now handling ${detail.reference}.`,
    });
  };

  const addEvidence = (list: FileList | null) => {
    if (!list?.length) return;
    const added = Array.from(list).map((file) => ({
      id: fileId(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined,
    }));
    update({ evidence: [...detail.evidence, ...added] }, [
      [
        "evidence",
        added.length === 1 ? "Evidence added" : `${added.length} files added`,
      ],
    ]);
    toast({
      title: "Evidence added",
      description:
        added.length === 1
          ? `${added[0].name} was attached to ${detail.reference}.`
          : `${added.length} files were attached to ${detail.reference}.`,
    });
  };

  const meta = [
    detail.reference,
    location,
    ...(isRoom
      ? [detail.roomType, detail.floor ? `Floor ${detail.floor}` : null]
      : ["Facility"]),
  ].filter(Boolean);

  const addEvidenceButton = (className?: string) => (
    <button
      type="button"
      onClick={() => fileRef.current?.click()}
      className={cn(smallButton, className)}
    >
      <Plus className="size-4" />
      Add evidence
    </button>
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
                <StatusPill value={detail.status} />
              )}
              <SeverityPill value={detail.severity} />
            </span>
          </div>
        </div>
        {detail.status === "reported" ? (
          <button
            type="button"
            onClick={() => setModal("start")}
            className={primaryButton}
          >
            <Play className="size-4" strokeWidth={2} />
            Start work
          </button>
        ) : detail.status === "in-progress" ? (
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
        accept="image/*,video/*,.pdf"
        aria-label="Add evidence"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          addEvidence(e.target.files);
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
                    {detail.reportedBy.name}{" "}
                    <span className="font-normal">
                      ({detail.reportedBy.role})
                    </span>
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
              detail.evidence.length && !resolved ? addEvidenceButton() : null
            }
          >
            {detail.evidence.length ? (
              <ul className="flex flex-col gap-3">
                {detail.evidence.map((file) => (
                  <AttachmentItem key={file.id} file={file} />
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

          {detail.work && !resolved ? (
            <Card title="Work progress">
              <FactRow>
                <Fact
                  icon={<Calendar className="size-4" strokeWidth={1.75} />}
                  label="Started on"
                  value={formatLongStamp(detail.work.startedAt)}
                />
                <Fact
                  icon={<User className="size-4" strokeWidth={1.75} />}
                  label="Started by"
                  value={detail.work.startedBy}
                />
              </FactRow>
              {detail.work.note ? (
                <div className="mt-4 border-t border-line pt-4">
                  <p className="text-xs font-semibold text-ink-muted">
                    {detail.work.progressNote ? "Progress note" : "Note"}
                  </p>
                  <p className="mt-1 text-[13px] text-ink">
                    {detail.work.note}
                  </p>
                </div>
              ) : null}
            </Card>
          ) : null}

          {detail.resolution ? (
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
                  value={formatLongStamp(detail.resolution.resolvedAt)}
                />
                <Fact
                  label="Resolved by"
                  value={detail.resolution.resolvedBy}
                />
              </FactRow>
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-[13px] font-bold text-ink">
                  Resolution note
                </p>
                <p className="mt-1 text-[13px] text-ink">
                  {detail.resolution.note}
                </p>
                {detail.resolution.evidence.length ? (
                  <ul className="mt-4 flex flex-col gap-3">
                    {detail.resolution.evidence.map((file) => (
                      <AttachmentItem key={file.id} file={file} />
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
            resolved={resolved}
            otherBlocks={otherBlocks}
            roomHref={roomHref}
            onBlock={() => setModal("block")}
            onExtend={() => setModal("extend")}
            onRelease={() => setModal("release")}
          />

          <Card title="Technician assignment">
            {detail.technician ? (
              <div className="flex flex-wrap items-center gap-3">
                <TechnicianAvatar
                  name={technician?.label ?? detail.technician}
                  index={Math.max(
                    0,
                    technicians.indexOf(technician as Technician),
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-ink">
                    {technician?.label ?? detail.technician}
                  </p>
                  {technician?.specialty ? (
                    <p className="text-xs text-ink-muted">
                      {technician.specialty}
                    </p>
                  ) : null}
                  {!resolved && detail.assignedAt ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Assigned {formatStamp(detail.assignedAt)}
                      {detail.assignedBy ? ` by ${detail.assignedBy}` : ""}
                    </p>
                  ) : null}
                </div>
                {resolved ? (
                  <span className="text-xs text-ink-muted">
                    Last assigned technician
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModal("assign")}
                    className={smallButton}
                  >
                    <ArrowLeftRight className="size-4" strokeWidth={1.75} />
                    Reassign technician
                  </button>
                )}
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
                {!resolved ? (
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
            <Timeline events={detail.events} resolved={resolved} />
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
          onFlag={flagConflict}
        />
      ) : null}
      {modal === "block" ? (
        <BlockRoomModal
          detail={detail}
          today={today}
          onClose={closeModal}
          onConfirm={blockRoom}
          onFlag={flagConflict}
        />
      ) : null}
      {modal === "assign" ? (
        <AssignModal
          detail={detail}
          technicians={technicians}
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
  detail: IssueDetail;
  isRoom: boolean;
  resolved: boolean;
  otherBlocks: number;
  roomHref: string;
  onBlock: () => void;
  onExtend: () => void;
  onRelease: () => void;
}) {
  const block = detail.block;
  const location = detail.location;
  const viewRoom = (icon: ReactNode = <ChevronRight className="size-4" />) => (
    <Link href={roomHref} className={textLink}>
      View room
      {icon}
    </Link>
  );
  const blockButton = (
    <button type="button" onClick={onBlock} className={smallButton}>
      Block room
    </button>
  );

  if (!isRoom || !block) {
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

  if (block.status === "active" || block.status === "scheduled") {
    const active = block.status === "active";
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
            : `${location} will be excluded from eligible inventory from ${block.start ? formatDay(block.start) : "the start date"}.`}
        </p>
        <div className="mt-3 border-t border-line pt-3">
          <FactRow>
            <Fact
              icon={<Calendar className="size-4" strokeWidth={1.75} />}
              label="Block starts"
              value={block.start ? formatDay(block.start) : "—"}
            />
            <Fact
              icon={<Calendar className="size-4" strokeWidth={1.75} />}
              label="Expected block end"
              value={block.end ? formatDay(block.end) : "—"}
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

  if (block.status === "released") {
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
          <BlockPill status="released" />
        </div>
        {block.handoff ? (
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
            {block.handoff ? null : viewRoom()}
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
