"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import {
  ChevronRight,
  CircleAlert,
  FileSearch,
  LoaderCircle,
  ReceiptText,
  Search,
  X,
} from "lucide-react";
import type { Property } from "@/lib/data/properties";
import {
  activityTimeLabel,
  canSee,
  confirmResolution,
  fileSizeLabel,
  markRequestsLoaded,
  requestReopening,
  requestReview,
  requestTimeLabel,
  sendReply,
  sortByUpdate,
  useRequestsLoaded,
  useSupportRequests,
  type RequestScope,
  type RequestStatus,
  type SupportFile,
  type SupportMessage,
  type SupportRequest,
} from "@/lib/help/support-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton, primaryButton } from "../rooms/room-parts";
import {
  Notice,
  SelectField,
  SettingRows,
  SettingsCard,
  SettingsLink,
  StateCard,
  fieldInput,
  fieldLabel,
  stateAction,
} from "../settings/settings-parts";
import {
  CardHeader,
  HelpPage,
  RequestsTable,
  StatusPill,
  helpBase,
} from "./help-parts";

const pageSize = 8;

const statuses: RequestStatus[] = [
  "Submitted",
  "In progress",
  "Action needed",
  "Resolved",
  "Closed",
];

function isManager(property: Property) {
  return property.role === "Property Manager";
}

function CreateRequestButton({ propertyId }: { propertyId: string }) {
  return (
    <Link
      href={`${helpBase(propertyId)}/contact`}
      className={cn(primaryButton, "h-10 px-5 text-[13px]")}
    >
      Create request
    </Link>
  );
}

function RetryButton({ onRetry }: { onRetry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() =>
        startTransition(async () => {
          await wait(900);
          onRetry();
        })
      }
      className={stateAction}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
      ) : (
        "Try again"
      )}
    </button>
  );
}

function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="flex gap-1.5">
      {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
        <button
          key={number}
          type="button"
          onClick={() => onChange(number)}
          aria-current={number === page ? "page" : undefined}
          className={cn(
            "flex size-10 items-center justify-center rounded-lg text-[13px] font-semibold transition-colors",
            number === page
              ? "bg-brand-500 text-white"
              : "border border-line bg-surface text-brand-600 hover:bg-brand-50",
            focusRing,
          )}
        >
          {number}
        </button>
      ))}
    </nav>
  );
}

export function SupportRequests({ property }: { property: Property }) {
  const manager = isManager(property);
  const loaded = useRequestsLoaded();
  const all = useSupportRequests();
  const { name } = useAccount();
  const scopeOptions: { value: RequestScope; label: string }[] = manager
    ? [
        { value: "Property", label: "Property requests" },
        { value: "Property-side relay", label: "Property-side relays" },
        { value: "Personal", label: "Personal requests" },
      ]
    : [
        { value: "Property", label: "My property requests" },
        { value: "Personal", label: "Personal requests" },
      ];
  const [scope, setScope] = useState<RequestScope>("Property");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);

  const inScope = sortByUpdate(all).filter(
    (request) =>
      request.scope === scope && canSee(request, property.id, manager, name),
  );
  const categories = [...new Set(inScope.map((item) => item.categoryShort))];
  const needle = query.trim().toLowerCase();
  const filtered = inScope.filter(
    (request) =>
      (!needle ||
        request.subject.toLowerCase().includes(needle) ||
        request.reference.toLowerCase().includes(needle)) &&
      (status === "all" || request.status === status) &&
      (category === "all" || request.categoryShort === category),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const reset =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };
  const base = helpBase(property.id);

  const header = {
    propertyId: property.id,
    crumb: "Support requests",
    title: "Support requests",
    tab: "requests" as const,
    action: <CreateRequestButton propertyId={property.id} />,
  };

  if (!loaded) {
    return (
      <HelpPage
        {...header}
        description="Track requests you are authorised to view."
      >
        <StateCard
          icon={CircleAlert}
          title="Support requests unavailable"
          text="We could not retrieve your case list. Your requests and case history have not been changed."
          action={<RetryButton onRetry={markRequestsLoaded} />}
        />
      </HelpPage>
    );
  }

  const empty = (
    <StateCard
      icon={ReceiptText}
      title="No support requests yet"
      text="You have no visible requests for this property. Create a request when you need help from StayCity."
      action={
        <Link href={`${base}/contact`} className={stateAction}>
          Create request
        </Link>
      }
    />
  );

  const scopeSelect = (
    <SelectField
      label="Scope"
      value={scope}
      options={scopeOptions}
      onChange={(value) => {
        reset(setScope)(value as RequestScope);
        setStatus("all");
        setCategory("all");
      }}
    />
  );

  const table = (
    <>
      {visible.length ? (
        <RequestsTable
          propertyId={property.id}
          requests={visible}
          withCategory
        />
      ) : (
        <p className="mt-3 rounded-lg bg-[#f2f4f7] px-4 py-8 text-center text-[13px] text-ink-muted">
          No requests match these filters.
        </p>
      )}
      {filtered.length ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Showing {(current - 1) * pageSize + 1}–
            {(current - 1) * pageSize + visible.length} of {filtered.length}{" "}
            permitted requests
          </p>
          <Pagination page={current} pages={pages} onChange={setPage} />
        </div>
      ) : null}
    </>
  );

  if (!manager) {
    return (
      <HelpPage
        {...header}
        description="Track your requests and permitted shared cases."
      >
        <div className="mt-4 w-full sm:w-[240px]">{scopeSelect}</div>
        {inScope.length ? (
          <SettingsCard className="mt-4">
            <CardHeader
              title="My support requests"
              description={`${property.name} · ${inScope.length} record${inScope.length === 1 ? "" : "s"}`}
            />
            {table}
          </SettingsCard>
        ) : (
          empty
        )}
      </HelpPage>
    );
  }

  return (
    <HelpPage
      {...header}
      description="Track requests you are authorised to view for this property."
    >
      <SettingsCard className="mt-4">
        <CardHeader
          title="Property support requests"
          description={`${property.name} · ${filtered.length} record${filtered.length === 1 ? "" : "s"}`}
        />
        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <label className="block">
            <span className={fieldLabel}>Search</span>
            <span className="relative block">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => reset(setQuery)(event.target.value)}
                placeholder="Search subject or case reference"
                className={cn(fieldInput, "pl-9")}
              />
            </span>
          </label>
          {scopeSelect}
          <SelectField
            label="Status"
            value={status}
            options={[
              { value: "all", label: "All statuses" },
              ...statuses.map((value) => ({ value, label: value })),
            ]}
            onChange={reset(setStatus)}
          />
          <SelectField
            label="Category"
            value={category}
            options={[
              { value: "all", label: "All categories" },
              ...categories.map((value) => ({ value, label: value })),
            ]}
            onChange={reset(setCategory)}
          />
        </div>
        <div className="mt-4">{inScope.length ? table : null}</div>
        {inScope.length ? null : (
          <p className="mt-3 rounded-lg bg-[#f2f4f7] px-4 py-8 text-center text-[13px] text-ink-muted">
            No support requests in this scope yet.
          </p>
        )}
      </SettingsCard>
    </HelpPage>
  );
}

const messageTones = {
  requester: { box: "bg-[#f2f4f7]", author: "text-ink" },
  support: { box: "bg-[#e6f1fa]", author: "text-brand-600" },
  "support-muted": { box: "bg-[#f2f4f7]", author: "text-brand-600" },
};

function Message({ message }: { message: SupportMessage }) {
  const tone = messageTones[message.tone];
  return (
    <li className={cn("min-h-[88px] rounded-lg px-3.5 py-3", tone.box)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-xs font-semibold", tone.author)}>
          {message.author}
        </p>
        <time
          dateTime={message.at}
          className="shrink-0 text-[11px] text-ink-muted"
        >
          {requestTimeLabel(message.at)}
        </time>
      </div>
      <p className="mt-2 text-[13px] text-ink">{message.text}</p>
      {message.file ? (
        <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
          {message.file.name} · {fileSizeLabel(message.file.size)}
          <ChevronRight
            className="size-3.5"
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </p>
      ) : null}
    </li>
  );
}

function ReplyForm({
  reference,
  author,
}: {
  reference: string;
  author: string;
}) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<SupportFile | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const send = () =>
    startTransition(async () => {
      await wait(800);
      sendReply(reference, author, text.trim(), file);
      setText("");
      setFile(null);
      toast({
        title: "Reply sent",
        description: "StayCity Support can now see your response.",
      });
    });

  return (
    <div className="mt-5">
      <label className="block">
        <span className={fieldLabel}>Reply to StayCity Support</span>
        <textarea
          rows={3}
          value={text}
          disabled={pending}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type your response..."
          className={cn(fieldInput, "h-auto resize-none py-2.5")}
        />
      </label>
      {file ? (
        <p className="mt-2 inline-flex items-center gap-2 rounded-md bg-[#f2f4f7] px-2.5 py-1 text-xs text-ink-muted">
          {file.name} · {fileSizeLabel(file.size)}
          <button
            type="button"
            onClick={() => setFile(null)}
            aria-label={`Remove ${file.name}`}
            className={cn("rounded hover:text-ink", focusRing)}
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={cn(
            "inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          Attach supporting file
          <ChevronRight
            className="size-3.5"
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*,.pdf"
          aria-label="Supporting file"
          className="hidden"
          onChange={(event) => {
            const picked = event.target.files?.[0];
            if (picked) setFile({ name: picked.name, size: picked.size });
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={send}
          disabled={pending || !text.trim()}
          aria-busy={pending || undefined}
          className={cn(
            primaryButton,
            "h-10 w-[170px] text-[13px]",
            pending && "disabled:bg-brand-500",
          )}
        >
          {pending ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-label="Loading"
            />
          ) : (
            "Send reply"
          )}
        </button>
      </div>
    </div>
  );
}

function ActionButton({
  label,
  tone,
  onAction,
  done,
}: {
  label: string;
  tone: "primary" | "outline";
  onAction: () => void;
  done: { title: string; description: string };
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() =>
        startTransition(async () => {
          await wait(800);
          onAction();
          toast(done);
        })
      }
      className={cn(
        tone === "primary" ? primaryButton : outlineButton,
        "h-10 min-w-[150px] px-5 text-[13px]",
        tone === "outline" && "border-line",
        pending && tone === "primary" && "disabled:bg-brand-500",
      )}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" aria-label="Loading" />
      ) : (
        label
      )}
    </button>
  );
}

function ConversationFooter({
  request,
  author,
}: {
  request: SupportRequest;
  author: string;
}) {
  if (request.status === "Resolved") {
    return (
      <>
        <Notice tone="success" title="Resolution recorded" className="mt-5">
          Confirm if the issue is solved. If the issue persists, request review
          of this same case.
        </Notice>
        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <ActionButton
            label="Still need help"
            tone="outline"
            onAction={() => requestReview(request.reference)}
            done={{
              title: "Review requested",
              description: "StayCity Support will review this same case.",
            }}
          />
          <ActionButton
            label="Confirm resolution"
            tone="primary"
            onAction={() => confirmResolution(request.reference)}
            done={{
              title: "Resolution confirmed",
              description: `${request.reference} is now closed.`,
            }}
          />
        </div>
      </>
    );
  }
  if (request.status === "Closed") {
    return (
      <>
        <Notice title="Request closed" className="mt-5">
          The conversation is retained. If the issue is unresolved, request
          reopening through the approved case workflow.
        </Notice>
        <div className="mt-6">
          <ActionButton
            label="Request reopening"
            tone="outline"
            onAction={() => requestReopening(request.reference)}
            done={{
              title: "Reopening requested",
              description: `StayCity Support will review ${request.reference}.`,
            }}
          />
        </div>
      </>
    );
  }
  return <ReplyForm reference={request.reference} author={author} />;
}

function Timeline({ items }: { items: SupportRequest["activity"] }) {
  return (
    <ol className="mt-4">
      {items.map((item, index) => (
        <li key={item.id} className="relative flex gap-3 pb-3 last:pb-0">
          {index < items.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute top-3 bottom-0 left-[3.5px] w-px bg-brand-500/40"
            />
          ) : null}
          <span
            aria-hidden="true"
            className="relative mt-1.5 size-2 shrink-0 rounded-full bg-brand-500"
          />
          <div>
            <p className="text-xs font-semibold text-ink">{item.title}</p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              {activityTimeLabel(item.at)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Frame({
  propertyId,
  children,
}: {
  propertyId: string;
  children: ReactNode;
}) {
  return (
    <HelpPage
      propertyId={propertyId}
      crumb="Support request details"
      title="Support request details"
      description="Follow the request and communicate with the StayCity Support team."
      tab="requests"
    >
      {children}
    </HelpPage>
  );
}

const scopeLabels: Record<RequestScope, string> = {
  Property: "Property request",
  Personal: "Personal request",
  "Property-side relay": "Property-side relay",
};

export function SupportRequestDetail({
  property,
  reference,
}: {
  property: Property;
  reference: string;
}) {
  const account = useAccount();
  const base = helpBase(property.id);
  const request = useSupportRequests().find(
    (item) =>
      item.reference === reference &&
      canSee(item, property.id, isManager(property), account.name),
  );

  if (!request) {
    return (
      <Frame propertyId={property.id}>
        <StateCard
          icon={FileSearch}
          title="Request not found"
          text="This request does not exist or is not available to your account for this property."
          action={
            <Link href={`${base}/requests`} className={stateAction}>
              Back to requests
            </Link>
          }
        />
      </Frame>
    );
  }

  const personal = request.scope === "Personal";
  const author = personal ? account.name : `${account.name} · ${property.role}`;

  return (
    <Frame propertyId={property.id}>
      <SettingsCard className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">
            {request.reference} · {request.subject}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {scopeLabels[request.scope]} ·{" "}
            {personal ? "Personal account" : property.name}
          </p>
        </div>
        <StatusPill status={request.status} />
      </SettingsCard>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard className="lg:min-h-[420px]">
          <CardHeader
            title="Conversation"
            description="Recorded communication with StayCity Support"
          />
          <ul className="mt-3 flex flex-col gap-3">
            {request.messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
          </ul>
          <ConversationFooter request={request} author={author} />
        </SettingsCard>
        <div className="flex flex-col gap-3">
          <SettingsCard>
            <CardHeader title="Request information" />
            <SettingRows
              rows={[
                { label: "Category", value: request.category },
                request.origin
                  ? { label: "Origin", value: request.origin }
                  : { label: "Submitted by", value: request.submittedBy },
                { label: "Scope", value: request.scope },
                {
                  label: "Related record",
                  value: request.related ?? "Not applicable",
                },
              ]}
            />
            {request.relatedPath ? (
              <SettingsLink
                href={`/properties/${property.id}/${request.relatedPath}`}
                className="mt-4"
              >
                View related record
              </SettingsLink>
            ) : null}
          </SettingsCard>
          <SettingsCard>
            <CardHeader
              title="Activity history"
              description="Only requester-visible updates"
            />
            <Timeline items={request.activity} />
          </SettingsCard>
        </div>
      </div>
    </Frame>
  );
}
