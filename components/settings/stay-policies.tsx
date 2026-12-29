"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  settingsApi,
  settingsKeys,
  type PropertySettings,
  type PropertySettingsUpdate,
  type StayPolicy,
  type StayPolicyUpdate,
} from "@/lib/api/settings";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { primaryButton } from "../rooms/room-parts";
import { SaveFlowModals, useSettingsSave } from "./save-flow";
import {
  CardHeading,
  FormActions,
  Notice,
  OptionField,
  Pill,
  QueryState,
  SelectField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
  TimeField,
  fieldInput,
  fieldLabel,
  useSettingsBase,
  type ChangeRow,
} from "./settings-parts";

export function timeLabel(value: string | null | undefined) {
  if (!value) return "—";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function minutesLabel(value: number | null) {
  return value === null ? "Not configured" : `${value} minutes`;
}

const allowedLabel = (value: boolean) => (value ? "Allowed" : "Not offered");

const allowedOptions = [
  { value: "true", label: "Allowed" },
  { value: "false", label: "Not offered" },
];

function AllowedPill({ value }: { value: boolean }) {
  return <Pill tone={value ? "green" : "gray"}>{allowedLabel(value)}</Pill>;
}

const reviewDescription =
  "Confirm the values before saving. They apply to new bookings after the change takes effect.";

function useStayPolicy() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: settingsKeys.stayPolicy(propertyId),
    queryFn: () => settingsApi.stayPolicy(propertyId),
  });
}

export function usePropertySettings() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: settingsKeys.property(propertyId),
    queryFn: () => settingsApi.property(propertyId),
  });
}

function quietHoursLabel(settings: PropertySettings) {
  if (!settings.quietHoursFrom && !settings.quietHoursTo) return "None";
  return `${timeLabel(settings.quietHoursFrom)} – ${timeLabel(settings.quietHoursTo)}`;
}

function RuleList({ items }: { items: string[] }) {
  if (!items.length) return <span>None</span>;
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>{item}</li>
      ))}
    </ul>
  );
}

export function StayPoliciesView() {
  const { property, can } = useWorkspace();
  const policyQuery = useStayPolicy();
  const settingsQuery = usePropertySettings();
  const saved = useSearchParams().get("saved");
  const base = useSettingsBase();
  const canEdit = can("setup.write");
  const policy = policyQuery.data;

  return (
    <SettingsPage
      crumb="Stay policies"
      title="Stay policies"
      description="Manage the property’s agreed arrival, departure and guest rules."
      action={
        canEdit && policy ? (
          <Link
            href={`${base}/edit-stay-policies`}
            className={cn(primaryButton, "h-10 px-5 text-[13px]")}
          >
            Edit stay policies
          </Link>
        ) : null
      }
    >
      {!policy ? (
        <QueryState query={policyQuery} />
      ) : (
        <>
          {policy.preparationMinutes === null ? (
            <Notice
              tone="warning"
              title="Configuration incomplete"
              className="mt-4"
            >
              The current preparation window has not been confirmed. Complete
              the setting before confirming a stay exception that needs a
              preparation interval.
            </Notice>
          ) : null}
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <SettingsCard>
              <CardHeading
                title="Arrival and departure"
                description={
                  policy.timezone
                    ? `Property-local times · ${policy.timezone}`
                    : "Property-local times"
                }
              />
              <SettingRows
                rows={[
                  {
                    label: "Check-in window opens",
                    value: timeLabel(policy.checkInWindowOpens),
                  },
                  {
                    label: "Standard check-out",
                    value: timeLabel(property.checkOutTime),
                  },
                  {
                    label: "Check-in cutoff",
                    value: timeLabel(policy.checkInCutOffTime),
                  },
                  {
                    label: "Room preparation window",
                    value: minutesLabel(policy.preparationMinutes),
                  },
                  {
                    label: "No-show review grace period",
                    value: minutesLabel(policy.noShowGraceMinutes),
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
                    value: <AllowedPill value={policy.earlyArrivalAllowed} />,
                  },
                  {
                    label: "Late arrival",
                    value: <AllowedPill value={policy.lateArrivalAllowed} />,
                  },
                  {
                    label: "Late checkout",
                    value: <AllowedPill value={policy.lateCheckOutAllowed} />,
                  },
                  ...(policy.lateCheckOutAllowed
                    ? [
                        {
                          label: "Late checkout until",
                          value: timeLabel(policy.lateCheckOutUntil),
                        },
                      ]
                    : []),
                ]}
              />
              <p className="mt-6 text-xs text-ink-muted">
                An applicable disclosed charge is handled through the existing
                Guest charges and payment workflows. Otherwise, no fee.
              </p>
            </SettingsCard>
          </div>
        </>
      )}

      <SettingsCard className="mt-3">
        <CardHeading
          title="House rules"
          description="Current house rules recorded for this property."
        />
        {settingsQuery.data ? (
          <div className="grid gap-x-10 lg:grid-cols-2">
            <SettingRows
              rows={[
                {
                  label: "House rules",
                  value: <RuleList items={settingsQuery.data.houseRules} />,
                },
                {
                  label: "Quiet hours",
                  value: quietHoursLabel(settingsQuery.data),
                },
              ]}
            />
            <div>
              <SettingRows
                className="lg:[&>div:last-child]:border-b"
                rows={[
                  {
                    label: "Allowed activities",
                    value: (
                      <RuleList items={settingsQuery.data.allowedActivities} />
                    ),
                  },
                ]}
              />
              {canEdit ? (
                <SettingsLink
                  href={`${base}/edit-house-rules`}
                  className="mt-3"
                >
                  Manage house rules
                </SettingsLink>
              ) : null}
            </div>
          </div>
        ) : (
          <QueryState query={settingsQuery} />
        )}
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

      {can("activity.read") ? (
        <SettingsLink href={`${base}/history`} className="mt-6">
          View settings change history
        </SettingsLink>
      ) : null}
    </SettingsPage>
  );
}

type PolicyDraft = {
  checkInWindowOpens: string;
  checkInCutOffTime: string;
  preparationMinutes: string;
  earlyArrivalAllowed: boolean;
  lateArrivalAllowed: boolean;
  lateCheckOutAllowed: boolean;
  lateCheckOutUntil: string;
  noShowGraceMinutes: string;
};

function toDraft(policy: StayPolicy): PolicyDraft {
  return {
    checkInWindowOpens: policy.checkInWindowOpens,
    checkInCutOffTime: policy.checkInCutOffTime,
    preparationMinutes:
      policy.preparationMinutes === null
        ? ""
        : String(policy.preparationMinutes),
    earlyArrivalAllowed: policy.earlyArrivalAllowed,
    lateArrivalAllowed: policy.lateArrivalAllowed,
    lateCheckOutAllowed: policy.lateCheckOutAllowed,
    lateCheckOutUntil: policy.lateCheckOutUntil ?? "",
    noShowGraceMinutes:
      policy.noShowGraceMinutes === null
        ? ""
        : String(policy.noShowGraceMinutes),
  };
}

const minutesOrNull = (value: string) =>
  value.trim() === "" ? null : Number(value);

function policyDiff(policy: StayPolicy, draft: PolicyDraft) {
  const body: StayPolicyUpdate = {};
  const changes: ChangeRow[] = [];
  const time = (
    key: "checkInWindowOpens" | "checkInCutOffTime" | "lateCheckOutUntil",
    label: string,
  ) => {
    const before = policy[key] ?? "";
    if (draft[key] === before) return;
    body[key] = draft[key] || null;
    changes.push({
      setting: label,
      before: timeLabel(before),
      after: timeLabel(draft[key]),
    });
  };
  const minutes = (
    key: "preparationMinutes" | "noShowGraceMinutes",
    label: string,
  ) => {
    const after = minutesOrNull(draft[key]);
    if (after === policy[key]) return;
    body[key] = after;
    changes.push({
      setting: label,
      before: minutesLabel(policy[key]),
      after: minutesLabel(after),
    });
  };
  const allowed = (
    key: "earlyArrivalAllowed" | "lateArrivalAllowed" | "lateCheckOutAllowed",
    label: string,
  ) => {
    if (draft[key] === policy[key]) return;
    body[key] = draft[key];
    changes.push({
      setting: label,
      before: allowedLabel(policy[key]),
      after: allowedLabel(draft[key]),
    });
  };
  time("checkInWindowOpens", "Check-in window opens");
  time("checkInCutOffTime", "Check-in cutoff");
  minutes("preparationMinutes", "Room preparation window");
  minutes("noShowGraceMinutes", "No-show review grace period");
  allowed("earlyArrivalAllowed", "Early check-in");
  allowed("lateArrivalAllowed", "Late arrival");
  allowed("lateCheckOutAllowed", "Late checkout");
  time("lateCheckOutUntil", "Late checkout until");
  return { body, changes };
}

export function EditStayPolicies() {
  const policyQuery = useStayPolicy();
  if (!policyQuery.data) {
    return (
      <SettingsPage
        crumb="Edit stay policies"
        title="Edit stay policies"
        description="Set operating preferences for future eligible bookings."
      >
        <QueryState query={policyQuery} />
      </SettingsPage>
    );
  }
  return <StayPolicyForm policy={policyQuery.data} />;
}

function StayPolicyForm({ policy }: { policy: StayPolicy }) {
  const router = useRouter();
  const { propertyId, routeKey, can } = useWorkspace();
  const base = useSettingsBase();
  const back = `${base}/stay-policies`;
  const [draft, setDraft] = useState<PolicyDraft>(() => toDraft(policy));
  const { body, changes } = policyDiff(policy, draft);
  const flow = useSettingsSave<StayPolicyUpdate>({
    save: (payload) => settingsApi.updateStayPolicy(propertyId, payload),
    invalidate: [
      settingsKeys.stayPolicy(propertyId),
      settingsKeys.historyAll(propertyId),
    ],
    onSaved: () => router.push(`${back}?saved=policies`),
  });
  const error = flow.mutation.error;
  const set = <K extends keyof PolicyDraft>(key: K, value: PolicyDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const numberField = (
    key: "preparationMinutes" | "noShowGraceMinutes",
    label: string,
  ) => (
    <label className="block">
      <span className={fieldLabel}>{label}</span>
      {key === "preparationMinutes" ? (
        <OptionField
          group="settings.preparationMinutes"
          value={draft[key]}
          onChange={(value) => set(key, value)}
          describedBy={`${key}-message`}
          fallbackType="number"
        />
      ) : (
        <input
          type="number"
          min={0}
          inputMode="numeric"
          value={draft[key]}
          aria-describedby={`${key}-message`}
          onChange={(event) => set(key, event.target.value)}
          className={cn(
            fieldInput,
            "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          )}
        />
      )}
      {fieldError(error, key) ? (
        <span
          id={`${key}-message`}
          role="alert"
          className="mt-1.5 block text-xs font-medium text-danger"
        >
          {fieldError(error, key)}
        </span>
      ) : null}
    </label>
  );

  return (
    <SettingsPage
      crumb="Edit stay policies"
      title="Edit stay policies"
      description="Set operating preferences for future eligible bookings."
    >
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
        <SettingsCard>
          <CardHeading
            title="Arrival and departure"
            description={
              policy.timezone
                ? `Property timezone: ${policy.timezone}`
                : undefined
            }
          />
          <div className="mt-3 grid gap-x-3 gap-y-4 sm:grid-cols-2">
            <TimeField
              id="checkInWindowOpens"
              label="Check-in window opens"
              group="settings.checkInTimes"
              value={draft.checkInWindowOpens}
              onChange={(value) => set("checkInWindowOpens", value)}
              error={fieldError(error, "checkInWindowOpens")}
            />
            <TimeField
              id="checkInCutOffTime"
              label="Check-in cutoff"
              group="settings.checkInCutOffTimes"
              value={draft.checkInCutOffTime}
              onChange={(value) => set("checkInCutOffTime", value)}
              error={fieldError(error, "checkInCutOffTime")}
            />
            {numberField(
              "preparationMinutes",
              "Room preparation window (minutes)",
            )}
            {numberField(
              "noShowGraceMinutes",
              "No-show review grace period (minutes)",
            )}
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
          {can("inventory.read") ? (
            <SettingsLink
              href={`/properties/${routeKey}/rooms/restrictions`}
              className="mt-8"
            >
              View booking restrictions
            </SettingsLink>
          ) : null}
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
            value={String(draft.earlyArrivalAllowed)}
            options={allowedOptions}
            onChange={(value) => set("earlyArrivalAllowed", value === "true")}
            hint="Validate readiness before allocating."
            error={fieldError(error, "earlyArrivalAllowed")}
          />
          <SelectField
            label="Late arrival"
            value={String(draft.lateArrivalAllowed)}
            options={allowedOptions}
            onChange={(value) => set("lateArrivalAllowed", value === "true")}
            hint="Record revised deadline per reservation."
            error={fieldError(error, "lateArrivalAllowed")}
          />
          <SelectField
            label="Late checkout"
            value={String(draft.lateCheckOutAllowed)}
            options={allowedOptions}
            onChange={(value) => set("lateCheckOutAllowed", value === "true")}
            hint="Check next arrival and preparation time."
            error={fieldError(error, "lateCheckOutAllowed")}
          />
          {draft.lateCheckOutAllowed ? (
            <TimeField
              id="lateCheckOutUntil"
              label="Late checkout until"
              group="settings.lateCheckOutUntilTimes"
              value={draft.lateCheckOutUntil}
              onChange={(value) => set("lateCheckOutUntil", value)}
              error={fieldError(error, "lateCheckOutUntil")}
            />
          ) : null}
        </div>
        <p className="mt-5 text-xs text-ink-muted">
          No automatic charges without an applicable, disclosed charge
          configuration. Manage guest charges in Rooms &amp; Inventory.
        </p>
      </SettingsCard>

      <FormActions
        submitLabel="Review changes"
        onCancel={() => router.push(back)}
        onSubmit={flow.open}
        disabled={changes.length === 0}
      />

      <SaveFlowModals
        flow={flow}
        title="Review policy changes"
        description={reviewDescription}
        changes={changes}
        body={body}
      />
    </SettingsPage>
  );
}

function ListEditor({
  label,
  items,
  onChange,
  addLabel,
  error,
  id,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  addLabel: string;
  error?: string;
  id: string;
}) {
  return (
    <fieldset className="sm:col-span-2" aria-describedby={`${id}-message`}>
      <legend className={fieldLabel}>{label}</legend>
      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              aria-label={`${label} ${index + 1}`}
              onChange={(event) =>
                onChange(
                  items.map((value, position) =>
                    position === index ? event.target.value : value,
                  ),
                )
              }
              className={fieldInput}
            />
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              onClick={() =>
                onChange(items.filter((_, position) => position !== index))
              }
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg border border-line text-ink-muted hover:bg-canvas",
                focusRing,
              )}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className={cn(
          "mt-2 inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
          focusRing,
        )}
      >
        <Plus className="size-3.5" aria-hidden="true" />
        {addLabel}
      </button>
      {error ? (
        <p
          id={`${id}-message`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-danger"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

const cleanList = (items: string[]) =>
  items.map((item) => item.trim()).filter(Boolean);

const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index]);

const listLabel = (items: string[]) =>
  items.length ? items.join("; ") : "None";

export function EditHouseRules() {
  const settingsQuery = usePropertySettings();
  if (!settingsQuery.data) {
    return (
      <SettingsPage
        crumb="Edit house rules"
        title="Edit house rules"
        description="Maintain the existing property rules guests are shown where applicable."
      >
        <QueryState query={settingsQuery} />
      </SettingsPage>
    );
  }
  return <HouseRulesForm settings={settingsQuery.data} />;
}

function HouseRulesForm({ settings }: { settings: PropertySettings }) {
  const router = useRouter();
  const { propertyId } = useWorkspace();
  const back = `${useSettingsBase()}/stay-policies`;
  const [houseRules, setHouseRules] = useState(settings.houseRules);
  const [activities, setActivities] = useState(settings.allowedActivities);
  const [quietFrom, setQuietFrom] = useState(settings.quietHoursFrom);
  const [quietTo, setQuietTo] = useState(settings.quietHoursTo);
  const flow = useSettingsSave<PropertySettingsUpdate>({
    save: (payload) => settingsApi.updateProperty(propertyId, payload),
    invalidate: [
      settingsKeys.property(propertyId),
      settingsKeys.historyAll(propertyId),
    ],
    onSaved: () => router.push(`${back}?saved=rules`),
  });
  const error = flow.mutation.error;

  const body: PropertySettingsUpdate = {};
  const changes: ChangeRow[] = [];
  const nextRules = cleanList(houseRules);
  const nextActivities = cleanList(activities);
  if (!sameList(nextRules, settings.houseRules)) {
    body.houseRules = nextRules;
    changes.push({
      setting: "House rules",
      before: listLabel(settings.houseRules),
      after: listLabel(nextRules),
    });
  }
  if (!sameList(nextActivities, settings.allowedActivities)) {
    body.allowedActivities = nextActivities;
    changes.push({
      setting: "Allowed activities",
      before: listLabel(settings.allowedActivities),
      after: listLabel(nextActivities),
    });
  }
  if (quietFrom !== settings.quietHoursFrom) {
    body.quietHoursFrom = quietFrom || null;
    changes.push({
      setting: "Quiet hours from",
      before: timeLabel(settings.quietHoursFrom),
      after: timeLabel(quietFrom),
    });
  }
  if (quietTo !== settings.quietHoursTo) {
    body.quietHoursTo = quietTo || null;
    changes.push({
      setting: "Quiet hours to",
      before: timeLabel(settings.quietHoursTo),
      after: timeLabel(quietTo),
    });
  }

  return (
    <SettingsPage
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
            <ListEditor
              id="houseRules"
              label="House rules"
              items={houseRules}
              onChange={setHouseRules}
              addLabel="Add house rule"
              error={fieldError(error, "houseRules")}
            />
            <ListEditor
              id="allowedActivities"
              label="Allowed activities"
              items={activities}
              onChange={setActivities}
              addLabel="Add allowed activity"
              error={fieldError(error, "allowedActivities")}
            />
            <TimeField
              id="quietHoursFrom"
              label="Quiet hours from"
              value={quietFrom}
              onChange={setQuietFrom}
              error={fieldError(error, "quietHoursFrom")}
            />
            <TimeField
              id="quietHoursTo"
              label="Quiet hours to"
              value={quietTo}
              onChange={setQuietTo}
              error={fieldError(error, "quietHoursTo")}
            />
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
        onCancel={() => router.push(back)}
        onSubmit={flow.open}
        disabled={changes.length === 0}
      />

      <SaveFlowModals
        flow={flow}
        title="Review house rule changes"
        description={reviewDescription}
        changes={changes}
        body={body}
      />
    </SettingsPage>
  );
}
