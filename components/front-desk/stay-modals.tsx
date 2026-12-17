"use client";

import { useState, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { naira } from "@/lib/data/front-desk";
import {
  remainingRooms,
  requestTypes,
  shortStamp,
  stampFull,
  type Departure,
  type GuestRequest,
  type StayPayment,
} from "@/lib/data/front-desk-departures";
import {
  createGuestRequest,
  updateGuestDetails,
} from "@/lib/front-desk/departures-store";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./arrival-readiness";
import {
  DeskDialog,
  fieldClasses,
  primaryAction,
  secondaryAction,
} from "./front-desk-parts";
import { Facts, Note, RequestPill, StayBox } from "./stay-parts";

function Field({
  label,
  htmlFor,
  required = false,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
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
    </div>
  );
}

export function EditGuestDetailsModal({
  date,
  today,
  stay,
  onClose,
}: {
  date: string;
  today: string;
  stay: Departure;
  onClose: () => void;
}) {
  const [name, setName] = useState(stay.guest);
  const [email, setEmail] = useState(stay.email);
  const [phone, setPhone] = useState(stay.phone);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const digits = phone.replace(/\D/g, "");
  const phoneInvalid = digits.length > 0 && digits.length < 11;
  const valid = name.trim() !== "" && !phoneInvalid;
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
            disabled={!valid || busy}
            aria-busy={busy || undefined}
            onClick={() => {
              setBusy(true);
              setTimeout(() => {
                updateGuestDetails(date, today, stay.reference, {
                  name: name.trim(),
                  email: email.trim(),
                  phone: digits,
                });
                setBusy(false);
                onClose();
              }, 700);
            }}
            className={cn(primaryAction, "min-w-[120px]")}
          >
            {busy ? <Spinner /> : "Save changes"}
          </button>
        </>
      }
    >
      <StayBox stay={stay} />
      <div className="mt-4 flex flex-col gap-3">
        <Field label="Full name" htmlFor="guest-name" required>
          <input
            id="guest-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter full name"
            className={fieldClasses}
          />
        </Field>
        <Field label="Email address" htmlFor="guest-email">
          <input
            id="guest-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter email address"
            className={fieldClasses}
          />
        </Field>
        <Field label="Phone number" htmlFor="guest-phone">
          <input
            id="guest-phone"
            type="number"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Enter phone number"
            aria-invalid={phoneInvalid || undefined}
            className={cn(fieldClasses, phoneInvalid && "border-danger")}
          />
        </Field>
        {phoneInvalid ? null : (
          <Field
            label="Reason for correction (optional)"
            htmlFor="guest-reason"
          >
            <textarea
              id="guest-reason"
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Add a reason"
              className={cn(fieldClasses, "h-auto py-2")}
            />
          </Field>
        )}
      </div>
      {phoneInvalid ? (
        <>
          <Note
            tone="danger"
            title="Enter a valid phone number"
            className="mt-4"
          >
            Include the country code and complete phone number.
          </Note>
          <Note tone="info" title="No changes made" className="mt-3">
            Correct the field before saving.
          </Note>
        </>
      ) : (
        <Note tone="info" title="Existing stay unchanged" className="mt-4">
          This corrects the shared reservation contact record (including name
          spelling) only. It does not replace the verified staying guest, alter
          the room, guest count or Marketplace account.
        </Note>
      )}
    </DeskDialog>
  );
}

export function RecordRequestModal({
  date,
  today,
  stay,
  onClose,
}: {
  date: string;
  today: string;
  stay: Departure;
  onClose: () => void;
}) {
  const rooms = remainingRooms(stay);
  const [type, setType] = useState("");
  const [room, setRoom] = useState(rooms[0]?.number ?? "");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const valid =
    type !== "" && room !== "" && title.trim() !== "" && details.trim() !== "";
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
            onClick={() => {
              setBusy(true);
              setTimeout(() => {
                createGuestRequest(date, today, stay.reference, {
                  type,
                  room,
                  title: title.trim(),
                  details: details.trim(),
                });
                setBusy(false);
                onClose();
              }, 700);
            }}
            className={cn(primaryAction, "min-w-[130px]")}
          >
            {busy ? <Spinner /> : "Create request"}
          </button>
        </>
      }
    >
      <StayBox stay={stay} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Request type" htmlFor="request-type" required>
          <select
            id="request-type"
            value={type}
            onChange={(event) => setType(event.target.value)}
            className={cn(fieldClasses, type === "" && "text-ink-placeholder")}
          >
            <option value="">Select request type</option>
            {requestTypes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Room" htmlFor="request-room" required>
          {rooms.length > 1 ? (
            <select
              id="request-room"
              value={room}
              onChange={(event) => setRoom(event.target.value)}
              className={fieldClasses}
            >
              {rooms.map((item) => (
                <option key={item.id} value={item.number}>
                  Room {item.number}
                </option>
              ))}
            </select>
          ) : (
            <span className="relative block">
              <input
                id="request-room"
                value={room ? `Room ${room}` : ""}
                disabled
                className={cn(fieldClasses, "pr-9")}
              />
              <Lock
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
          )}
        </Field>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <Field label="Request title" htmlFor="request-title" required>
          <input
            id="request-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter request title"
            className={fieldClasses}
          />
        </Field>
        <Field label="Request details" htmlFor="request-details" required>
          <textarea
            id="request-details"
            rows={2}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Add request details"
            className={cn(fieldClasses, "h-auto py-2")}
          />
        </Field>
      </div>
      <Note tone="info" title="Shared request record" className="mt-4">
        The request appears in Guest Services. Recording it does not complete it
        or create a room-cleaning task. Additional charges, if applicable,
        follow the existing policy and Finance workflow.
      </Note>
    </DeskDialog>
  );
}

export function RequestDetailsModal({
  stay,
  request,
  onClose,
}: {
  stay: Departure;
  request: GuestRequest;
  onClose: () => void;
}) {
  return (
    <DeskDialog
      title="Guest request details"
      subtitle={`${request.id} · ${stay.reference}`}
      onClose={onClose}
      size="md"
      footer={
        <button type="button" onClick={onClose} className={primaryAction}>
          Back to requests
        </button>
      }
    >
      <StayBox stay={stay} />
      <Facts
        className="mt-3"
        rows={[
          ["Request", request.title],
          ["Department", request.department],
          ["Status", <RequestPill key="s" status={request.status} />],
          ["Created", stampFull(request.createdAt)],
          ["Recorded by", request.by],
        ]}
      />
      <h3 className="mt-4 text-[15px] font-bold text-ink">Request details</h3>
      <Note tone="info" title={request.details} className="mt-2">
        The same request is visible from Front Desk. Its operational status is
        managed by Guest Services under role permissions.
      </Note>
    </DeskDialog>
  );
}

export function PaymentDetailsModal({
  stay,
  payment,
  onClose,
}: {
  stay: Departure;
  payment: StayPayment;
  onClose: () => void;
}) {
  return (
    <DeskDialog
      title="Payment details"
      subtitle={`${payment.id} · ${stay.reference}`}
      onClose={onClose}
      size="md"
      footer={
        <button type="button" onClick={onClose} className={primaryAction}>
          Close
        </button>
      }
    >
      <StayBox stay={stay} />
      <Facts
        className="mt-3"
        rows={[
          ["Amount received", naira(payment.amount)],
          ["Method", payment.method],
          ["Transaction reference", payment.reference],
          ["Recorded by", payment.by],
          ["Recorded at", stampFull(payment.at)],
        ]}
      />
      <Note tone="info" title="Recorded payment" className="mt-3">
        This payment is part of the shared reservation payment history.
      </Note>
    </DeskDialog>
  );
}

export function RoomChangeHistoryModal({
  stay,
  onClose,
}: {
  stay: Departure;
  onClose: () => void;
}) {
  const changes = stay.activity.filter(
    (item) =>
      item.text.startsWith("Room changed") || item.text.includes("reassigned"),
  );
  return (
    <DeskDialog
      title="Room change history"
      subtitle={`${stay.stayingGuest} · ${stay.reference}`}
      onClose={onClose}
      size="md"
      footer={
        <button type="button" onClick={onClose} className={primaryAction}>
          Close
        </button>
      }
    >
      {changes.length === 0 ? (
        <Note tone="info" title="No room changes recorded">
          This stay has kept its original room assignment.
        </Note>
      ) : (
        <Facts
          rows={changes.map((item) => [
            shortStamp(item.at),
            `${item.text} · ${item.by}`,
          ])}
        />
      )}
    </DeskDialog>
  );
}
