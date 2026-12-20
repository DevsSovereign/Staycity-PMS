"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  LockKeyholeOpen,
  ReceiptText,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { ApiError, fieldError, isApiError } from "@/lib/api/errors";
import { humanize } from "@/lib/api/labels";
import {
  supportApi,
  supportKeys,
  text,
  type SupportCategory,
  type SupportOptions,
} from "@/lib/api/settings";
import { setupApi } from "@/lib/api/setup";
import { useOperationReference } from "@/lib/api/use-operation";
import { describeRoles } from "@/lib/api/workspace";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  FormActions,
  Notice,
  QueryState,
  SelectField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  fieldInput,
  fieldLabel,
} from "../settings/settings-parts";
import { CardHeader, HelpPage, LinkTile, useHelpBase } from "./help-parts";

type Scope = "property" | "personal";

const scopeOptions: { value: Scope; label: string }[] = [
  { value: "property", label: "Property request" },
  { value: "personal", label: "Personal request" },
];

type Draft = {
  category: string;
  reason: string;
  relatedRecordType: string;
  relatedRecordId: string;
  subject: string;
  description: string;
  impact: string;
  attachmentUrl: string;
};

const emptyDraft: Draft = {
  category: "",
  reason: "",
  relatedRecordType: "",
  relatedRecordId: "",
  subject: "",
  description: "",
  impact: "",
  attachmentUrl: "",
};

type Result =
  | { kind: "idle" }
  | { kind: "unconfirmed" }
  | { kind: "saved"; id: string | null; reference: string | null };

const EMERGENCY_CODE = "HMS_SUP_001";

function ScopeBanner({
  scope,
  propertyName,
  switchable,
  onChange,
}: {
  scope: Scope;
  propertyName: string;
  switchable: boolean;
  onChange: (scope: Scope) => void;
}) {
  const personal = scope === "personal";
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#e6f1fa] px-4 py-3">
      <div className="flex gap-3">
        {personal ? null : (
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-surface font-serif text-[10px] leading-none font-bold text-brand-600"
          >
            i
          </span>
        )}
        <div>
          <p className="text-[13px] font-semibold text-brand-600">
            {personal
              ? "Personal account request"
              : `Selected property · ${propertyName}`}
          </p>
          <p className="mt-0.5 text-xs text-ink">
            {personal
              ? "This request concerns your own account and is not shared with property management."
              : "This request is linked to your current property. Switch property before submitting if the issue belongs elsewhere."}
          </p>
        </div>
      </div>
      {switchable ? (
        <Menu
          align="end"
          floating
          triggerLabel={`Request type: ${personal ? "Personal request" : "Property request"}`}
          triggerClassName={cn(
            "flex h-10 min-w-[170px] items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 text-[13px] font-semibold text-brand-600 transition-colors hover:border-brand-500/40",
            focusRing,
          )}
          panelClassName="z-40 mt-1 w-[200px] p-1"
          trigger={(open) => (
            <>
              {personal ? "Personal request" : "Property request"}
              <ChevronDown
                className={cn(
                  "size-4 transition-transform",
                  open && "rotate-180",
                )}
                aria-hidden="true"
              />
            </>
          )}
        >
          {(close) => (
            <ul>
              {scopeOptions.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={option.value === scope}
                    onClick={() => {
                      onChange(option.value);
                      close();
                    }}
                    className={cn(
                      menuItemClasses,
                      "justify-between text-[13px]",
                    )}
                  >
                    {option.label}
                    {option.value === scope ? (
                      <Check className="size-4 text-brand-500" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Menu>
      ) : null}
    </div>
  );
}

function ResultModal({
  result,
  subtitle,
  pending,
  checkError,
  onCheck,
  onClose,
}: {
  result: Result;
  subtitle: string;
  pending: boolean;
  checkError: unknown;
  onCheck: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const base = useHelpBase();
  if (result.kind === "idle") return null;
  const saved = result.kind === "saved";
  return (
    <Modal
      title={saved ? "Request submitted" : "We’re checking your request"}
      description={subtitle}
      onClose={onClose}
      busy={pending}
      size="lg"
    >
      <div className="flex flex-col items-center px-2 pt-4 pb-10 text-center">
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-full",
            saved
              ? "bg-success-50 text-success"
              : "bg-[#fdf0e1] text-[#b25e09]",
          )}
        >
          {saved ? (
            <CircleCheck
              className="size-6"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <Clock className="size-6" strokeWidth={1.75} aria-hidden="true" />
          )}
        </span>
        <p className="mt-4 text-lg font-bold text-ink">
          {saved
            ? result.reference
              ? `Your request is ${result.reference}`
              : "Your request is recorded"
            : "Submission not yet confirmed"}
        </p>
        <p className="mt-2 max-w-[440px] text-xs text-ink-muted">
          {saved
            ? "Your request is recorded. Track progress and reply to the Support team from Support requests."
            : "We have not confirmed whether this request was saved. Check its status before submitting again."}
        </p>
        <FormAlert error={checkError} className="mt-4 w-full text-left" />
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={() => router.push(`${base}/requests`)}
          disabled={pending}
        >
          Back to requests
        </ModalButton>
        {saved ? (
          result.id ? (
            <ModalButton
              onClick={() =>
                router.push(
                  `${base}/requests/${encodeURIComponent(result.id!)}`,
                )
              }
            >
              View request
            </ModalButton>
          ) : null
        ) : (
          <ModalButton onClick={onCheck} pending={pending}>
            Check request status
          </ModalButton>
        )}
      </ModalFooter>
    </Modal>
  );
}

export function ContactSupport() {
  const { propertyId } = useWorkspace();
  const optionsQuery = useQuery({
    queryKey: supportKeys.options(propertyId),
    queryFn: () => supportApi.options(propertyId),
  });

  if (!optionsQuery.data) {
    return (
      <HelpPage
        crumb="Contact Support"
        title="Contact Support"
        description="Tell StayCity what happened. Your request will be handled by the appropriate team."
        tab="requests"
      >
        <QueryState query={optionsQuery} />
      </HelpPage>
    );
  }
  return <ContactForm options={optionsQuery.data} />;
}

function ContactForm({ options }: { options: SupportOptions }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { propertyId, routeKey, property, actor, email, roles } =
    useWorkspace();
  const base = useHelpBase();
  const op = useOperationReference("OP-CASE");
  const switchable =
    options.categories.some((category) => category.personal) &&
    options.categories.some((category) => !category.personal);
  const [scope, setScope] = useState<Scope>(
    useSearchParams().get("scope") === "personal" && switchable
      ? "personal"
      : "property",
  );
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [acknowledged, setAcknowledged] = useState(false);
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [reference, setReference] = useState("");

  const personal = scope === "personal";
  const categories: SupportCategory[] = switchable
    ? options.categories.filter((category) => category.personal === personal)
    : options.categories;
  const category = categories.find((item) => item.key === draft.category);
  const reason = category?.reasons.find((item) => item.key === draft.reason);
  const recordTypes = reason?.relatedRecordTypes.length
    ? reason.relatedRecordTypes
    : options.relatedRecordTypes;
  const requiresRecord = Boolean(reason?.requiresRelatedRecord);
  const name = actor.name ?? email;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const submit = useMutation({
    mutationFn: () => {
      const operationReference = op.current();
      setReference(operationReference);
      return supportApi.create(propertyId, {
        category: draft.category,
        reason: draft.reason,
        subject: draft.subject.trim(),
        description: draft.description.trim(),
        impact: draft.impact.trim() || undefined,
        relatedRecordType: draft.relatedRecordId.trim()
          ? draft.relatedRecordType.trim() || undefined
          : undefined,
        relatedRecordId: draft.relatedRecordId.trim() || undefined,
        attachmentUrl: draft.attachmentUrl.trim() || undefined,
        emergencyAcknowledged: acknowledged || undefined,
        operationReference,
      });
    },
    onSuccess: (created) => {
      op.settle();
      void queryClient.invalidateQueries({
        queryKey: supportKeys.all(propertyId),
      });
      setResult({
        kind: "saved",
        id: created.id || null,
        reference: created.reference || null,
      });
    },
    onError: (error) => {
      op.settle(error);
      if (!isApiError(error) || error.status >= 500) {
        setResult({ kind: "unconfirmed" });
      }
    },
  });

  const check = useMutation({
    mutationFn: () => setupApi.operation(propertyId, reference),
    onSuccess: (status) => {
      if (status.status !== "SUCCEEDED") return;
      op.settle();
      void queryClient.invalidateQueries({
        queryKey: supportKeys.all(propertyId),
      });
      setResult({
        kind: "saved",
        id: text(status.result, "id", "caseId", "case.id"),
        reference: text(status.result, "reference", "case.reference"),
      });
    },
  });

  const checkError =
    check.data?.status === "FAILED" && check.data.failure
      ? new ApiError(422, check.data.failure, null)
      : check.error;

  const emergency =
    isApiError(submit.error) && submit.error.code === EMERGENCY_CODE
      ? submit.error
      : null;
  const guidance = reason?.safety
    ? (reason.guidance ?? options.guidance)
    : null;

  const valid =
    Boolean(draft.category) &&
    (!category?.reasons.length || Boolean(draft.reason)) &&
    Boolean(draft.subject.trim()) &&
    Boolean(draft.description.trim()) &&
    (!requiresRecord || Boolean(draft.relatedRecordId.trim())) &&
    (!emergency || acknowledged);

  const changeScope = (next: Scope) => {
    if (next === scope) return;
    setScope(next);
    setDraft((current) => ({
      ...current,
      category: "",
      reason: "",
      relatedRecordType: "",
      relatedRecordId: "",
    }));
    setAcknowledged(false);
    submit.reset();
  };

  const closeModal = () => {
    if (result.kind === "saved") {
      setDraft(emptyDraft);
      setAcknowledged(false);
      submit.reset();
    }
    check.reset();
    setResult({ kind: "idle" });
  };

  const fieldMessage = (path: string) =>
    fieldError(submit.error, path) ? (
      <span
        role="alert"
        className="mt-1.5 block text-xs font-medium text-danger"
      >
        {fieldError(submit.error, path)}
      </span>
    ) : null;

  const notice = emergency ? (
    <Notice tone="warning" title="Urgent issue" className="pb-6">
      {emergency.message}
    </Notice>
  ) : guidance ? (
    <Notice tone="warning" title="Urgent issue" className="pb-6">
      {guidance}
    </Notice>
  ) : personal ? (
    <Notice title="Private account assistance" className="pb-8">
      Do not include passwords, OTPs or other authentication secrets. Only
      authorised Support/security staff may access this case.
    </Notice>
  ) : (
    <Notice title="Need immediate guidance?" className="pb-6">
      For normal cleaning or repairs, use Housekeeping or Maintenance. Contact
      StayCity for platform or booking issues.
    </Notice>
  );

  return (
    <HelpPage
      crumb="Contact Support"
      title="Contact Support"
      description="Tell StayCity what happened. Your request will be handled by the appropriate team."
      tab="requests"
    >
      <ScopeBanner
        scope={scope}
        propertyName={property.name}
        switchable={switchable}
        onChange={changeScope}
      />

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard>
          <CardHeader title="Request information" />
          <div className="mt-3 flex flex-col gap-4">
            <div>
              <SelectField
                label="What do you need help with? *"
                placeholder="Select a topic"
                value={draft.category}
                options={categories.map((item) => ({
                  value: item.key,
                  label: item.label,
                }))}
                onChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    category: value,
                    reason: "",
                  }))
                }
                hint={category?.description ?? undefined}
              />
              {fieldMessage("category")}
            </div>
            {category?.reasons.length ? (
              <div>
                <SelectField
                  label="Reason *"
                  placeholder="Select a reason"
                  value={draft.reason}
                  options={category.reasons.map((item) => ({
                    value: item.key,
                    label: item.label,
                  }))}
                  onChange={(value) => {
                    set("reason", value);
                    setAcknowledged(false);
                    submit.reset();
                  }}
                  hint={reason?.description ?? undefined}
                />
                {fieldMessage("reason")}
              </div>
            ) : null}
            {personal ? (
              <label className="block">
                <span className={fieldLabel}>Related record (optional)</span>
                <input
                  type="text"
                  value="Not applicable to this request"
                  disabled
                  className={cn(fieldInput, "disabled:bg-surface")}
                />
              </label>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {recordTypes.length ? (
                  <SelectField
                    label="Related record type"
                    placeholder="Select a record type"
                    value={draft.relatedRecordType}
                    options={recordTypes.map((value) => ({
                      value,
                      label: humanize(value),
                    }))}
                    onChange={(value) => set("relatedRecordType", value)}
                    error={fieldError(submit.error, "relatedRecordType")}
                  />
                ) : (
                  <label className="block">
                    <span className={fieldLabel}>Related record type</span>
                    <input
                      type="text"
                      value={draft.relatedRecordType}
                      onChange={(event) =>
                        set("relatedRecordType", event.target.value)
                      }
                      className={fieldInput}
                    />
                    {fieldMessage("relatedRecordType")}
                  </label>
                )}
                <label className="block">
                  <span className={fieldLabel}>
                    {requiresRecord
                      ? "Related record ID *"
                      : "Related record ID (if applicable)"}
                  </span>
                  <input
                    type="text"
                    value={draft.relatedRecordId}
                    required={requiresRecord}
                    onChange={(event) =>
                      set("relatedRecordId", event.target.value)
                    }
                    className={fieldInput}
                  />
                  {fieldMessage("relatedRecordId")}
                </label>
              </div>
            )}
            <label className="block">
              <span className={fieldLabel}>Subject *</span>
              <input
                type="text"
                value={draft.subject}
                maxLength={120}
                required
                onChange={(event) => set("subject", event.target.value)}
                className={fieldInput}
              />
              {fieldMessage("subject")}
            </label>
            <label className="block">
              <span className={fieldLabel}>Description *</span>
              <textarea
                rows={3}
                value={draft.description}
                required
                onChange={(event) => set("description", event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
              {fieldMessage("description")}
            </label>
            <label className="block">
              <span className={fieldLabel}>Impact</span>
              <input
                type="text"
                value={draft.impact}
                onChange={(event) => set("impact", event.target.value)}
                className={fieldInput}
              />
              {fieldMessage("impact")}
            </label>
            <label className="block">
              <span className={fieldLabel}>
                Supporting file link (optional)
              </span>
              <input
                type="url"
                value={draft.attachmentUrl}
                placeholder="https://"
                onChange={(event) => set("attachmentUrl", event.target.value)}
                className={fieldInput}
              />
              {fieldMessage("attachmentUrl")}
              <span className="mt-1.5 block text-xs text-ink-muted">
                Do not upload passwords, OTPs, full card numbers or unnecessary
                guest data.
              </span>
            </label>
            {emergency ? (
              <label className="flex items-start gap-2.5 rounded-lg bg-[#fdf0e1] px-3 py-3 text-xs text-ink">
                <Checkbox
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                />
                I have read the emergency guidance above and still want to raise
                this with StayCity Support.
              </label>
            ) : null}
          </div>
          {emergency ? null : (
            <FormAlert error={submit.error} className="mt-4" />
          )}
          <div className="[&>div]:mt-5">
            <FormActions
              submitLabel="Submit request"
              onCancel={() => router.push(base)}
              onSubmit={() => submit.mutate()}
              pending={submit.isPending}
              disabled={!valid}
            />
          </div>
        </SettingsCard>

        <div className="flex flex-col gap-3">
          <SettingsCard>
            <CardHeader
              title="Submitted by"
              description="Your signed-in identity"
            />
            <SettingRows
              rows={
                personal
                  ? [
                      { label: "Name", value: name },
                      { label: "Scope", value: "Personal account" },
                      { label: "Property", value: "Not attached" },
                    ]
                  : [
                      { label: "Name", value: name },
                      { label: "Role", value: describeRoles(roles) },
                      { label: "Property", value: property.name },
                    ]
              }
            />
          </SettingsCard>
          {notice}
          <SettingsCard>
            <CardHeader title="Related actions" />
            <div className="mt-4">
              {personal ? (
                <LinkTile
                  href={`/properties/${routeKey}/settings/account`}
                  icon={LockKeyholeOpen}
                  title="My account"
                  description="Go to your personal settings"
                />
              ) : (
                <LinkTile
                  href={`/properties/${routeKey}/reservations`}
                  icon={ReceiptText}
                  title="Open reservations"
                  description="Find the source record"
                />
              )}
            </div>
            {personal ? null : (
              <SettingsLink href={`${base}/centre`} className="mt-4">
                Browse Help Centre
              </SettingsLink>
            )}
          </SettingsCard>
        </div>
      </div>

      <ResultModal
        result={result}
        subtitle={`StayCity Help & Support · ${personal ? "Personal account" : property.name}`}
        pending={check.isPending}
        checkError={checkError}
        onCheck={() => check.mutate()}
        onClose={closeModal}
      />
    </HelpPage>
  );
}
