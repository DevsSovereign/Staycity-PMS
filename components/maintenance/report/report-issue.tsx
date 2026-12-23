"use client";

import { useId, useState, type ReactNode } from "react";
import { BedDouble, Building2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FormAlert } from "@/components/ui/form-alert";
import { FieldError } from "@/components/ui/field-error";
import {
  ModalButton,
  modalFieldClasses,
  modalLabelClasses,
} from "@/components/ui/modal";
import { OptionSelect } from "@/components/ui/option-select";
import { SelectMenu } from "@/components/ui/select-menu";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { inventoryApi, inventoryKeys } from "@/lib/api/inventory";
import {
  maintenanceApi,
  toHkRoom,
  type IssueInput,
  type IssueSeverity,
} from "@/lib/api/operations";
import { useOperationReference } from "@/lib/api/use-operation";
import { severityOptions } from "@/lib/maintenance/model";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { SeverityPill, focusRing } from "../maintenance-parts";
import { ChoiceCard } from "../choice-card";
import { useRefreshMaintenance } from "../use-maintenance";
import {
  EvidenceField,
  uploadEvidence,
  type EvidenceFile,
} from "./evidence-field";

type LocationChoice = "room" | "facility";

const roomQuery = { page: 1, pageSize: 100 };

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

export function ReportIssue() {
  const [formKey, setFormKey] = useState(0);
  return (
    <ReportIssueForm
      key={formKey}
      onDone={() => setFormKey((key) => key + 1)}
    />
  );
}

function ReportIssueForm({ onDone }: { onDone: () => void }) {
  const id = useId();
  const router = useRouter();
  const { propertyId, routeKey } = useWorkspace();
  const refresh = useRefreshMaintenance();
  const op = useOperationReference("OP-ISSUE");
  const [location, setLocation] = useState<LocationChoice>("room");
  const [room, setRoom] = useState("");
  const [facility, setFacility] = useState("");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [block, setBlock] = useState(true);
  const [blockReason, setBlockReason] = useState("");

  const spaces = useQuery({
    queryKey: inventoryKeys.spaces(propertyId, roomQuery),
    queryFn: () => inventoryApi.spaces(propertyId, roomQuery),
    select: (data) => (data.items ?? []).map(toHkRoom),
  });

  const issuesHref = `/properties/${routeKey}/maintenance/issues`;
  const rooms = (spaces.data ?? []).map((item) => ({
    value: item.spaceId,
    identifier: item.identifier,
    label: [
      item.identifier,
      item.roomType,
      item.floor ? `Floor ${item.floor}` : null,
    ]
      .filter(Boolean)
      .join(" - "),
  }));
  const isRoom = location === "room";
  const selectedRoom = rooms.find((item) => item.value === room);
  const roomName = selectedRoom ? `Room ${selectedRoom.identifier}` : "";
  const place = isRoom ? room : facility.trim();
  const blocked = isRoom && block;
  const ready = Boolean(
    place &&
    title.trim() &&
    severity &&
    description.trim() &&
    (!blocked || blockReason.trim()),
  );

  const report = useMutation({
    mutationFn: async () => {
      const evidence = await uploadEvidence(
        propertyId,
        files.map((item) => item.file),
        "REPORT",
      );
      const body: IssueInput = {
        title: title.trim(),
        description: description.trim(),
        locationType: isRoom ? "SPACE" : "FACILITY",
        ...(isRoom
          ? {
              spaceId: room,
              blockRoom: block,
              ...(block ? { blockReason: blockReason.trim() } : {}),
            }
          : { facilityLocation: facility.trim() }),
        severity: severity as IssueSeverity,
        ...(evidence.length ? { evidence: { files: evidence } } : {}),
      };
      return maintenanceApi.report(propertyId, {
        ...body,
        operationReference: op.current(),
      });
    },
    onSuccess: async (data) => {
      op.settle();
      await refresh();
      const reference =
        typeof data?.reference === "string" ? data.reference : title.trim();
      const where = isRoom ? roomName : facility.trim();
      toast({
        title: "Issue reported",
        description: blocked
          ? `${reference} was reported and ${where} is blocked for maintenance.`
          : `${reference} was reported for ${where}.`,
      });
      router.push(issuesHref);
      onDone();
    },
    onError: (error) => op.settle(error),
  });

  const pending = report.isPending;
  const submit = () => {
    if (ready && !pending) report.mutate();
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              href={`/properties/${routeKey}/maintenance`}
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
                  <FormAlert error={spaces.error} className="mt-2" />
                  <FieldError
                    id={`${id}-room-error`}
                    message={fieldError(report.error, "spaceId")}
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
                    <SeverityPill value={option.value as IssueSeverity} />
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

          <FormAlert error={report.error} className="mt-5" />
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
              Does this issue require {roomName || "this room"} to be taken out
              of available inventory?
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
                <div className="mt-4">
                  <label
                    htmlFor={`${id}-block-reason`}
                    className={modalLabelClasses}
                  >
                    Block reason <span className="text-danger">*</span>
                  </label>
                  <OptionSelect
                    group="maintenance.blockReasons"
                    id={`${id}-block-reason`}
                    value={blockReason}
                    onChange={setBlockReason}
                    placeholder="Select a block reason"
                    className={modalFieldClasses}
                  />
                  <FieldError
                    id={`${id}-block-reason-error`}
                    message={fieldError(report.error, "blockReason")}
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
                    {roomName || "This room"} will be excluded from eligible
                    inventory during the block. Release the block when repairs
                    are complete.
                  </p>
                </div>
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
