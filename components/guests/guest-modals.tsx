"use client";

import { useState } from "react";
import {
  GuestCandidateList,
  useGuestCandidates,
} from "@/components/guests/select-guest-modal";
import {
  formatBookedRange,
  formatGuestDateTime,
} from "@/components/guests/guests-ui";
import {
  useAddGuestNote,
  useCorrectAssociation,
  useCorrectGuest,
  useCorrectGuestNote,
  useGuestNotes,
} from "@/components/guests/use-guests";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Modal, ModalButton } from "@/components/ui/modal";
import { PageSpinner } from "@/components/ui/page-spinner";
import { PhoneNumberInput } from "@/components/settings/phone-number-input";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import type {
  GuestBooking,
  GuestCorrection,
  GuestNote,
  GuestProfile,
} from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";

const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

const textareaClasses =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-ink-placeholder focus:border-brand-500";

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";

function guestLine(guest: GuestProfile) {
  return [guest.fullName, guest.reference].filter(Boolean).join(" · ");
}

type NotesMode =
  { kind: "list" } | { kind: "add" } | { kind: "correct"; note: GuestNote };

export function GuestNotesModal({
  guest,
  onClose,
}: {
  guest: GuestProfile;
  onClose: () => void;
}) {
  const { can } = useWorkspace();
  const writable = can("guestservice.write");
  const [includeCorrected, setIncludeCorrected] = useState(false);
  const notes = useGuestNotes(guest.id, includeCorrected);
  const [mode, setMode] = useState<NotesMode>({ kind: "list" });
  const [saved, setSaved] = useState(false);

  const done = () => {
    setSaved(true);
    setMode({ kind: "list" });
  };

  if (mode.kind === "add") {
    return (
      <AddNoteForm
        guest={guest}
        onClose={onClose}
        onCancel={() => setMode({ kind: "list" })}
        onSaved={done}
      />
    );
  }

  if (mode.kind === "correct") {
    return (
      <CorrectNoteForm
        guest={guest}
        note={mode.note}
        onClose={onClose}
        onCancel={() => setMode({ kind: "list" })}
        onSaved={done}
      />
    );
  }

  return (
    <Modal
      onClose={onClose}
      title="Internal guest notes"
      description={guestLine(guest)}
      size="md"
    >
      <div className="space-y-4">
        {saved ? (
          <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-[12px] leading-5 text-green-800">
            Note saved. Available to authorized staff at this property only.
          </div>
        ) : null}

        <label className="flex items-center gap-2 text-[13px] text-ink">
          <Checkbox
            checked={includeCorrected}
            onChange={(event) => setIncludeCorrected(event.target.checked)}
          />
          Show corrected notes
        </label>

        {notes.isError ? (
          <LoadError
            error={notes.error}
            onRetry={() => notes.refetch()}
            retrying={notes.isFetching}
            className="py-6"
          />
        ) : notes.isPending ? (
          <PageSpinner />
        ) : notes.data.items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-[13px] text-ink-muted">
            No internal notes yet.
          </p>
        ) : (
          <ul className="max-h-[360px] space-y-3 overflow-y-auto">
            {notes.data.items.map((note) => (
              <li
                key={note.id}
                className="rounded-lg border border-line bg-canvas/40 px-3 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p
                    className={
                      note.corrected
                        ? "text-[13px] leading-5 text-ink-muted line-through"
                        : "text-[13px] leading-5 text-ink"
                    }
                  >
                    {note.body}
                  </p>
                  {note.corrected ? (
                    <span className="shrink-0 rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                      Corrected
                    </span>
                  ) : writable ? (
                    <button
                      type="button"
                      onClick={() => setMode({ kind: "correct", note })}
                      className="shrink-0 text-[12px] font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Correct
                    </button>
                  ) : null}
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">
                  {[
                    note.author,
                    note.authorRole ? humanize(note.authorRole) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  {note.createdAt
                    ? ` | ${formatGuestDateTime(note.createdAt)}`
                    : ""}
                </p>
                {note.corrected && note.correctionReason ? (
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Correction reason: {note.correctionReason}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        <div className="flex justify-end gap-2">
          {writable ? (
            <ModalButton
              tone="secondary"
              onClick={() => {
                setSaved(false);
                setMode({ kind: "add" });
              }}
            >
              Add note
            </ModalButton>
          ) : null}
          <ModalButton onClick={onClose}>Done</ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function AddNoteForm({
  guest,
  onClose,
  onCancel,
  onSaved,
}: {
  guest: GuestProfile;
  onClose: () => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [body, setBody] = useState("");
  const add = useAddGuestNote(guest.id);

  return (
    <Modal
      onClose={onClose}
      title="Add internal guest note"
      description={guestLine(guest)}
      size="md"
      busy={add.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={add.error} />
        <label className="block">
          <span className={labelClasses}>Note *</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            required
            placeholder="Internal property note"
            className={textareaClasses}
          />
          <FieldError
            id="note-body-error"
            message={fieldError(add.error, "body")}
          />
        </label>
        <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
          Keep notes factual and relevant. Visible only to authorized staff at
          this property; notes do not create service requests, notify guests or
          assign rooms.
        </div>
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onCancel}
            disabled={add.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() =>
              add.mutate({ body: body.trim() }, { onSuccess: onSaved })
            }
            pending={add.isPending}
            disabled={!body.trim()}
          >
            Save note
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function CorrectNoteForm({
  guest,
  note,
  onClose,
  onCancel,
  onSaved,
}: {
  guest: GuestProfile;
  note: GuestNote;
  onClose: () => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [body, setBody] = useState(note.body);
  const [reason, setReason] = useState("");
  const correct = useCorrectGuestNote();

  return (
    <Modal
      onClose={onClose}
      title="Correct internal note"
      description={guestLine(guest)}
      size="md"
      busy={correct.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={correct.error} />
        <label className="block">
          <span className={labelClasses}>Corrected note *</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            required
            className={textareaClasses}
          />
          <FieldError
            id="note-correct-body-error"
            message={fieldError(correct.error, "body")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Reason for correction *</span>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            className={fieldClasses}
          />
          <FieldError
            id="note-correct-reason-error"
            message={fieldError(correct.error, "reason")}
          />
        </label>
        <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
          The original note stays readable as a corrected note.
        </div>
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onCancel}
            disabled={correct.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() =>
              correct.mutate(
                { noteId: note.id, body: body.trim(), reason: reason.trim() },
                { onSuccess: onSaved },
              )
            }
            pending={correct.isPending}
            disabled={!body.trim() || !reason.trim()}
          >
            Save correction
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

export function EditContactModal({
  guest,
  onClose,
}: {
  guest: GuestProfile;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState(guest.fullName);
  const [email, setEmail] = useState(guest.email ?? "");
  const [phone, setPhone] = useState(guest.phone ?? "");
  const [reason, setReason] = useState("");
  const correct = useCorrectGuest(guest.id);

  const changes: Omit<GuestCorrection, "reason"> = {};
  if (fullName.trim() !== guest.fullName) changes.fullName = fullName.trim();
  if (email.trim() !== (guest.email ?? "")) changes.email = email.trim();
  if (phone.trim() !== (guest.phone ?? "")) changes.phone = phone.trim();
  const changed = Object.keys(changes).length > 0;

  return (
    <Modal
      onClose={onClose}
      title="Edit contact details"
      description={guestLine(guest)}
      size="md"
      busy={correct.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={correct.error} />
        <label className="block">
          <span className={labelClasses}>Full name</span>
          <input
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className={fieldClasses}
          />
          <FieldError
            id="guest-name-error"
            message={fieldError(correct.error, "fullName")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Email address</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={fieldClasses}
          />
          <FieldError
            id="guest-email-error"
            message={fieldError(correct.error, "email")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Phone number</span>
          <PhoneNumberInput value={phone} onChange={setPhone} />
          <FieldError
            id="guest-phone-error"
            message={fieldError(correct.error, "phone")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Reason for change *</span>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            className={fieldClasses}
          />
          <FieldError
            id="guest-reason-error"
            message={fieldError(correct.error, "reason")}
          />
        </label>
        <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
          Applies to the permitted local guest record. Current contact details
          may be used in future bookings. Existing reservation and stay history
          remains intact.
        </div>
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onClose}
            disabled={correct.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() =>
              correct.mutate(
                { ...changes, reason: reason.trim() },
                { onSuccess: onClose },
              )
            }
            pending={correct.isPending}
            disabled={!changed || !reason.trim()}
          >
            Save contact
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

export function CorrectAssociationModal({
  guest,
  booking,
  onClose,
}: {
  guest: GuestProfile;
  booking: GuestBooking;
  onClose: () => void;
}) {
  const search = useGuestCandidates("", guest.id);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const selectedId = search.matches.some((item) => item.id === pickedId)
    ? pickedId
    : null;
  const [reason, setReason] = useState("");
  const correct = useCorrectAssociation();

  return (
    <Modal
      onClose={onClose}
      title="Correct linked guest"
      description={[
        booking.reference,
        formatBookedRange(booking.checkInDate, booking.checkOutDate),
        humanize(booking.role),
      ]
        .filter(Boolean)
        .join(" · ")}
      size="md"
      busy={correct.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={correct.error} />
        <p className="text-[13px] text-ink">
          Currently linked to{" "}
          <span className="font-semibold">{guestLine(guest)}</span>
        </p>
        <GuestCandidateList
          search={search}
          selectedId={selectedId}
          onSelect={(candidate) => setPickedId(candidate.id)}
        />
        <FieldError
          id="association-guest-error"
          message={fieldError(correct.error, "guestProfileId")}
        />
        <label className="block">
          <span className={labelClasses}>Reason for correction *</span>
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            className={fieldClasses}
          />
          <FieldError
            id="association-reason-error"
            message={fieldError(correct.error, "reason")}
          />
        </label>
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onClose}
            disabled={correct.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() => {
              if (!selectedId || !booking.associationId) return;
              correct.mutate(
                {
                  associationId: booking.associationId,
                  guestProfileId: selectedId,
                  reason: reason.trim(),
                },
                { onSuccess: onClose },
              );
            }}
            pending={correct.isPending}
            disabled={!selectedId || !reason.trim()}
          >
            Save correction
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
