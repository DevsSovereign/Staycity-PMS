"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CircleAlert, LoaderCircle, ReceiptText, Search } from "lucide-react";
import { FormAlert } from "@/components/ui/form-alert";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import {
  supportApi,
  supportKeys,
  supportStatuses,
  type SupportCase,
  type SupportReply,
  type SupportStatus,
} from "@/lib/api/settings";
import type { UploadedFile } from "@/lib/api/upload";
import { useOperationReference } from "@/lib/api/use-operation";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { requiredPermissions } from "@/lib/navigation/route-access";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { outlineButton, primaryButton } from "../rooms/room-parts";
import {
  Notice,
  QueryState,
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
  SupportAttachmentField,
  activityTimeLabel,
  keyLabel,
  requestTimeLabel,
  useHelpBase,
} from "./help-parts";

const pageSize = 8;

function CreateRequestButton() {
  return (
    <Link
      href={`${useHelpBase()}/contact`}
      className={cn(primaryButton, "h-10 px-5 text-[13px]")}
    >
      Create request
    </Link>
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

export function SupportRequests() {
  const { propertyId, property } = useWorkspace();
  const base = useHelpBase();
  const [query, setQuery] = useState("");
  const search = useDebouncedValue(query.trim());
  const [status, setStatus] = useState<"all" | SupportStatus>("all");
  const [page, setPage] = useState(1);
  const filterKey = `${search}|${status}`;
  const [pageKey, setPageKey] = useState(filterKey);
  if (pageKey !== filterKey) {
    setPageKey(filterKey);
    setPage(1);
  }

  const listQuery = {
    page,
    pageSize,
    search: search || undefined,
    status: status === "all" ? undefined : status,
  };
  const casesQuery = useQuery({
    queryKey: supportKeys.cases(propertyId, listQuery),
    queryFn: () => supportApi.cases(propertyId, listQuery),
    placeholderData: keepPreviousData,
  });
  const data = casesQuery.data;
  const total = data?.pagination.total ?? 0;
  const pages = Math.max(1, data?.pagination.totalPages ?? 1);
  const current = Math.min(page, pages);
  const filtered = Boolean(search) || status !== "all";

  const header = {
    crumb: "Support requests",
    title: "Support requests",
    tab: "requests" as const,
    action: <CreateRequestButton />,
    description: "Track requests you are authorised to view for this property.",
  };

  if (!data) {
    return (
      <HelpPage {...header}>
        <QueryState query={casesQuery} />
      </HelpPage>
    );
  }

  if (!data.available) {
    return (
      <HelpPage {...header}>
        <StateCard
          icon={CircleAlert}
          title="Support requests unavailable"
          text={data.message ?? ""}
          action={
            <Link href={`${base}/contact`} className={stateAction}>
              Create request
            </Link>
          }
        />
      </HelpPage>
    );
  }

  if (!filtered && total === 0) {
    return (
      <HelpPage {...header}>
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
      </HelpPage>
    );
  }

  return (
    <HelpPage {...header}>
      <SettingsCard className="mt-4">
        <CardHeader
          title="Support requests"
          description={`${property.name} · ${total} record${total === 1 ? "" : "s"}`}
        />
        <div className="mt-3 grid gap-3 md:grid-cols-[1.4fr_1fr]">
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
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search subject or case reference"
                className={cn(fieldInput, "pl-9")}
              />
            </span>
          </label>
          <SelectField
            label="Status"
            value={status}
            options={[
              { value: "all", label: "All statuses" },
              ...supportStatuses.map((value) => ({ value, label: value })),
            ]}
            onChange={(value) => setStatus(value as "all" | SupportStatus)}
          />
        </div>
        <div className="mt-4">
          {data.items.length ? (
            <RequestsTable requests={data.items} withCategory />
          ) : (
            <p className="mt-3 rounded-lg bg-[#f2f4f7] px-4 py-8 text-center text-[13px] text-ink-muted">
              No requests match these filters.
            </p>
          )}
          {total > 0 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                Showing {(current - 1) * pageSize + 1}–
                {(current - 1) * pageSize + data.items.length} of {total}{" "}
                permitted requests
              </p>
              <Pagination page={current} pages={pages} onChange={setPage} />
            </div>
          ) : null}
        </div>
      </SettingsCard>
    </HelpPage>
  );
}

function Message({
  author,
  fromSupport,
  at,
  body,
  attachmentUrl,
}: {
  author: string;
  fromSupport: boolean;
  at: string | null;
  body: string;
  attachmentUrl: string | null;
}) {
  return (
    <li
      className={cn(
        "min-h-[88px] rounded-lg px-3.5 py-3",
        fromSupport ? "bg-[#e6f1fa]" : "bg-[#f2f4f7]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            "text-xs font-semibold",
            fromSupport ? "text-brand-600" : "text-ink",
          )}
        >
          {author}
        </p>
        {at ? (
          <time dateTime={at} className="shrink-0 text-[11px] text-ink-muted">
            {requestTimeLabel(at)}
          </time>
        ) : null}
      </div>
      <p className="mt-2 text-[13px] whitespace-pre-line text-ink">{body}</p>
      {attachmentUrl ? (
        <a
          href={attachmentUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "mt-3 inline-flex items-center gap-1 rounded text-xs font-semibold text-brand-600 hover:text-brand-700",
            focusRing,
          )}
        >
          View attachment
        </a>
      ) : null}
    </li>
  );
}

function useInvalidateCase(caseId: string) {
  const { propertyId } = useWorkspace();
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: supportKeys.detail(propertyId, caseId),
      }),
      queryClient.invalidateQueries({
        queryKey: ["support", propertyId, "cases"],
      }),
    ]);
}

function ReplyForm({ caseId }: { caseId: string }) {
  const { propertyId } = useWorkspace();
  const op = useOperationReference("OP-REPLY");
  const invalidate = useInvalidateCase(caseId);
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<UploadedFile | null>(null);
  const optionsQuery = useQuery({
    queryKey: supportKeys.options(propertyId),
    queryFn: () => supportApi.options(propertyId),
  });

  const send = useMutation({
    mutationFn: () =>
      supportApi.reply(propertyId, caseId, {
        body: body.trim(),
        attachmentUrl: attachment?.url,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      setBody("");
      setAttachment(null);
      void invalidate();
      toast({
        title: "Reply sent",
        description: "StayCity Support can now see your response.",
      });
    },
    onError: (error) => op.settle(error),
  });
  const pending = send.isPending;

  return (
    <div className="mt-5">
      <label className="block">
        <span className={fieldLabel}>Reply to StayCity Support</span>
        <textarea
          rows={3}
          value={body}
          disabled={pending}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Type your response..."
          className={cn(fieldInput, "h-auto resize-none py-2.5")}
        />
        {fieldError(send.error, "body") ? (
          <span
            role="alert"
            className="mt-1.5 block text-xs font-medium text-danger"
          >
            {fieldError(send.error, "body")}
          </span>
        ) : null}
      </label>
      <SupportAttachmentField
        className="mt-3"
        value={attachment}
        onChange={setAttachment}
        disabled={pending}
        error={fieldError(send.error, "attachmentUrl")}
        note={optionsQuery.data?.attachmentNote}
      />
      <FormAlert error={send.error} className="mt-3" />
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => send.mutate()}
          disabled={pending || !body.trim()}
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

type ResolutionAction = "CONFIRM_RESOLVED" | "REQUEST_FURTHER_REVIEW";

function ResolutionActions({
  caseId,
  reference,
  closed,
}: {
  caseId: string;
  reference: string;
  closed: boolean;
}) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateCase(caseId);
  const resolve = useMutation({
    mutationFn: (action: ResolutionAction) =>
      supportApi.resolve(propertyId, caseId, { action }),
    onSuccess: (_, action) => {
      void invalidate();
      toast(
        action === "CONFIRM_RESOLVED"
          ? {
              title: "Resolution confirmed",
              description: `${reference} has been confirmed as resolved.`,
            }
          : {
              title: closed ? "Reopening requested" : "Review requested",
              description: `StayCity Support will review ${reference}.`,
            },
      );
    },
  });

  const button = (
    action: ResolutionAction,
    label: string,
    tone: "primary" | "outline",
  ) => {
    const pending = resolve.isPending && resolve.variables === action;
    return (
      <button
        type="button"
        disabled={resolve.isPending}
        aria-busy={pending || undefined}
        onClick={() => resolve.mutate(action)}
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
  };

  return (
    <>
      <FormAlert error={resolve.error} className="mt-4" />
      {closed ? (
        <div className="mt-6">
          {button("REQUEST_FURTHER_REVIEW", "Request reopening", "outline")}
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap justify-between gap-3">
          {button("REQUEST_FURTHER_REVIEW", "Still need help", "outline")}
          {button("CONFIRM_RESOLVED", "Confirm resolution", "primary")}
        </div>
      )}
    </>
  );
}

function ConversationFooter({ request }: { request: SupportCase }) {
  if (request.status === "Resolved") {
    return (
      <>
        <Notice tone="success" title="Resolution recorded" className="mt-5">
          Confirm if the issue is solved. If the issue persists, request review
          of this same case.
        </Notice>
        <ResolutionActions
          caseId={request.id}
          reference={request.reference}
          closed={false}
        />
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
        <ResolutionActions
          caseId={request.id}
          reference={request.reference}
          closed
        />
      </>
    );
  }
  return <ReplyForm caseId={request.id} />;
}

function Timeline({ items }: { items: SupportCase["activity"] }) {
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

function Frame({ children }: { children: ReactNode }) {
  return (
    <HelpPage
      crumb="Support request details"
      title="Support request details"
      description="Follow the request and communicate with the StayCity Support team."
      tab="requests"
    >
      {children}
    </HelpPage>
  );
}

const relatedRoutes: Record<string, string> = {
  RESERVATION: "reservations",
};

export function SupportRequestDetail({ caseId }: { caseId: string }) {
  const { propertyId, routeKey, property, can } = useWorkspace();
  const caseQuery = useQuery({
    queryKey: supportKeys.detail(propertyId, caseId),
    queryFn: () => supportApi.get(propertyId, caseId),
  });
  const request = caseQuery.data;

  if (!request) {
    return (
      <Frame>
        <QueryState query={caseQuery} />
      </Frame>
    );
  }

  const relatedPath = request.relatedRecordType
    ? relatedRoutes[request.relatedRecordType.toUpperCase()]
    : undefined;
  const relatedRoute =
    relatedPath && requiredPermissions(relatedPath).every(can)
      ? relatedPath
      : undefined;
  const messages: SupportReply[] = [
    ...(request.description
      ? [
          {
            id: "description",
            author: request.submittedBy,
            fromSupport: false,
            body: request.description,
            at: request.createdAt,
            attachmentUrl: null,
          },
        ]
      : []),
    ...request.replies,
  ];

  return (
    <Frame>
      <SettingsCard className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink">
            {request.reference} · {request.subject}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {request.scope ? `${keyLabel(request.scope)} · ` : ""}
            {request.personal ? "Personal account" : property.name}
          </p>
        </div>
        {request.status ? <StatusPill status={request.status} /> : null}
      </SettingsCard>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SettingsCard className="lg:min-h-[420px]">
          <CardHeader
            title="Conversation"
            description="Recorded communication with StayCity Support"
          />
          <ul className="mt-3 flex flex-col gap-3">
            {messages.map((message) => (
              <Message
                key={message.id}
                author={
                  message.author ??
                  (message.fromSupport ? "StayCity Support" : "You")
                }
                fromSupport={message.fromSupport}
                at={message.at}
                body={message.body}
                attachmentUrl={message.attachmentUrl}
              />
            ))}
          </ul>
          <ConversationFooter request={request} />
        </SettingsCard>
        <div className="flex flex-col gap-3">
          <SettingsCard>
            <CardHeader title="Request information" />
            <SettingRows
              rows={[
                { label: "Category", value: keyLabel(request.category) },
                ...(request.reason
                  ? [{ label: "Reason", value: keyLabel(request.reason) }]
                  : []),
                ...(request.submittedBy
                  ? [{ label: "Submitted by", value: request.submittedBy }]
                  : []),
                ...(request.scope
                  ? [{ label: "Scope", value: keyLabel(request.scope) }]
                  : []),
                ...(request.impact
                  ? [{ label: "Impact", value: request.impact }]
                  : []),
                {
                  label: "Related record",
                  value: request.relatedRecordId
                    ? `${keyLabel(request.relatedRecordType)} · ${request.relatedRecordId}`
                    : "Not applicable",
                },
              ]}
            />
            {relatedRoute && request.relatedRecordId ? (
              <SettingsLink
                href={`/properties/${routeKey}/${relatedRoute}/${encodeURIComponent(request.relatedRecordId)}`}
                className="mt-4"
              >
                View related record
              </SettingsLink>
            ) : null}
          </SettingsCard>
          {request.activity.length ? (
            <SettingsCard>
              <CardHeader
                title="Activity history"
                description="Only requester-visible updates"
              />
              <Timeline items={request.activity} />
            </SettingsCard>
          ) : null}
        </div>
      </div>
    </Frame>
  );
}
