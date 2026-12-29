"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { FormAlert } from "@/components/ui/form-alert";
import { fieldError } from "@/lib/api/errors";
import type { StayDetails } from "@/lib/api/front-desk";
import {
  guestRequestKeys,
  guestRequestsApi,
  type GuestRequestCategory,
  type GuestRequestPriority,
  type GuestRequestStatus,
} from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";
import { reservationsApi, type LedgerEntry } from "@/lib/api/reservations";
import { useOperationReference } from "@/lib/api/use-operation";
import {
  money,
  record,
  sourceLabel,
  stampFull,
  text,
} from "@/lib/front-desk/format";
import { useRefreshDesk } from "@/lib/front-desk/queries";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import {
  DeskDialog,
  Spinner,
  fieldClasses,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Note, RequestPill, StayBox } from "./stay-parts";

function Field({
  label,
  htmlFor,
  required = false,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-semibold text-ink"
      >
        {label}
        {required ? " *" : ""}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function useWord() {
  const { property } = useWorkspace();
  return property.propertyKind === "SHORTLET" ? "Unit" : "Room";
}

export function stayLineOf(stay: StayDetails, Word: string) {
  return `${stay.room ? `${Word} ${stay.room.identifier} · ` : ""}${stay.offer.name} · ${sourceLabel(stay.reservation.source, stay.reservation.sourceLabel)}`;
}

export type RequestRow = {
  id: string;
  reference: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  team: string;
  createdAt: string;
  raisedBy: string;
};

export function requestRow(value: unknown): RequestRow {
  const item = record(value);
  return {
    id: text(item.id),
    reference: text(item.reference) || text(item.id).slice(0, 8),
    subject: text(item.subject) || text(item.title),
    description: text(item.description),
    category: text(item.category),
    priority: text(item.priority),
    status: text(item.status),
    team: text(item.team) || text(item.routedTo) || text(item.assignedTeam),
    createdAt: text(item.createdAt) || text(item.receivedAt),
    raisedBy: text(item.createdByName) || text(item.recordedByName),
  };
}

function optionList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string")
        return { value: item, label: humanize(item) };
      const entry = record(item);
      const key = text(entry.value) || text(entry.code) || text(entry.key);
      return key
        ? { value: key, label: text(entry.label) || humanize(key) }
        : null;
    })
    .filter((item): item is { value: string; label: string } => item !== null);
}

export function EditGuestDetailsModal({
  stay,
  onClose,
}: {
  stay: StayDetails;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const Word = useWord();
  const refresh = useRefreshDesk();
  const [name, setName] = useState(stay.reservation.leadGuestName);
  const [email, setEmail] = useState(stay.reservation.leadGuestEmail ?? "");
  const [phone, setPhone] = useState(stay.reservation.leadGuestPhone ?? "");
  const [notes, setNotes] = useState(stay.reservation.notes ?? "");
  const save = useMutation({
    mutationFn: () =>
      reservationsApi.updateContact(propertyId, stay.reservation.id, {
        leadGuestName: name.trim(),
        leadGuestEmail: email.trim() || undefined,
        leadGuestPhone: phone.trim() || undefined,
        notes: notes.trim() || undefined,
      }),
    onSuccess: async () => {
      await refresh();
      toast({
        title: "Guest details updated",
        description: `${name.trim()}'s details were saved.`,
      });
      onClose();
    },
  });
  const busy = save.isPending;
  return (
    <DeskDialog
      title="Edit guest details"
      subtitle="Update routine guest contact information for this reservation."
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={name.trim() === "" || busy}
            aria-busy={busy || undefined}
            onClick={() => save.mutate()}
            className={cn(primaryAction, "min-w-[120px]")}
          >
            {busy ? <Spinner /> : "Save changes"}
          </button>
        </>
      }
    >
      <StayBox
        guest={stay.reservation.leadGuestName}
        reference={stay.reservation.reference}
        line={stayLineOf(stay, Word)}
      />
      <FormAlert error={save.error} className="mt-3" />
      <div className="mt-4 flex flex-col gap-3">
        <Field
          label="Full name"
          htmlFor="guest-name"
          required
          error={fieldError(save.error, "leadGuestName")}
        >
          <input
            id="guest-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter full name"
            className={fieldClasses}
          />
        </Field>
        <Field
          label="Email address"
          htmlFor="guest-email"
          error={fieldError(save.error, "leadGuestEmail")}
        >
          <input
            id="guest-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter email address"
            className={fieldClasses}
          />
        </Field>
        <Field
          label="Phone number"
          htmlFor="guest-phone"
          error={fieldError(save.error, "leadGuestPhone")}
        >
          <input
            id="guest-phone"
            type="number"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Enter phone number"
            className={fieldClasses}
          />
        </Field>
        <Field
          label="Reservation notes (optional)"
          htmlFor="guest-notes"
          error={fieldError(save.error, "notes")}
        >
          <textarea
            id="guest-notes"
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Add a note"
            className={cn(fieldClasses, "h-auto py-2")}
          />
        </Field>
      </div>
      <Note tone="info" title="Existing stay unchanged" className="mt-4">
        This corrects the shared reservation contact record only. It does not
        replace the verified staying guest, alter the room, guest count or
        Marketplace account.
      </Note>
    </DeskDialog>
  );
}

export function RecordRequestModal({
  stay,
  onClose,
}: {
  stay: StayDetails;
  onClose: () => void;
}) {
  const { propertyId } = useWorkspace();
  const Word = useWord();
  const refresh = useRefreshDesk();
  const op = useOperationReference("OP-GR");
  const categories = useQuery({
    queryKey: guestRequestKeys.categories(propertyId),
    queryFn: () => guestRequestsApi.categories(propertyId),
  });
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const create = useMutation({
    mutationFn: () =>
      guestRequestsApi.create(propertyId, {
        category: category as GuestRequestCategory,
        priority: (priority || undefined) as GuestRequestPriority | undefined,
        subject: subject.trim(),
        description: description.trim(),
        guestName: stay.reservation.leadGuestName,
        reservationId: stay.reservation.id,
        roomStayId: stay.stayId,
        spaceId: stay.room?.id,
        operationReference: op.current(),
      }),
    onSuccess: async () => {
      op.settle();
      await refresh();
      toast({ title: "Guest request recorded", description: subject.trim() });
      onClose();
    },
    onError: (error) => op.settle(error),
  });
  const data = record(categories.data);
  const categoryOptions = optionList(data.categories);
  const priorityOptions = optionList(data.priorities);
  const busy = create.isPending;
  const valid =
    category !== "" && subject.trim() !== "" && description.trim() !== "";
  return (
    <DeskDialog
      title="Record guest request"
      subtitle="Create a shared Guest Services request for the active stay."
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={cn(secondaryAction, "mr-auto min-w-[88px]")}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid || busy}
            aria-busy={busy || undefined}
            onClick={() => create.mutate()}
            className={cn(primaryAction, "min-w-[130px]")}
          >
            {busy ? <Spinner /> : "Create request"}
          </button>
        </>
      }
    >
      <StayBox
        guest={stay.reservation.leadGuestName}
        reference={stay.reservation.reference}
        line={stayLineOf(stay, Word)}
      />
      <FormAlert error={categories.error ?? create.error} className="mt-3" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field
          label="Request type"
          htmlFor="request-type"
          required
          error={fieldError(create.error, "category")}
        >
          <select
            id="request-type"
            required
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={cn(
              fieldClasses,
              category === "" && "text-ink-placeholder",
            )}
          >
            <option value="">Select request type</option>
            {categoryOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={Word} htmlFor="request-room">
          <span className="relative block">
            <input
              id="request-room"
              value={stay.room ? `${Word} ${stay.room.identifier}` : "—"}
              disabled
              className={cn(fieldClasses, "pr-9")}
            />
            <Lock
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
        </Field>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {priorityOptions.length > 0 ? (
          <Field
            label="Priority"
            htmlFor="request-priority"
            error={fieldError(create.error, "priority")}
          >
            <select
              id="request-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className={fieldClasses}
            >
              <option value="">Default priority</option>
              {priorityOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <Field
          label="Request title"
          htmlFor="request-title"
          required
          error={fieldError(create.error, "subject")}
        >
          <input
            id="request-title"
            required
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Enter request title"
            className={fieldClasses}
          />
        </Field>
        <Field
          label="Request details"
          htmlFor="request-details"
          required
          error={fieldError(create.error, "description")}
        >
          <textarea
            id="request-details"
            rows={2}
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add request details"
            className={cn(fieldClasses, "h-auto py-2")}
          />
        </Field>
      </div>
      <Note tone="info" title="Shared request record" className="mt-4">
        The request appears in Guest Services. Recording it does not complete it
        or create a room-cleaning task.
      </Note>
    </DeskDialog>
  );
}

export function RequestDetailsModal({
  stay,
  request,
  onClose,
}: {
  stay: StayDetails;
  request: RequestRow;
  onClose: () => void;
}) {
  const { propertyId, can } = useWorkspace();
  const Word = useWord();
  const refresh = useRefreshDesk();
  const categories = useQuery({
    queryKey: guestRequestKeys.categories(propertyId),
    queryFn: () => guestRequestsApi.categories(propertyId),
    enabled: can("guestservice.write"),
  });
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("");
  const update = useMutation({
    mutationFn: () =>
      guestRequestsApi.update(propertyId, request.id, {
        body: body.trim(),
        status: (status || undefined) as GuestRequestStatus | undefined,
      }),
    onSuccess: async () => {
      await refresh();
      toast({ title: "Guest request updated", description: request.reference });
      onClose();
    },
  });
  const statuses = optionList(record(categories.data).statuses);
  const busy = update.isPending;
  const writable = can("guestservice.write");
  return (
    <DeskDialog
      title="Guest request details"
      subtitle={`${request.reference} · ${stay.reservation.reference}`}
      onClose={onClose}
      size="md"
      busy={busy}
      footer={
        writable ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className={cn(secondaryAction, "mr-auto")}
            >
              Back to requests
            </button>
            <button
              type="button"
              disabled={busy || body.trim() === ""}
              aria-busy={busy || undefined}
              onClick={() => update.mutate()}
              className={cn(primaryAction, "min-w-[120px]")}
            >
              {busy ? <Spinner /> : "Add update"}
            </button>
          </>
        ) : (
          <button type="button" onClick={onClose} className={primaryAction}>
            Back to requests
          </button>
        )
      }
    >
      <StayBox
        guest={stay.reservation.leadGuestName}
        reference={stay.reservation.reference}
        line={stayLineOf(stay, Word)}
      />
      <Facts
        className="mt-3"
        rows={[
          ["Request", request.subject || "—"],
          ["Category", humanize(request.category) || "—"],
          ["Priority", humanize(request.priority) || "—"],
          ["Team", humanize(request.team) || "—"],
          ["Status", <RequestPill key="s" status={request.status} />],
          ["Created", stampFull(request.createdAt || null)],
        ]}
      />
      {request.description ? (
        <>
          <h3 className="mt-4 text-[15px] font-bold text-ink">
            Request details
          </h3>
          <Note tone="info" title={request.description} className="mt-2" />
        </>
      ) : null}
      {writable ? (
        <div className="mt-4 flex flex-col gap-3">
          <FormAlert error={update.error} />
          <Field
            label="Update"
            htmlFor="request-update"
            required
            error={fieldError(update.error, "body")}
          >
            <textarea
              id="request-update"
              rows={2}
              required
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Add an update"
              className={cn(fieldClasses, "h-auto py-2")}
            />
          </Field>
          {statuses.length > 0 ? (
            <Field label="New status (optional)" htmlFor="request-status">
              <select
                id="request-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={fieldClasses}
              >
                <option value="">Keep current status</option>
                {statuses.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>
      ) : null}
    </DeskDialog>
  );
}

export function PaymentDetailsModal({
  stay,
  entry,
  currency,
  onClose,
}: {
  stay: StayDetails;
  entry: LedgerEntry;
  currency: string;
  onClose: () => void;
}) {
  const Word = useWord();
  return (
    <DeskDialog
      title="Payment details"
      subtitle={`${humanize(entry.type)} · ${stay.reservation.reference}`}
      onClose={onClose}
      size="md"
      footer={
        <button type="button" onClick={onClose} className={primaryAction}>
          Close
        </button>
      }
    >
      <StayBox
        guest={stay.reservation.leadGuestName}
        reference={stay.reservation.reference}
        line={stayLineOf(stay, Word)}
      />
      <Facts
        className="mt-3"
        rows={[
          ["Type", humanize(entry.type)],
          ["Amount", money(entry.amount, currency)],
          ["Method", entry.method ? humanize(entry.method) : "—"],
          ["Transaction reference", entry.reference ?? "—"],
          ["Description", entry.description ?? "—"],
          ["Due date", entry.dueDate ?? "—"],
          ["Recorded by", entry.recordedByName || "—"],
          ["Recorded at", stampFull(entry.recordedAt)],
        ]}
      />
      <Note tone="info" title="Recorded entry" className="mt-3">
        Ledger entries are never rewritten. A correction is recorded as a new
        entry.
      </Note>
    </DeskDialog>
  );
}
