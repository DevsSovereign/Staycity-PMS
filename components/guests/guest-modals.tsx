"use client";

import { useState } from "react";
import Link from "next/link";
import { Modal, ModalButton } from "@/components/ui/modal";
import {
  addGuestNote,
  updateGuestContact,
  type PropertyGuest,
} from "@/lib/data/guests";
import { formatGuestDateTime } from "@/lib/data/guests";

const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";

export function GuestNotesModal({
  propertyId,
  guest,
  onClose,
}: {
  propertyId: string;
  guest: PropertyGuest;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"list" | "add">(
    guest.notes.length === 0 ? "add" : "list",
  );
  const [body, setBody] = useState("");
  const [saved, setSaved] = useState(false);
  const [notes, setNotes] = useState(guest.notes);

  const saveNote = () => {
    if (!body.trim()) return;
    const note = addGuestNote(propertyId, guest.id, body);
    setNotes((current) => [note, ...current]);
    setBody("");
    setSaved(true);
    setMode("list");
  };

  return (
    <Modal
      onClose={onClose}
      title={mode === "add" ? "Add internal guest note" : "Internal guest notes"}
      description={`${guest.fullName} · ${guest.reference}`}
      size="md"
    >
      {mode === "add" ? (
        <div className="space-y-4">
          <label className="block">
            <span className={labelClasses}>Note *</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={4}
              placeholder="Internal property note"
              className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-ink-placeholder focus:border-brand-500"
            />
          </label>
          <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
            Keep notes factual and relevant. Visible only to authorized staff at
            this property; notes do not create service requests, notify guests
            or assign rooms.
          </div>
          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={onClose}>
              Cancel
            </ModalButton>
            <ModalButton onClick={saveNote} disabled={!body.trim()}>
              Save note
            </ModalButton>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {saved ? (
            <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-[12px] leading-5 text-green-800">
              Note saved. Available to authorized staff at this property only.
            </div>
          ) : null}

          {notes.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-[13px] text-ink-muted">
              No internal notes yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-lg border border-line bg-canvas/40 px-3 py-3"
                >
                  <p className="text-[13px] leading-5 text-ink">{note.body}</p>
                  <p className="mt-2 text-[11px] text-ink-muted">
                    {note.author} · {note.role} |{" "}
                    {formatGuestDateTime(note.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={() => setMode("add")}>
              Add note
            </ModalButton>
            <ModalButton onClick={onClose}>Done</ModalButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function EditContactModal({
  propertyId,
  guest,
  onClose,
}: {
  propertyId: string;
  guest: PropertyGuest;
  onClose: () => void;
}) {
  if (guest.contactOrigin === "marketplace") {
    const linked =
      guest.currentStay?.reservationReference ??
      guest.reservations[0]?.reference ??
      null;

    return (
      <Modal
        onClose={onClose}
        title="Marketplace guest contact"
        description={`${guest.fullName} · ${guest.reference}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
            StayCity account details are managed by the guest. Property staff
            cannot change a Marketplace account or booking owner. For permitted
            local booking contact correction, open the relevant reservation.
          </div>
          {linked ? (
            <p className="text-[13px] text-ink">
              Linked reservation:{" "}
              <span className="font-semibold">{linked}</span> · Marketplace
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={onClose}>
              Close
            </ModalButton>
            {linked ? (
              <Link
                href={`/properties/${propertyId}/reservations/${linked}`}
                className="inline-flex h-10 min-w-[104px] items-center justify-center rounded-lg bg-brand-500 px-4 text-[13px] font-semibold text-white hover:bg-brand-600"
              >
                View reservation
              </Link>
            ) : null}
          </div>
        </div>
      </Modal>
    );
  }

  const [fullName, setFullName] = useState(guest.fullName);
  const [email, setEmail] = useState(guest.email ?? "");
  const [phone, setPhone] = useState(guest.phone ?? "");
  const [pending, setPending] = useState(false);
  const [unverified, setUnverified] = useState(false);

  const save = () => {
    setPending(true);
    window.setTimeout(() => {
      updateGuestContact(propertyId, guest.id, { fullName, email, phone });
      setPending(false);
      // Demo the “result not yet verified” recovery state once in a while
      // when email was emptied; otherwise close after a successful save.
      if (!email.trim()) {
        setUnverified(true);
        return;
      }
      onClose();
    }, 450);
  };

  if (unverified) {
    return (
      <Modal
        onClose={onClose}
        title="We couldn’t confirm the update"
        description="Check whether the guest contact update was completed before trying again."
        size="md"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
            <p className="text-[13px] font-semibold text-amber-900">
              Result not yet verified.
            </p>
            <p className="mt-1 text-[12px] leading-5 text-amber-800">
              Guest {guest.reference} · Edit contact details. Your entered
              details are preserved while we check the saved result.
            </p>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-ink">
              What happens next?
            </p>
            <p className="mt-1 text-[12px] leading-5 text-ink-muted">
              Check status to retrieve the actual outcome. Do not submit another
              change until the existing operation is resolved.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <ModalButton tone="secondary" onClick={onClose}>
              Close
            </ModalButton>
            <ModalButton
              onClick={() => {
                updateGuestContact(propertyId, guest.id, {
                  fullName,
                  email,
                  phone,
                });
                onClose();
              }}
            >
              Check status
            </ModalButton>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={onClose}
      title="Edit contact details"
      description={`Guest ${guest.reference} · ${guest.fullName}`}
      size="md"
      busy={pending}
    >
      <div className="space-y-4">
        <label className="block">
          <span className={labelClasses}>Full name</span>
          <input
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className={fieldClasses}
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
        </label>
        <label className="block">
          <span className={labelClasses}>Phone number</span>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={fieldClasses}
          />
        </label>
        <div className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2.5 text-[12px] leading-5 text-brand-800">
          Applies to the permitted local guest record. Current contact details
          may be used in future bookings. Existing reservation and stay history
          remains intact.
        </div>
        <div className="flex justify-end gap-2">
          <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </ModalButton>
          <ModalButton
            onClick={save}
            pending={pending}
            disabled={!fullName.trim()}
          >
            Save contact
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
