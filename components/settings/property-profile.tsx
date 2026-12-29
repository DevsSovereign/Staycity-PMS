"use client";

import { useState } from "react";
import Link from "next/link";
import { BedDouble } from "lucide-react";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import {
  settingsApi,
  settingsKeys,
  type PropertySettings,
  type PropertySettingsUpdate,
} from "@/lib/api/settings";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import { PhoneNumberInput } from "./phone-number-input";
import { SaveFlowModals, useSettingsSave } from "./save-flow";
import {
  CardHeading,
  FormActions,
  IconCircle,
  Notice,
  Pill,
  QueryState,
  ReadOnlyField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
  fieldInput,
  fieldLabel,
  useSettingsBase,
  type ChangeRow,
} from "./settings-parts";
import { usePropertySettings } from "./stay-policies";
import { SubscriptionNotice } from "./subscription-notice";

type ContactKey =
  | "displayDescription"
  | "receptionPhone"
  | "receptionEmail"
  | "operationalContactName"
  | "operationalContactRole";

type ContactDraft = Record<ContactKey, string>;

const fields: {
  key: ContactKey;
  label: string;
  type: string;
  wide?: boolean;
}[] = [
  {
    key: "displayDescription",
    label: "Display description",
    type: "textarea",
    wide: true,
  },
  { key: "receptionPhone", label: "Reception phone", type: "phone" },
  { key: "receptionEmail", label: "Reception email", type: "email" },
  {
    key: "operationalContactName",
    label: "Operational contact name",
    type: "text",
  },
  {
    key: "operationalContactRole",
    label: "Operational contact role",
    type: "text",
  },
];

const reviewDescription =
  "Confirm the values before saving. The current operational contact is updated for this property.";

function VerifiedModal({
  settings,
  onClose,
}: {
  settings: PropertySettings;
  onClose: () => void;
}) {
  const { property, routeKey } = useWorkspace();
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
          { label: "Property ID", value: property.reference },
          { label: "Property type", value: humanize(property.propertyKind) },
          {
            label: "Verified address",
            value: settings.address ?? property.location,
          },
          ...(settings.legalIdentity
            ? [{ label: "Legal identity", value: settings.legalIdentity }]
            : []),
          ...(settings.verificationStatus
            ? [
                {
                  label: "Verification status",
                  value: (
                    <Pill tone="green">
                      {humanize(settings.verificationStatus)}
                    </Pill>
                  ),
                },
              ]
            : []),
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
          href={`/properties/${routeKey}/help`}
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

export function PropertyProfile() {
  const settingsQuery = usePropertySettings();
  if (!settingsQuery.data) {
    return (
      <SettingsPage
        crumb="Property profile"
        title="Property profile"
        description="Manage the current property profile and authorised contact details."
      >
        <QueryState query={settingsQuery} />
      </SettingsPage>
    );
  }
  return <ProfileContent settings={settingsQuery.data} />;
}

function ProfileContent({ settings }: { settings: PropertySettings }) {
  const { propertyId, routeKey, property, can } = useWorkspace();
  const base = useSettingsBase();
  const published = property.publicationStatus === "PUBLISHED";
  const [draft, setDraft] = useState<ContactDraft | null>(null);
  const [saved, setSaved] = useState(false);
  const [verifiedOpen, setVerifiedOpen] = useState(false);
  const flow = useSettingsSave<PropertySettingsUpdate>({
    save: (payload) => settingsApi.updateProperty(propertyId, payload),
    invalidate: [
      settingsKeys.property(propertyId),
      settingsKeys.historyAll(propertyId),
    ],
    onSaved: () => {
      setDraft(null);
      setSaved(true);
    },
  });
  const editing = draft !== null;
  const values: ContactDraft = draft ?? settings;
  const error = flow.mutation.error;

  const body: PropertySettingsUpdate = {};
  const changes: ChangeRow[] = [];
  if (draft) {
    for (const field of fields) {
      const after = draft[field.key].trim();
      if (after === settings[field.key]) continue;
      body[field.key] = after;
      changes.push({
        setting: field.label,
        before: settings[field.key] || "—",
        after: after || "—",
      });
    }
  }

  const update = (key: ContactKey, value: string) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));

  return (
    <SettingsPage
      crumb="Property profile"
      title="Property profile"
      description="Manage the current property profile and authorised contact details."
      action={
        editing || !can("setup.write") ? null : (
          <button
            type="button"
            onClick={() => {
              setSaved(false);
              setDraft({
                displayDescription: settings.displayDescription,
                receptionPhone: settings.receptionPhone,
                receptionEmail: settings.receptionEmail,
                operationalContactName: settings.operationalContactName,
                operationalContactRole: settings.operationalContactRole,
              });
            }}
            className={cn(primaryButton, "h-10 px-6 text-[13px]")}
          >
            Edit profile
          </button>
        )
      }
    >
      <SubscriptionNotice className="mt-4" />

      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <SettingsCard className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <IconCircle icon={BedDouble} />
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-ink">{property.name}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {humanize(property.propertyKind)} · {property.location}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Property ID: {property.reference}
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
              description="Routine display and contact changes follow existing listing governance."
            />
            <div className="mt-3 grid gap-x-3 gap-y-4 sm:grid-cols-2">
              {fields.map((field) => (
                <label
                  key={field.key}
                  className={cn("block", field.wide && "sm:col-span-2")}
                >
                  <span className={fieldLabel}>{field.label}</span>
                  {field.type === "phone" ? (
                    <PhoneNumberInput
                      value={values[field.key]}
                      disabled={!editing || flow.mutation.isPending}
                      onChange={(value) => update(field.key, value)}
                    />
                  ) : field.type === "textarea" ? (
                    <textarea
                      value={values[field.key]}
                      rows={3}
                      disabled={!editing || flow.mutation.isPending}
                      onChange={(event) =>
                        update(field.key, event.target.value)
                      }
                      className={cn(fieldInput, "h-auto resize-none py-2.5")}
                    />
                  ) : (
                    <input
                      type={field.type}
                      value={values[field.key]}
                      disabled={!editing || flow.mutation.isPending}
                      onChange={(event) =>
                        update(field.key, event.target.value)
                      }
                      className={cn(
                        fieldInput,
                        "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                      )}
                    />
                  )}
                  {fieldError(error, field.key) ? (
                    <span
                      role="alert"
                      className="mt-1.5 block text-xs font-medium text-danger"
                    >
                      {fieldError(error, field.key)}
                    </span>
                  ) : null}
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              Operational contact information is not your sign-in identity or a
              new direct guest messaging channel.
            </p>
            {can("inventory.read") ? (
              <SettingsLink
                href={`/properties/${routeKey}/rooms`}
                className="mt-4"
              >
                Manage listing content
              </SettingsLink>
            ) : null}
          </SettingsCard>
        </div>

        <SettingsCard>
          <CardHeading
            title="Verified property details"
            description="Controlled fields cannot be changed through an ordinary profile edit."
          />
          <div className="mt-3 flex flex-col gap-4">
            <ReadOnlyField
              label="Property type"
              value={humanize(property.propertyKind)}
            />
            <ReadOnlyField
              label="Verified location"
              value={property.location}
            />
            {settings.timezone || settings.currency ? (
              <ReadOnlyField
                label="Timezone / currency"
                value={[settings.timezone, settings.currency]
                  .filter(Boolean)
                  .join(" · ")}
              />
            ) : null}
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
          submitLabel="Review changes"
          onCancel={() => setDraft(null)}
          onSubmit={flow.open}
          disabled={changes.length === 0}
        />
      ) : can("activity.read") ? (
        <SettingsLink href={`${base}/history?from=profile`} className="mt-6">
          View settings change history
        </SettingsLink>
      ) : null}

      <SaveFlowModals
        flow={flow}
        title="Review profile changes"
        description={reviewDescription}
        changes={changes}
        body={body}
      />

      {verifiedOpen ? (
        <VerifiedModal
          settings={settings}
          onClose={() => setVerifiedOpen(false)}
        />
      ) : null}
    </SettingsPage>
  );
}
