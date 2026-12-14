"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import {
  confirmationVerified,
  createOperationReference,
  saveHouseRules,
  saveStayPolicies,
  useHouseRules,
  useSettingsLoaded,
  useStayPolicies,
  type ChangeRow,
  type Flexibility,
  type HouseRules,
  type StayPolicies,
} from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { primaryButton } from "../rooms/room-parts";
import {
  CardHeading,
  FormActions,
  Notice,
  Pill,
  ReviewChangesModal,
  SelectField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
  fieldInput,
  fieldLabel,
} from "./settings-parts";
import { SettingsUnavailable } from "./settings-states";

export function timeLabel(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function times(from: number, to: number, step: number) {
  const list: { value: string; label: string }[] = [];
  for (let minute = from; minute <= to; minute += step) {
    const value = `${String(Math.floor(minute / 60) % 24).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
    list.push({ value, label: timeLabel(value) });
  }
  return list;
}

const checkInOptions = times(12 * 60, 18 * 60, 30);
const checkOutOptions = times(10 * 60, 14 * 60, 30);
const cutoffOptions = times(10 * 60, 24 * 60, 60);
const preparationOptions = [30, 45, 60, 90, 120, 150, 180].map((minutes) => ({
  value: String(minutes),
  label: `${minutes} minutes`,
}));
const flexibilityOptions: { value: Flexibility; label: Flexibility }[] = [
  { value: "When available", label: "When available" },
  { value: "By arrangement", label: "By arrangement" },
  { value: "Not offered", label: "Not offered" },
];

const flexibilityTones = {
  "When available": "green",
  "By arrangement": "blue",
  "Not offered": "gray",
} as const;

export function preparationLabel(value: number | null) {
  return value === null ? "Not configured" : `${value} minutes`;
}

function clockMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours === 0 ? 24 : hours) * 60 + minutes;
}

function FlexPill({ value }: { value: Flexibility }) {
  return <Pill tone={flexibilityTones[value]}>{value}</Pill>;
}

const reviewDescription =
  "Confirm the values before saving. They apply to new bookings after the change takes effect.";

export function StayPoliciesView({
  propertyId,
  timezone,
  canEdit,
}: {
  propertyId: string;
  timezone: string;
  canEdit: boolean;
}) {
  const policies = useStayPolicies(propertyId);
  const rules = useHouseRules(propertyId);
  const saved = useSearchParams().get("saved");
  const loaded = useSettingsLoaded();
  const base = `/properties/${propertyId}/settings`;

  if (!loaded) return <SettingsUnavailable propertyId={propertyId} />;

  return (
    <SettingsPage
      propertyId={propertyId}
      crumb="Stay policies"
      title="Stay policies"
      description="Manage the property’s agreed arrival, departure and guest rules."
      action={
        canEdit ? (
          <Link
            href={`${base}/edit-stay-policies`}
            className={cn(primaryButton, "h-10 px-5 text-[13px]")}
          >
            Edit stay policies
          </Link>
        ) : null
      }
    >
      {policies.preparation === null ? (
        <Notice
          tone="warning"
          title="Configuration incomplete"
          className="mt-4"
        >
          The current preparation window has not been confirmed. Complete the
          setting before confirming a stay exception that needs a preparation
          interval.
        </Notice>
      ) : null}
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <SettingsCard>
          <CardHeading
            title="Arrival and departure"
            description={`Property-local times · ${timezone}`}
          />
          <SettingRows
            rows={[
              {
                label: "Standard check-in",
                value: timeLabel(policies.checkIn),
              },
              {
                label: "Standard check-out",
                value: timeLabel(policies.checkOut),
              },
              { label: "Check-in cutoff", value: timeLabel(policies.cutoff) },
              {
                label: "Room preparation window",
                value: preparationLabel(policies.preparation),
              },
              {
                label: "No-show review grace period",
                value: "2 hours (platform policy)",
              },
            ]}
          />
        </SettingsCard>
        <SettingsCard>
          <CardHeading
            title="Arrival and departure flexibility"
            description="Staff validate each specific stay before confirming."
          />
          <SettingRows
            className="[&>div]:border-b-0 [&>div]:py-2.5"
            rows={[
              {
                label: "Early check-in",
                value: <FlexPill value={policies.earlyCheckIn} />,
              },
              {
                label: "Late arrival",
                value: <FlexPill value={policies.lateArrival} />,
              },
              {
                label: "Late checkout",
                value: <FlexPill value={policies.lateCheckout} />,
              },
            ]}
          />
          <p className="mt-6 text-xs text-ink-muted">
            An applicable disclosed charge is handled through the existing Guest
            charges and payment workflows. Otherwise, no fee.
          </p>
        </SettingsCard>
      </div>

      <SettingsCard className="mt-3">
        <CardHeading
          title="House rules"
          description="Current house rules recorded for this property."
        />
        <div className="grid gap-x-10 lg:grid-cols-2">
          <SettingRows
            rows={[
              { label: "Smoking", value: rules.smoking },
              { label: "Pets", value: rules.pets },
              { label: "Quiet hours", value: rules.quietHours || "None" },
            ]}
          />
          <div>
            <SettingRows
              className="lg:[&>div:last-child]:border-b"
              rows={[
                { label: "Parties / events", value: rules.parties },
                {
                  label: "Additional rules",
                  value: rules.additional.trim()
                    ? "See property listing"
                    : "None",
                },
              ]}
            />
            {canEdit ? (
              <SettingsLink href={`${base}/edit-house-rules`} className="mt-3">
                Manage house rules
              </SettingsLink>
            ) : null}
          </div>
        </div>
      </SettingsCard>

      {saved ? (
        <Notice tone="success" title="Changes saved" className="mt-3">
          {saved === "rules"
            ? "The current house rules have been updated for new bookings. The previous values remain in activity history."
            : "The current stay policies have been updated for new bookings. The previous values remain in activity history."}
        </Notice>
      ) : (
        <Notice title="Existing stays are protected" className="mt-3">
          Policy changes apply to new bookings. Actual occupancy, agreed
          deadlines, existing terms and room readiness remain authoritative.
        </Notice>
      )}

      {canEdit ? (
        <SettingsLink href={`${base}/history`} className="mt-6">
          View settings change history
        </SettingsLink>
      ) : null}
    </SettingsPage>
  );
}

function policyChanges(before: StayPolicies, after: StayPolicies): ChangeRow[] {
  const rows: [string, string, string][] = [
    ["Standard check-in", timeLabel(before.checkIn), timeLabel(after.checkIn)],
    [
      "Standard check-out",
      timeLabel(before.checkOut),
      timeLabel(after.checkOut),
    ],
    ["Check-in cutoff", timeLabel(before.cutoff), timeLabel(after.cutoff)],
    [
      "Room preparation",
      preparationLabel(before.preparation),
      preparationLabel(after.preparation),
    ],
    ["Early check-in", before.earlyCheckIn, after.earlyCheckIn],
    ["Late arrival", before.lateArrival, after.lateArrival],
    ["Late checkout", before.lateCheckout, after.lateCheckout],
  ];
  return rows
    .filter(([, from, to]) => from !== to)
    .map(([setting, from, to]) => ({
      setting,
      before: from,
      after: to,
      record:
        setting === "Room preparation" ? "Room preparation window" : undefined,
    }));
}

function useSaveFlow(propertyId: string, saved: string) {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "review" | "unverified">("form");
  const [reference, setReference] = useState("");
  const [pending, startTransition] = useTransition();
  const back = `/properties/${propertyId}/settings/stay-policies`;
  const finish = (commit: () => void) => {
    commit();
    router.push(`${back}?saved=${saved}`);
  };
  return {
    step,
    reference,
    pending,
    open: () => setStep("review"),
    close: () => setStep("form"),
    cancel: () => router.push(back),
    confirm: (commit: () => void) =>
      startTransition(async () => {
        await wait(900);
        if (confirmationVerified()) {
          finish(commit);
          return;
        }
        setReference(createOperationReference());
        setStep("unverified");
      }),
    check: (commit: () => void) =>
      startTransition(async () => {
        await wait(900);
        finish(commit);
      }),
  };
}

function SaveFlowModals({
  flow,
  changes,
  commit,
}: {
  flow: ReturnType<typeof useSaveFlow>;
  changes: ChangeRow[];
  commit: () => void;
}) {
  if (flow.step === "review") {
    return (
      <ReviewChangesModal
        title="Review policy changes"
        description={reviewDescription}
        changes={changes}
        pending={flow.pending}
        onBack={flow.close}
        onConfirm={() => flow.confirm(commit)}
      />
    );
  }
  if (flow.step === "unverified") {
    return (
      <Modal
        title="Unable to confirm the update"
        description="Check the saved result before submitting changes again."
        onClose={flow.close}
        busy={flow.pending}
        size="lg"
      >
        <Notice tone="warning" title="Result not yet verified" className="pb-6">
          Your changes may have been received. Check status to avoid a
          conflicting update.
        </Notice>
        <SettingRows
          className="mt-3 mb-6"
          rows={[
            { label: "Operation reference", value: flow.reference },
            {
              label: "Status",
              value: <Pill tone="amber">Verification pending</Pill>,
            },
          ]}
        />
        <ModalFooter>
          <ModalButton
            tone="secondary"
            onClick={flow.close}
            disabled={flow.pending}
          >
            Close
          </ModalButton>
          <ModalButton
            onClick={() => flow.check(commit)}
            pending={flow.pending}
          >
            Check status
          </ModalButton>
        </ModalFooter>
      </Modal>
    );
  }
  return null;
}

export function EditStayPolicies({
  propertyId,
  timezone,
}: {
  propertyId: string;
  timezone: string;
}) {
  const current = useStayPolicies(propertyId);
  const [draft, setDraft] = useState<StayPolicies>(current);
  const flow = useSaveFlow(propertyId, "policies");
  const changes = policyChanges(current, draft);
  const cutoffError =
    clockMinutes(draft.cutoff) < clockMinutes(draft.checkIn)
      ? "On the arrival date, cutoff cannot precede check-in."
      : undefined;
  const set = <K extends keyof StayPolicies>(key: K, value: StayPolicies[K]) =>
    setDraft((value_) => ({ ...value_, [key]: value }));

  return (
    <SettingsPage
      propertyId={propertyId}
      crumb="Edit stay policies"
      title="Edit stay policies"
      description="Set operating preferences for future eligible bookings."
    >
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <SettingsCard>
          <CardHeading
            title="Arrival and departure"
            description={`Property timezone: ${timezone}`}
          />
          <div className="mt-3 grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <SelectField
              label="Standard check-in"
              value={draft.checkIn}
              options={checkInOptions}
              onChange={(value) => set("checkIn", value)}
            />
            <SelectField
              label="Standard check-out"
              value={draft.checkOut}
              options={checkOutOptions}
              onChange={(value) => set("checkOut", value)}
            />
            <SelectField
              label="Check-in cutoff"
              value={draft.cutoff}
              options={cutoffOptions}
              onChange={(value) => set("cutoff", value)}
              hint="No-show review: cutoff + 2 hours, unless an agreed late-arrival deadline applies."
              error={cutoffError}
            />
            <SelectField
              label="Room preparation window"
              placeholder="Select window"
              value={
                draft.preparation === null ? "" : String(draft.preparation)
              }
              options={preparationOptions}
              onChange={(value) => set("preparation", Number(value))}
            />
          </div>
          <p className="mt-6 text-xs text-ink-muted">
            Preparation time reserves a feasible interval; it does not mark any
            room Ready.
          </p>
        </SettingsCard>
        <SettingsCard className="lg:min-h-full">
          <CardHeading title="What changes?" />
          <Notice title="Future bookings only" className="mt-3">
            Confirmed reservations, valid agreed times and existing stay records
            retain their applicable terms.
          </Notice>
          <p className="mt-4 text-xs text-ink-muted">
            The Marketplace same-day booking cutoff is separate and remains
            under Rooms &amp; Inventory.
          </p>
          <SettingsLink
            href={`/properties/${propertyId}/rooms/restrictions`}
            className="mt-8"
          >
            View booking restrictions
          </SettingsLink>
        </SettingsCard>
      </div>

      <SettingsCard className="mt-3">
        <CardHeading
          title="Arrival and departure flexibility"
          description="Each request is subject to the existing property policies, actual readiness and availability checks."
        />
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <SelectField
            label="Early check-in"
            value={draft.earlyCheckIn}
            options={flexibilityOptions}
            onChange={(value) => set("earlyCheckIn", value as Flexibility)}
            hint="Validate readiness before allocating."
          />
          <SelectField
            label="Late arrival"
            value={draft.lateArrival}
            options={flexibilityOptions}
            onChange={(value) => set("lateArrival", value as Flexibility)}
            hint="Record revised deadline per reservation."
          />
          <SelectField
            label="Late checkout"
            value={draft.lateCheckout}
            options={flexibilityOptions}
            onChange={(value) => set("lateCheckout", value as Flexibility)}
            hint="Check next arrival and preparation time."
          />
        </div>
        <p className="mt-5 text-xs text-ink-muted">
          No automatic charges without an applicable, disclosed charge
          configuration. Manage guest charges in Rooms &amp; Inventory.
        </p>
      </SettingsCard>

      {cutoffError ? (
        <Notice
          tone="danger"
          title="Review the highlighted value"
          className="mt-3"
        >
          Your changes have not been saved. Previously effective policies remain
          unchanged.
        </Notice>
      ) : null}

      <FormActions
        submitLabel="Review changes"
        onCancel={flow.cancel}
        onSubmit={flow.open}
        disabled={changes.length === 0 || Boolean(cutoffError)}
      />

      <SaveFlowModals
        flow={flow}
        changes={changes}
        commit={() => saveStayPolicies(propertyId, draft, changes)}
      />
    </SettingsPage>
  );
}

const smokingOptions = [
  "Not permitted indoors",
  "Not permitted",
  "Permitted in designated areas",
].map((value) => ({ value, label: value }));
const permissionOptions = [
  "Not permitted",
  "Permitted on request",
  "Permitted",
].map((value) => ({ value, label: value }));

const ruleLabels: { key: keyof HouseRules; label: string }[] = [
  { key: "smoking", label: "Smoking" },
  { key: "pets", label: "Pets" },
  { key: "parties", label: "Parties / events" },
  { key: "quietHours", label: "Quiet hours" },
  { key: "additional", label: "Additional house rules" },
];

export function EditHouseRules({ propertyId }: { propertyId: string }) {
  const current = useHouseRules(propertyId);
  const [draft, setDraft] = useState<HouseRules>(current);
  const flow = useSaveFlow(propertyId, "rules");
  const set = (key: keyof HouseRules, value: string) =>
    setDraft((value_) => ({ ...value_, [key]: value }));
  const changes: ChangeRow[] = ruleLabels
    .filter((rule) => draft[rule.key].trim() !== current[rule.key])
    .map((rule) => ({
      setting: rule.label,
      before: current[rule.key] || "None",
      after: draft[rule.key].trim() || "None",
    }));
  const trimmed = Object.fromEntries(
    Object.entries(draft).map(([key, value]) => [key, value.trim()]),
  ) as HouseRules;

  return (
    <SettingsPage
      propertyId={propertyId}
      crumb="Edit house rules"
      title="Edit house rules"
      description="Maintain the existing property rules guests are shown where applicable."
    >
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard className="lg:min-h-[400px]">
          <CardHeading
            title="House rules"
            description="Maintain the house rules recorded for this property."
          />
          <div className="mt-3 grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <SelectField
              label="Smoking"
              value={draft.smoking}
              options={smokingOptions}
              onChange={(value) => set("smoking", value)}
            />
            <SelectField
              label="Pets"
              value={draft.pets}
              options={permissionOptions}
              onChange={(value) => set("pets", value)}
            />
            <SelectField
              label="Parties / events"
              value={draft.parties}
              options={permissionOptions}
              onChange={(value) => set("parties", value)}
            />
            <label className="block">
              <span className={fieldLabel}>Quiet hours</span>
              <input
                type="text"
                value={draft.quietHours}
                onChange={(event) => set("quietHours", event.target.value)}
                className={fieldInput}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={fieldLabel}>Additional house rules</span>
              <textarea
                value={draft.additional}
                rows={4}
                onChange={(event) => set("additional", event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
            </label>
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Keep rules accurate and consistent across the property listing and
            new reservation terms.
          </p>
        </SettingsCard>
        <SettingsCard>
          <CardHeading title="Guest-facing rules" />
          <Notice title="Changes apply prospectively" className="mt-3">
            Keep confirmed booking terms. Routine eligible edits use the same
            property record and existing change monitoring.
          </Notice>
          <p className="mt-4 mb-6 text-xs text-ink-muted">
            This does not create a new charge, damage deposit, per-channel rule
            or Marketplace cancellation policy.
          </p>
        </SettingsCard>
      </div>

      <FormActions
        submitLabel="Review changes"
        onCancel={flow.cancel}
        onSubmit={flow.open}
        disabled={changes.length === 0}
      />

      <SaveFlowModals
        flow={flow}
        changes={changes}
        commit={() => saveHouseRules(propertyId, trimmed, changes)}
      />
    </SettingsPage>
  );
}
