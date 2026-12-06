"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import {
  BedDouble,
  Building2,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ModalButton,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { DateField } from "@/components/reservations/new/date-field";
import { SelectMenu } from "@/components/ui/select-menu";
import type { Severity } from "@/lib/data/maintenance";
import type { MaintenanceIssue } from "@/lib/data/maintenance-issues";
import { getRoomOptions } from "@/lib/data/reservation-details";
import type { RoomTypeAvailability } from "@/lib/data/room-types";
import { nextIssueReference, reportIssue } from "@/lib/maintenance/issue-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { addDays, startOfDay, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { SeverityPill, focusRing } from "../maintenance-parts";
import { EvidenceField, type EvidenceFile } from "./evidence-field";

type LocationChoice = "room" | "facility";

const severityOptions: { value: Severity; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

function roomLabel(name: string) {
  return /suite|room/i.test(name) ? name : `${name} Room`;
}

function ChoiceCard({
  name,
  checked,
  onChange,
  icon: Icon,
  title,
  description,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon?: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-center gap-3 rounded-lg border px-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500/30",
        description ? "py-3" : "h-12",
        checked
          ? "border-brand-500 bg-brand-50"
          : "border-line bg-surface hover:border-line-strong",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 bg-surface",
          checked ? "border-brand-500" : "border-line-strong",
        )}
      >
        {checked ? <span className="size-2 rounded-full bg-brand-500" /> : null}
      </span>
      {Icon ? (
        <Icon
          className="size-5 shrink-0 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ) : null}
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ink">
          {title}
        </span>
        {description ? (
          <span className="mt-0.5 block text-xs text-ink-muted">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line py-5 first:pt-0">
      <h2 className="text-base font-bold text-ink">{title}</h2>
      {description ? (
        <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
      ) : null}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

type ReportIssueProps = {
  propertyId: string;
  roomTypes: RoomTypeAvailability[];
  issues: MaintenanceIssue[];
};

export function ReportIssue(props: ReportIssueProps) {
  const [formKey, setFormKey] = useState(0);
  return (
    <ReportIssueForm
      key={formKey}
      {...props}
      onDone={() => setFormKey((key) => key + 1)}
    />
  );
}

function ReportIssueForm({
  propertyId,
  roomTypes,
  issues,
  onDone,
}: ReportIssueProps & { onDone: () => void }) {
  const id = useId();
  const router = useRouter();
  const [today] = useState(() => startOfDay(new Date()));
  const [location, setLocation] = useState<LocationChoice>("room");
  const [room, setRoom] = useState("");
  const [facility, setFacility] = useState("");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [block, setBlock] = useState(true);
  const [blockStart, setBlockStart] = useState(today);
  const [blockEnd, setBlockEnd] = useState(() => addDays(today, 2));
  const [pending, startTransition] = useTransition();

  const issuesHref = `/properties/${propertyId}/maintenance/issues`;
  const rooms = roomTypes.flatMap((type) =>
    getRoomOptions(type.id, type.totalRooms).map((value) => ({
      value,
      roomType: type.name,
      label: `${value} - ${roomLabel(type.name)} - Floor ${value.replace(/\D/g, "").charAt(0)}`,
    })),
  );
  const isRoom = location === "room";
  const place = isRoom ? room : facility.trim();
  const ready = Boolean(
    place && title.trim() && severity && description.trim(),
  );

  const changeBlockStart = (date: Date) => {
    setBlockStart(date);
    if (blockEnd < date) setBlockEnd(date);
  };

  const submit = () =>
    startTransition(async () => {
      await wait(800);
      const now = new Date();
      const reference = nextIssueReference(propertyId, issues);
      const blocked = isRoom && block;
      reportIssue(propertyId, {
        reference,
        title: title.trim(),
        location: place,
        locationKind: isRoom ? "rooms" : "facilities",
        roomType: isRoom
          ? rooms.find((item) => item.value === room)?.roomType
          : undefined,
        severity: severity as Severity,
        status: "reported",
        technician: null,
        block: !isRoom
          ? null
          : !blocked
            ? "none"
            : blockStart > today
              ? "scheduled"
              : "active",
        reportedAt: `${toDateKey(now)}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        description: description.trim(),
        blockStart: blocked ? toDateKey(blockStart) : undefined,
        blockEnd: blocked ? toDateKey(blockEnd) : undefined,
        evidence: files.map(({ name, size }) => ({ name, size })),
      });
      toast({
        title: "Issue reported",
        description: blocked
          ? `${reference} was reported and ${place} is blocked for maintenance.`
          : `${reference} was reported for ${place}.`,
      });
      router.push(issuesHref);
      onDone();
    });

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              href={`/properties/${propertyId}/maintenance`}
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
          <li aria-current="page" className="text-ink-muted">
            Report an issue
          </li>
        </ol>
      </nav>

      <header className="mt-3">
        <h1 className="text-heading font-bold text-ink">Report an Issue</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Provide details about the maintenance issue so it can be tracked and
          resolved.
        </p>
      </header>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ready && !pending) submit();
          }}
          className="rounded-xl border border-line bg-surface px-4 pt-5 sm:px-5"
        >
          <Section
            title="Issue location"
            description="Where did the issue occur?"
          >
            <div
              role="radiogroup"
              aria-label="Issue location"
              className="grid grid-cols-2 gap-3"
            >
              <ChoiceCard
                name={`${id}-location`}
                checked={isRoom}
                onChange={() => setLocation("room")}
                icon={BedDouble}
                title="Room"
              />
              <ChoiceCard
                name={`${id}-location`}
                checked={!isRoom}
                onChange={() => setLocation("facility")}
                icon={Building2}
                title="Facility"
              />
            </div>
            <div className="mt-4">
              {isRoom ? (
                <>
                  <p className={modalLabelClasses}>
                    Select room <span className="text-danger">*</span>
                  </p>
                  <SelectMenu
                    label="Select room"
                    value={room}
                    onChange={setRoom}
                    options={rooms}
                    placeholder="Select a room"
                    className="[&>button]:h-10"
                  />
                </>
              ) : (
                <>
                  <label
                    htmlFor={`${id}-facility`}
                    className={modalLabelClasses}
                  >
                    Facility or location <span className="text-danger">*</span>
                  </label>
                  <input
                    id={`${id}-facility`}
                    type="text"
                    value={facility}
                    onChange={(e) => setFacility(e.target.value)}
                    placeholder="e.g. Generator room"
                    aria-describedby={`${id}-facility-hint`}
                    className={modalFieldClasses}
                  />
                  <p
                    id={`${id}-facility-hint`}
                    className="mt-1.5 text-xs text-ink-muted"
                  >
                    Enter the facility or area where the issue occurred.
                  </p>
                </>
              )}
            </div>
          </Section>

          <Section title="Issue details">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div>
                <label htmlFor={`${id}-title`} className={modalLabelClasses}>
                  Issue title <span className="text-danger">*</span>
                </label>
                <input
                  id={`${id}-title`}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Air conditioning fault"
                  className={modalFieldClasses}
                />
              </div>
              <div>
                <p className={modalLabelClasses}>
                  Severity <span className="text-danger">*</span>
                </p>
                <SelectMenu
                  label="Severity"
                  value={severity}
                  onChange={setSeverity}
                  options={severityOptions}
                  placeholder="Select severity"
                  renderOption={(option) => (
                    <SeverityPill value={option.value as Severity} />
                  )}
                  className="[&>button]:h-10"
                />
              </div>
            </div>
            <div className="mt-4">
              <label
                htmlFor={`${id}-description`}
                className={modalLabelClasses}
              >
                Description <span className="text-danger">*</span>
              </label>
              <textarea
                id={`${id}-description`}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue"
                className={cn(modalFieldClasses, "h-auto resize-y py-2.5")}
              />
            </div>
          </Section>

          <Section
            title={
              <>
                Evidence{" "}
                <span className="font-normal text-ink-muted">(optional)</span>
              </>
            }
          >
            <EvidenceField files={files} onChange={setFiles} />
          </Section>

          <div className="flex flex-wrap justify-end gap-3 py-5">
            <ModalButton
              tone="secondary"
              disabled={pending}
              onClick={() => {
                router.push(issuesHref);
                onDone();
              }}
            >
              Cancel
            </ModalButton>
            <ModalButton
              pending={pending}
              disabled={!ready}
              className="sm:min-w-[128px]"
              onClick={submit}
            >
              Submit issue
            </ModalButton>
          </div>
        </form>

        {isRoom ? (
          <aside className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-base font-bold text-ink">
              Room availability impact
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Does this issue require {room || "this room"} to be taken out of
              available inventory?
            </p>
            <div
              role="radiogroup"
              aria-label="Room availability impact"
              className="mt-3.5 flex flex-col gap-3"
            >
              <ChoiceCard
                name={`${id}-block`}
                checked={block}
                onChange={() => setBlock(true)}
                title="Block this room"
                description="Exclude the room from eligible inventory for the affected dates."
              />
              <ChoiceCard
                name={`${id}-block`}
                checked={!block}
                onChange={() => setBlock(false)}
                title="Do not block this room"
                description="Record the issue without creating a maintenance block."
              />
            </div>
            {block ? (
              <>
                <div className="mt-4 flex flex-col gap-3.5">
                  <DateField
                    label="Block starts"
                    value={blockStart}
                    onChange={changeBlockStart}
                    floating
                    className="sm:w-full"
                  />
                  <DateField
                    label="Expected block end"
                    value={blockEnd}
                    onChange={setBlockEnd}
                    minDate={blockStart}
                    floating
                    className="sm:w-full"
                  />
                </div>
                <div className="mt-4 rounded-lg border border-[#f7d9a4] bg-[#fef6e7] px-3.5 py-3">
                  <p className="flex items-center gap-2 text-[13px] font-bold text-[#b45309]">
                    <TriangleAlert
                      className="size-4 shrink-0"
                      strokeWidth={1.75}
                    />
                    Room availability will be affected
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {room || "This room"} will be excluded from eligible
                    inventory during the block. Release the block when repairs
                    are complete.
                  </p>
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-ink-muted italic">
                  <Info className="size-4 shrink-0" strokeWidth={1.75} />
                  Expected end dates can be extended if repairs take longer.
                </p>
              </>
            ) : null}
          </aside>
        ) : (
          <aside className="rounded-xl border border-brand-500/20 bg-brand-50 p-4 sm:p-5">
            <h2 className="flex items-center gap-3 text-base font-bold text-ink">
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand-500/10 text-brand-500">
                <Building2 className="size-5" strokeWidth={1.75} />
              </span>
              Facility issue
            </h2>
            <p className="mt-3 text-[13px] text-ink-muted">
              This issue is linked to a facility rather than a physical room. No
              room availability block will be created automatically.
            </p>
          </aside>
        )}
      </div>
    </>
  );
}
