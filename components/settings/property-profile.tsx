"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BedDouble } from "lucide-react";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { usePublication } from "@/lib/dashboard/publication-store";
import type { Property } from "@/lib/data/properties";
import type { PropertyProfile as Profile } from "@/lib/data/property-profile";
import {
  saveContactDetails,
  useContactDetails,
  type ChangeRow,
  type ContactDetails,
} from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import {
  CardHeading,
  FormActions,
  IconCircle,
  Notice,
  Pill,
  ReadOnlyField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
  fieldInput,
  fieldLabel,
} from "./settings-parts";

function VerifiedModal({
  property,
  profile,
  onClose,
}: {
  property: Property;
  profile: Profile;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Verified property details"
      description="Some property details require reverification before they can change."
      onClose={onClose}
      size="lg"
    >
      <SettingRows
        className="mt-0"
        rows={[
          { label: "Property ID", value: property.code },
          { label: "Property type", value: property.type },
          { label: "Verified address", value: profile.address },
          { label: "Legal identity", value: profile.legalIdentity },
          {
            label: "Verification status",
            value: <Pill tone="green">Verified</Pill>,
          },
        ]}
      />
      <Notice title="Need to correct these details?" className="mt-4 mb-8">
        Use the existing property-change route with StayCity. A standard profile
        edit cannot change the verified property.
      </Notice>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Close
        </ModalButton>
        <Link
          href={`/properties/${property.id}/help`}
          className={cn(
            "inline-flex h-10 min-w-[104px] items-center justify-center rounded-lg bg-brand-500 px-4 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
            focusRing,
          )}
        >
          View change route
        </Link>
      </ModalFooter>
    </Modal>
  );
}

const fields: { key: keyof ContactDetails; label: string }[] = [
  { key: "displayName", label: "Property display name" },
  { key: "phone", label: "Reception phone" },
  { key: "email", label: "Property contact email" },
];

export function PropertyProfile({
  property,
  profile,
}: {
  property: Property;
  profile: Profile;
}) {
  const contact = useContactDetails(property.id, profile);
  const { finalChecks } = usePublication(property.id);
  const published = property.isPublished || finalChecks === "passed";
  const [draft, setDraft] = useState<ContactDetails | null>(null);
  const [saved, setSaved] = useState(false);
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const editing = draft !== null;
  const values = draft ?? contact;

  const changes: ChangeRow[] = draft
    ? fields
        .filter((field) => draft[field.key].trim() !== contact[field.key])
        .map((field) => ({
          setting: field.label,
          before: contact[field.key],
          after: draft[field.key].trim(),
        }))
    : [];
  const invalid =
    !!draft &&
    (!draft.displayName.trim() || !draft.phone.trim() || !draft.email.trim());

  const update = (key: keyof ContactDetails, value: string) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));

  const save = () =>
    startTransition(async () => {
      if (!draft) return;
      await wait(900);
      saveContactDetails(
        property.id,
        {
          displayName: draft.displayName.trim(),
          phone: draft.phone.trim(),
          email: draft.email.trim(),
        },
        changes,
      );
      setDraft(null);
      setSaved(true);
    });

  return (
    <SettingsPage
      propertyId={property.id}
      crumb="Property profile"
      title="Property profile"
      description="Manage the current property profile and authorised contact details."
      action={
        editing ? null : (
          <button
            type="button"
            onClick={() => {
              setSaved(false);
              setDraft({
                displayName: contact.displayName,
                phone: contact.phone,
                email: contact.email,
              });
            }}
            className={cn(primaryButton, "h-10 px-6 text-[13px]")}
          >
            Edit profile
          </button>
        )
      }
    >
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <SettingsCard className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <IconCircle icon={BedDouble} />
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-ink">
                  {contact.displayName}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {property.type} · {profile.location}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Property ID: {property.code}
                </p>
              </div>
            </div>
            <Pill tone={published ? "green" : "gray"}>
              {published ? "Published" : "Unpublished"}
            </Pill>
          </SettingsCard>

          <SettingsCard>
            <CardHeading
              title="Property details"
              description="Routine display-name and content changes follow existing listing governance."
            />
            <div className="mt-3 grid gap-x-3 gap-y-4 sm:grid-cols-2">
              {fields.map((field) => (
                <label
                  key={field.key}
                  className={cn(
                    "block",
                    field.key === "displayName" && "sm:col-span-2",
                  )}
                >
                  <span className={fieldLabel}>{field.label}</span>
                  <input
                    type={
                      field.key === "phone"
                        ? "number"
                        : field.key === "email"
                          ? "email"
                          : "text"
                    }
                    value={values[field.key]}
                    disabled={!editing || pending}
                    onChange={(event) => update(field.key, event.target.value)}
                    className={cn(
                      fieldInput,
                      "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                    )}
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              Operational contact information is not your sign-in identity or a
              new direct guest messaging channel.
            </p>
            <SettingsLink
              href={`/properties/${property.id}/rooms`}
              className="mt-4"
            >
              Manage listing content
            </SettingsLink>
          </SettingsCard>
        </div>

        <SettingsCard>
          <CardHeading
            title="Verified property details"
            description="Controlled fields cannot be changed through an ordinary profile edit."
          />
          <div className="mt-3 flex flex-col gap-4">
            <ReadOnlyField label="Property type" value={property.type} />
            <ReadOnlyField label="Verified location" value={profile.location} />
            <ReadOnlyField
              label="Timezone / currency"
              value={`${profile.timezone} · ${profile.currency}`}
            />
          </div>
          <button
            type="button"
            onClick={() => setVerifiedOpen(true)}
            className={cn(
              "mt-5 inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
              focusRing,
            )}
          >
            View verified address and identity
            <span aria-hidden="true">›</span>
          </button>
          <p className="mt-3 text-xs text-ink-muted">
            Request reverification through the existing property-change path for
            identity or location changes.
          </p>
        </SettingsCard>
      </div>

      {saved ? (
        <Notice tone="success" title="Changes saved" className="mt-3">
          The current property contact has been updated. The previous value
          remains in activity history.
        </Notice>
      ) : (
        <Notice title="One property record" className="mt-3">
          Routine eligible edits are shared with the relevant property record.
          Verified identity, ownership, map location and payout account remain
          protected.
        </Notice>
      )}

      {editing ? (
        <FormActions
          submitLabel="Save changes"
          onCancel={() => setDraft(null)}
          onSubmit={save}
          pending={pending}
          disabled={invalid || changes.length === 0}
        />
      ) : (
        <SettingsLink
          href={`/properties/${property.id}/settings/history?from=profile`}
          className="mt-6"
        >
          View settings change history
        </SettingsLink>
      )}

      {verifiedOpen ? (
        <VerifiedModal
          property={property}
          profile={profile}
          onClose={() => setVerifiedOpen(false)}
        />
      ) : null}
    </SettingsPage>
  );
}
