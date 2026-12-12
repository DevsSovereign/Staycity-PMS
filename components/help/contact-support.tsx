"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock,
  LockKeyholeOpen,
  ReceiptText,
  X,
} from "lucide-react";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import type { Property } from "@/lib/data/properties";
import { getReservations } from "@/lib/data/reservations";
import {
  createSupportRequest,
  fileSizeLabel,
  nextSubmitOutcome,
  type SupportFile,
} from "@/lib/help/support-store";
import { useAccount } from "@/lib/settings/settings-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  FormActions,
  Notice,
  SelectField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  fieldInput,
  fieldLabel,
} from "../settings/settings-parts";
import { CardHeader, HelpPage, LinkTile, helpBase } from "./help-parts";

type Scope = "property" | "personal";

const urgentCategory = "Confirmed booking cannot be honoured";

const categories: Record<Scope, string[]> = {
  property: [
    "Availability or inventory discrepancy",
    urgentCategory,
    "Reservation or booking issue",
    "Payment or settlement issue",
    "Staff access issue",
    "Platform or technical problem",
  ],
  personal: [
    "My account or security",
    "Sign-in or password",
    "Notification preferences",
  ],
};

const scopeOptions: { value: Scope; label: string }[] = [
  { value: "property", label: "Property request" },
  { value: "personal", label: "Personal request" },
];

type Draft = {
  category: string;
  related: string;
  subject: string;
  description: string;
  impact: string;
  file: SupportFile | null;
};

const emptyDraft: Draft = {
  category: "",
  related: "",
  subject: "",
  description: "",
  impact: "",
  file: null,
};

type Result =
  | { kind: "idle" }
  | { kind: "unconfirmed" }
  | { kind: "saved"; reference: string }
  | { kind: "failed" };

function ScopeBanner({
  scope,
  propertyName,
  onChange,
}: {
  scope: Scope;
  propertyName: string;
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
                  className={cn(menuItemClasses, "justify-between text-[13px]")}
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
    </div>
  );
}

function ResultModal({
  result,
  subtitle,
  pending,
  onCheck,
  onClose,
  requestsHref,
  viewHref,
}: {
  result: Result;
  subtitle: string;
  pending: boolean;
  onCheck: () => void;
  onClose: () => void;
  requestsHref: string;
  viewHref: (reference: string) => string;
}) {
  const router = useRouter();
  if (result.kind !== "saved" && result.kind !== "unconfirmed") return null;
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
            ? `Your request is ${result.reference}`
            : "Submission not yet confirmed"}
        </p>
        <p className="mt-2 max-w-[440px] text-xs text-ink-muted">
          {saved
            ? "Your request is recorded. Track progress and reply to the Support team from Support requests."
            : "We have not confirmed whether this request was saved. Check its status before submitting again."}
        </p>
      </div>
      <ModalFooter>
        <ModalButton
          tone="secondary"
          onClick={() => router.push(requestsHref)}
          disabled={pending}
        >
          Back to requests
        </ModalButton>
        {saved ? (
          <ModalButton onClick={() => router.push(viewHref(result.reference))}>
            View request
          </ModalButton>
        ) : (
          <ModalButton onClick={onCheck} pending={pending}>
            Check request status
          </ModalButton>
        )}
      </ModalFooter>
    </Modal>
  );
}

export function ContactSupport({ property }: { property: Property }) {
  const router = useRouter();
  const account = useAccount();
  const base = helpBase(property.id);
  const [scope, setScope] = useState<Scope>(
    useSearchParams().get("scope") === "personal" ? "personal" : "property",
  );
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const personal = scope === "personal";
  const urgent = !personal && draft.category === urgentCategory;
  const reservations = getReservations(property.id);
  const relatedOptions = urgent
    ? reservations
        .filter((reservation) => reservation.status === "confirmed")
        .slice(0, 8)
        .map((reservation) => ({
          value: reservation.reference,
          label: `${reservation.reference} · Confirmed reservation`,
        }))
    : [
        { value: "", label: "Not applicable" },
        ...reservations.slice(0, 8).map((reservation) => ({
          value: reservation.reference,
          label: `${reservation.reference} · Reservation`,
        })),
      ];

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const valid =
    Boolean(draft.category) &&
    Boolean(draft.subject.trim()) &&
    Boolean(draft.description.trim()) &&
    Boolean(draft.impact.trim()) &&
    (!urgent || Boolean(draft.related));

  const save = () =>
    createSupportRequest({
      propertyId: personal ? null : property.id,
      scope: personal ? "Personal" : "Property",
      category: draft.category,
      related: personal ? null : draft.related || null,
      subject: draft.subject.trim(),
      description: draft.description.trim(),
      impact: draft.impact.trim(),
      file: draft.file,
      submittedBy: account.name,
      author: personal ? account.name : `${account.name} · ${property.role}`,
    });

  const submit = () =>
    startTransition(async () => {
      await wait(1100);
      if (nextSubmitOutcome() === "saved") {
        setResult({ kind: "saved", reference: save() });
        return;
      }
      setResult({ kind: "unconfirmed" });
    });

  const check = () =>
    startTransition(async () => {
      await wait(1000);
      setResult({ kind: "failed" });
    });

  const changeScope = (next: Scope) => {
    if (next === scope) return;
    setScope(next);
    setDraft((current) => ({ ...current, category: "", related: "" }));
    setResult({ kind: "idle" });
  };

  const closeModal = () => {
    if (result.kind === "saved") {
      setDraft(emptyDraft);
      setResult({ kind: "idle" });
      return;
    }
    setResult({ kind: "idle" });
  };

  const notice =
    result.kind === "failed" ? (
      <Notice tone="danger" title="Request not submitted" className="pb-6">
        We confirmed your request was not saved. Your entered details remain
        here. Try submitting again.
      </Notice>
    ) : personal ? (
      <Notice title="Private account assistance" className="pb-8">
        Do not include passwords, OTPs or other authentication secrets. Only
        authorised Support/security staff may access this case.
      </Notice>
    ) : urgent ? (
      <Notice tone="warning" title="Urgent issue" className="pb-6">
        For immediate danger, seek local emergency assistance first. This
        booking escalation requires management authority and uses the existing
        Support case.
      </Notice>
    ) : (
      <Notice title="Need immediate guidance?" className="pb-6">
        For normal cleaning or repairs, use Housekeeping or Maintenance. Contact
        StayCity for platform or booking issues.
      </Notice>
    );

  return (
    <HelpPage
      propertyId={property.id}
      crumb="Contact Support"
      title="Contact Support"
      description="Tell StayCity what happened. Your request will be handled by the appropriate team."
      tab="requests"
    >
      <ScopeBanner
        scope={scope}
        propertyName={property.name}
        onChange={changeScope}
      />

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard>
          <CardHeader title="Request information" />
          <div className="mt-3 flex flex-col gap-4">
            <SelectField
              label="What do you need help with? *"
              placeholder="Select a topic"
              value={draft.category}
              options={categories[scope].map((value) => ({
                value,
                label: value,
              }))}
              onChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  category: value,
                  related:
                    value === urgentCategory ||
                    current.category === urgentCategory
                      ? ""
                      : current.related,
                }))
              }
            />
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
              <SelectField
                label={
                  urgent
                    ? "Related reservation *"
                    : "Related record (if applicable)"
                }
                placeholder={
                  urgent ? "Select a confirmed reservation" : "Select a record"
                }
                value={draft.related}
                options={relatedOptions}
                onChange={(value) => set("related", value)}
              />
            )}
            <label className="block">
              <span className={fieldLabel}>Subject *</span>
              <input
                type="text"
                value={draft.subject}
                maxLength={120}
                onChange={(event) => set("subject", event.target.value)}
                className={fieldInput}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Description *</span>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(event) => set("description", event.target.value)}
                className={cn(fieldInput, "h-auto resize-none py-2.5")}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Impact *</span>
              <input
                type="text"
                value={draft.impact}
                onChange={(event) => set("impact", event.target.value)}
                className={fieldInput}
              />
            </label>
            <div>
              <p className={fieldLabel}>Supporting files (optional)</p>
              <div className="flex h-10 items-center justify-between gap-3 rounded-lg border border-line bg-[#f2f4f7] px-3 text-xs">
                {draft.file ? (
                  <span className="flex min-w-0 items-center gap-2 text-ink-muted">
                    <span className="truncate">
                      {draft.file.name} · {fileSizeLabel(draft.file.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => set("file", null)}
                      aria-label={`Remove ${draft.file.name}`}
                      className={cn(
                        "rounded text-ink-muted hover:text-ink",
                        focusRing,
                      )}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </span>
                ) : (
                  <span className="text-ink-muted">
                    Attach a file (optional)
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded font-semibold text-brand-600 hover:text-brand-700",
                    focusRing,
                  )}
                >
                  Add file
                  <ChevronRight
                    className="size-3.5"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*,.pdf"
                  aria-label="Supporting file"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) set("file", { name: file.name, size: file.size });
                    event.target.value = "";
                  }}
                />
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                Do not upload passwords, OTPs, full card numbers or unnecessary
                guest data.
              </p>
            </div>
          </div>
          <div className="[&>div]:mt-5">
            <FormActions
              submitLabel="Submit request"
              onCancel={() => router.push(base)}
              onSubmit={submit}
              pending={pending && result.kind !== "unconfirmed"}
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
                      { label: "Name", value: account.name },
                      { label: "Scope", value: "Personal account" },
                      { label: "Property", value: "Not attached" },
                    ]
                  : [
                      { label: "Name", value: account.name },
                      { label: "Role", value: property.role },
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
                  href={`/properties/${property.id}/settings/account`}
                  icon={LockKeyholeOpen}
                  title="My account"
                  description="Go to your personal settings"
                />
              ) : draft.related ? (
                <LinkTile
                  href={`/properties/${property.id}/reservations/${draft.related}`}
                  icon={ReceiptText}
                  title="Open reservation"
                  description="View the source record"
                />
              ) : (
                <LinkTile
                  href={`/properties/${property.id}/reservations`}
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
        pending={pending}
        onCheck={check}
        onClose={closeModal}
        requestsHref={`${base}/requests`}
        viewHref={(reference) => `${base}/requests/${reference}`}
      />
    </HelpPage>
  );
}
