"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { GuestsPageFrame } from "@/components/guests/guests-page-frame";
import {
  GuestsEmptyState,
  formatGuestDateTime,
} from "@/components/guests/guests-ui";
import {
  useAddGuestRequestUpdate,
  useCreateGuestRequest,
  useEscalateGuestRequest,
  useGuestRequest,
  useGuestRequestOptions,
  useGuestRequests,
  useRouteGuestRequest,
} from "@/components/guests/use-guest-requests";
import { Pagination } from "@/components/reservations/pagination";
import { buttonClasses } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { FormAlert } from "@/components/ui/form-alert";
import { LoadError } from "@/components/ui/load-error";
import { Modal, ModalButton } from "@/components/ui/modal";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { fieldError } from "@/lib/api/errors";
import type { GuestRequestOptions, Option } from "@/lib/api/guests";
import { humanize } from "@/lib/api/labels";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";

const PAGE_SIZE = 10;

const selectClasses =
  "h-10 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none hover:border-line-strong focus:border-brand-500";

const fieldClasses =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500";

const textareaClasses =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none placeholder:text-ink-placeholder focus:border-brand-500";

const labelClasses = "mb-1.5 block text-[13px] font-semibold text-ink";

const emptyOptions: GuestRequestOptions = {
  categories: [],
  priorities: [],
  teams: [],
  escalationReasons: [],
  statuses: [],
  origins: [],
};

function optionLabel(option: Option) {
  return option.label === option.value ? humanize(option.value) : option.label;
}

function labelFor(options: Option[], value: string | null) {
  if (!value) return "";
  const match = options.find((option) => option.value === value);
  return match ? optionLabel(match) : humanize(value);
}

function OptionList({ options }: { options: Option[] }) {
  return (
    <>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {optionLabel(option)}
        </option>
      ))}
    </>
  );
}

function Pill({ value, tone }: { value: string | null; tone?: string }) {
  if (!value) return <span className="text-ink-muted">—</span>;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap",
        tone ?? "bg-canvas text-ink-muted",
      )}
    >
      {humanize(value)}
    </span>
  );
}

function priorityTone(value: string | null) {
  if (value === "URGENT") return "bg-danger/10 text-danger";
  if (value === "HIGH") return "bg-amber-50 text-amber-700";
  return undefined;
}

function statusTone(value: string | null) {
  if (value === "NEW") return "bg-brand-50 text-brand-700";
  if (value === "IN_PROGRESS") return "bg-purple-50 text-purple-600";
  if (value === "WAITING_FOR_SUPPORT" || value === "AWAITING_GUEST")
    return "bg-amber-50 text-amber-700";
  if (value === "RESOLVED") return "bg-success-50 text-success";
  return undefined;
}

function Breadcrumb({ routeKey }: { routeKey: string }) {
  return (
    <nav className="text-[13px] text-ink-muted">
      <Link
        href={`/properties/${routeKey}/guest-services`}
        className="font-semibold text-brand-600 hover:text-brand-700"
      >
        Guests
      </Link>
      <span className="mx-1.5">/</span>
      <span>Guest requests</span>
    </nav>
  );
}

export function GuestRequestsOverview() {
  const { routeKey, can } = useWorkspace();
  const canWrite = can("guestservice.write");
  const optionsQuery = useGuestRequestOptions();
  const options = optionsQuery.data ?? emptyOptions;

  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [history, setHistory] = useState(false);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);

  const filterKey = `${search}|${status}|${category}|${priority}|${history}`;
  const [pageFilterKey, setPageFilterKey] = useState(filterKey);
  if (pageFilterKey !== filterKey) {
    setPageFilterKey(filterKey);
    setPage(1);
  }

  const requests = useGuestRequests({
    search: search || undefined,
    status: status || undefined,
    category: category || undefined,
    priority: priority || undefined,
    history: history || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const items = requests.data?.items ?? [];
  const total = requests.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, requests.data?.pagination.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);
  const filtered = Boolean(search || status || category || priority);

  const clearFilters = () => {
    setQuery("");
    setStatus("");
    setCategory("");
    setPriority("");
  };

  return (
    <GuestsPageFrame
      title="Guest requests"
      description="Track guest requests, route them to the right team and escalate to StayCity Support."
      backLink={<Breadcrumb routeKey={routeKey} />}
      actions={
        canWrite ? (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className={buttonClasses({
              size: "sm",
              className: "h-10 px-4 text-[13px]",
            })}
          >
            New request
          </button>
        ) : null
      }
    >
      {!can("guestservice.read") ? null : (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center">
            <div className="inline-flex shrink-0 rounded-lg border border-line p-0.5">
              {[
                { value: false, label: "Open" },
                { value: true, label: "History" },
              ].map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setHistory(tab.value)}
                  className={cn(
                    "h-9 rounded-md px-3 text-[13px] font-semibold",
                    history === tab.value
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <label className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-placeholder"
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by subject, guest or reference"
                className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-placeholder hover:border-line-strong focus:border-brand-500"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={selectClasses}
                aria-label="Status"
              >
                <option value="">All statuses</option>
                <OptionList options={options.statuses} />
              </select>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={selectClasses}
                aria-label="Category"
              >
                <option value="">All categories</option>
                <OptionList options={options.categories} />
              </select>
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                className={selectClasses}
                aria-label="Priority"
              >
                <option value="">All priorities</option>
                <OptionList options={options.priorities} />
              </select>
            </div>
          </div>

          {requests.isError ? (
            <LoadError
              error={requests.error}
              onRetry={() => requests.refetch()}
              retrying={requests.isFetching}
            />
          ) : requests.isPending ? (
            <PageSpinner />
          ) : total === 0 && !filtered ? (
            <GuestsEmptyState
              title={history ? "No past requests" : "No open requests"}
              description={
                history
                  ? "Requests that have been dealt with appear here."
                  : "Guest requests recorded at this property appear here."
              }
            />
          ) : items.length === 0 ? (
            <GuestsEmptyState
              icon="search"
              title="No requests match your search"
              description="Check your search or clear filters to see other requests."
            >
              <button
                type="button"
                onClick={clearFilters}
                className={buttonClasses({
                  size: "sm",
                  className: "h-10 px-4 text-[13px]",
                })}
              >
                Clear filters
              </button>
            </GuestsEmptyState>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-[13px]">
                  <thead className="bg-canvas text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Request</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Priority</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Guest</th>
                      <th className="px-4 py-3 font-semibold">Received</th>
                      <th className="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-t border-line hover:bg-canvas/60"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">
                            {item.subject}
                          </p>
                          <p className="text-[12px] text-ink-muted">
                            {[
                              item.reference,
                              labelFor(options.teams, item.team),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-ink">
                          {labelFor(options.categories, item.category) || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Pill
                            value={item.priority}
                            tone={priorityTone(item.priority)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Pill
                            value={item.status}
                            tone={statusTone(item.status)}
                          />
                        </td>
                        <td className="px-4 py-3 text-ink">
                          <p>{item.guestName ?? "—"}</p>
                          {item.reservationReference || item.room ? (
                            <p className="text-[12px] text-ink-muted">
                              {[item.reservationReference, item.room]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-ink">
                          {formatGuestDateTime(item.receivedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setViewing(item.id)}
                            className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"
                          >
                            View
                            <ChevronRight
                              className="size-4"
                              aria-hidden="true"
                            />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-ink-muted">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {(currentPage - 1) * PAGE_SIZE + items.length} of {total}{" "}
                  requests
                </p>
                <Pagination
                  page={currentPage}
                  pageCount={totalPages}
                  onChange={setPage}
                />
              </div>
            </>
          )}
        </section>
      )}

      {creating ? (
        <NewGuestRequestModal
          options={options}
          optionsError={optionsQuery.error}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            if (id) setViewing(id);
          }}
        />
      ) : null}
      {viewing ? (
        <GuestRequestModal
          requestId={viewing}
          options={options}
          onClose={() => setViewing(null)}
        />
      ) : null}
    </GuestsPageFrame>
  );
}

function NewGuestRequestModal({
  options,
  optionsError,
  onClose,
  onCreated,
}: {
  options: GuestRequestOptions;
  optionsError: unknown;
  onClose: () => void;
  onCreated: (id: string | null) => void;
}) {
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [origin, setOrigin] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [guestName, setGuestName] = useState("");
  const [receivedAt, setReceivedAt] = useState("");
  const create = useCreateGuestRequest();
  const categoryNote = options.categories.find(
    (option) => option.value === category,
  )?.note;

  const submit = () =>
    create.mutate(
      {
        category,
        subject: subject.trim(),
        description: description.trim(),
        priority: priority || undefined,
        origin: origin || undefined,
        guestName: guestName.trim() || undefined,
        receivedAt: receivedAt ? new Date(receivedAt).toISOString() : undefined,
      },
      {
        onSuccess: (created) => {
          toast({
            title: "Guest request recorded",
            description: created.notice ?? undefined,
          });
          onCreated(created.id || null);
        },
      },
    );

  return (
    <Modal
      onClose={onClose}
      title="New guest request"
      description="Record a request or issue raised by a guest."
      size="md"
      busy={create.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={create.error ?? optionsError} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelClasses}>Category *</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
              className={cn(selectClasses, "w-full")}
            >
              <option value="">Select category</option>
              <OptionList options={options.categories} />
            </select>
            {categoryNote ? (
              <span className="mt-1.5 block text-[12px] text-ink-muted">
                {categoryNote}
              </span>
            ) : null}
            <FieldError
              id="request-category-error"
              message={fieldError(create.error, "category")}
            />
          </label>
          <label className="block">
            <span className={labelClasses}>Priority</span>
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className={cn(selectClasses, "w-full")}
            >
              <option value="">Default</option>
              <OptionList options={options.priorities} />
            </select>
            <FieldError
              id="request-priority-error"
              message={fieldError(create.error, "priority")}
            />
          </label>
        </div>
        <label className="block">
          <span className={labelClasses}>Subject *</span>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
            className={fieldClasses}
          />
          <FieldError
            id="request-subject-error"
            message={fieldError(create.error, "subject")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Description *</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            required
            className={textareaClasses}
          />
          <FieldError
            id="request-description-error"
            message={fieldError(create.error, "description")}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelClasses}>Guest name</span>
            <input
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
              className={fieldClasses}
            />
            <FieldError
              id="request-guest-error"
              message={fieldError(create.error, "guestName")}
            />
          </label>
          <label className="block">
            <span className={labelClasses}>Received at</span>
            <input
              type="datetime-local"
              value={receivedAt}
              onChange={(event) => setReceivedAt(event.target.value)}
              className={fieldClasses}
            />
            <FieldError
              id="request-received-error"
              message={fieldError(create.error, "receivedAt")}
            />
          </label>
        </div>
        {options.origins.length > 0 ? (
          <label className="block">
            <span className={labelClasses}>Received via</span>
            <select
              value={origin}
              onChange={(event) => setOrigin(event.target.value)}
              className={cn(selectClasses, "w-full")}
            >
              <option value="">Select channel</option>
              <OptionList options={options.origins} />
            </select>
          </label>
        ) : null}
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onClose}
            disabled={create.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={submit}
            pending={create.isPending}
            disabled={!category || !subject.trim() || !description.trim()}
          >
            Record request
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

type DetailMode = "view" | "update" | "route" | "escalate";

export function GuestRequestModal({
  requestId,
  options,
  onClose,
}: {
  requestId: string;
  options: GuestRequestOptions;
  onClose: () => void;
}) {
  const { can } = useWorkspace();
  const canWrite = can("guestservice.write");
  const detail = useGuestRequest(requestId);
  const [mode, setMode] = useState<DetailMode>("view");
  const request = detail.data;
  const title = request?.subject || "Guest request";
  const description = request
    ? [request.reference, labelFor(options.categories, request.category)]
        .filter(Boolean)
        .join(" · ")
    : undefined;

  if (mode !== "view" && request) {
    const back = () => setMode("view");
    if (mode === "update") {
      return (
        <UpdateForm
          requestId={requestId}
          title={title}
          description={description}
          options={options}
          onClose={onClose}
          onDone={back}
        />
      );
    }
    if (mode === "route") {
      return (
        <RouteForm
          requestId={requestId}
          suggestedTeam={
            options.categories.find(
              (option) => option.value === request.category,
            )?.suggestedTeam ?? ""
          }
          title={title}
          description={description}
          options={options}
          onClose={onClose}
          onDone={back}
        />
      );
    }
    return (
      <EscalateForm
        requestId={requestId}
        title={title}
        description={description}
        options={options}
        onClose={onClose}
        onDone={back}
      />
    );
  }

  return (
    <Modal onClose={onClose} title={title} description={description} size="lg">
      {detail.isError ? (
        <LoadError
          error={detail.error}
          onRetry={() => detail.refetch()}
          retrying={detail.isFetching}
          className="py-10"
        />
      ) : !request ? (
        <PageSpinner />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Pill value={request.status} tone={statusTone(request.status)} />
            <Pill
              value={request.priority}
              tone={priorityTone(request.priority)}
            />
            {request.team ? <Pill value={request.team} /> : null}
          </div>
          {request.notice ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] leading-5 text-amber-900">
              {request.notice}
            </div>
          ) : null}
          <dl className="grid gap-3 text-[13px] sm:grid-cols-3">
            <div>
              <dt className="text-ink-muted">Guest</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {request.guestName ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Reservation / room</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {[request.reservationReference, request.room]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Received</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {formatGuestDateTime(request.receivedAt)}
              </dd>
            </div>
          </dl>
          {request.description ? (
            <p className="rounded-lg bg-canvas/50 px-3 py-3 text-[13px] leading-5 text-ink">
              {request.description}
            </p>
          ) : null}
          <div>
            <h3 className="mb-2 text-sm font-bold text-ink">Updates</h3>
            {request.updates.length === 0 ? (
              <p className="text-[13px] text-ink-muted">No updates yet.</p>
            ) : (
              <ul className="max-h-[260px] space-y-2 overflow-y-auto">
                {request.updates.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-line bg-canvas/40 px-3 py-2.5"
                  >
                    <p className="text-[13px] leading-5 text-ink">
                      {entry.body}
                    </p>
                    {entry.resolutionNote ? (
                      <p className="mt-1 text-[12px] text-ink-muted">
                        Resolution: {entry.resolutionNote}
                      </p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {[
                        entry.author,
                        entry.status ? humanize(entry.status) : null,
                        entry.createdAt
                          ? formatGuestDateTime(entry.createdAt)
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {canWrite ? (
              <>
                <ModalButton
                  tone="secondary"
                  onClick={() => setMode("escalate")}
                >
                  Escalate
                </ModalButton>
                <ModalButton tone="secondary" onClick={() => setMode("route")}>
                  Route to team
                </ModalButton>
                <ModalButton tone="secondary" onClick={() => setMode("update")}>
                  Add update
                </ModalButton>
              </>
            ) : null}
            <ModalButton onClick={onClose}>Done</ModalButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

type FormProps = {
  requestId: string;
  title: string;
  description?: string;
  options: GuestRequestOptions;
  onClose: () => void;
  onDone: () => void;
};

function UpdateForm({
  requestId,
  title,
  description,
  options,
  onClose,
  onDone,
}: FormProps) {
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");
  const update = useAddGuestRequestUpdate(requestId);
  const resolving = status === "RESOLVED" || status === "CLOSED";

  return (
    <Modal
      onClose={onClose}
      title={title}
      description={description}
      size="md"
      busy={update.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={update.error} />
        <label className="block">
          <span className={labelClasses}>Update *</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            required
            className={textareaClasses}
          />
          <FieldError
            id="update-body-error"
            message={fieldError(update.error, "body")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Change status</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={cn(selectClasses, "w-full")}
          >
            <option value="">Keep current status</option>
            <OptionList options={options.statuses} />
          </select>
          <FieldError
            id="update-status-error"
            message={fieldError(update.error, "status")}
          />
        </label>
        {resolving ? (
          <label className="block">
            <span className={labelClasses}>Resolution note</span>
            <textarea
              value={resolutionNote}
              onChange={(event) => setResolutionNote(event.target.value)}
              rows={3}
              className={textareaClasses}
            />
            <FieldError
              id="update-resolution-error"
              message={fieldError(update.error, "resolutionNote")}
            />
          </label>
        ) : null}
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onDone}
            disabled={update.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() =>
              update.mutate(
                {
                  body: body.trim(),
                  status: status || undefined,
                  resolutionNote:
                    resolving && resolutionNote.trim()
                      ? resolutionNote.trim()
                      : undefined,
                },
                { onSuccess: onDone },
              )
            }
            pending={update.isPending}
            disabled={!body.trim()}
          >
            Save update
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function RouteForm({
  requestId,
  suggestedTeam,
  title,
  description,
  options,
  onClose,
  onDone,
}: FormProps & { suggestedTeam: string }) {
  const [team, setTeam] = useState(suggestedTeam);
  const [note, setNote] = useState("");
  const route = useRouteGuestRequest(requestId);

  return (
    <Modal
      onClose={onClose}
      title="Route to team"
      description={[title, description].filter(Boolean).join(" · ")}
      size="md"
      busy={route.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={route.error} />
        <label className="block">
          <span className={labelClasses}>Team *</span>
          <select
            value={team}
            onChange={(event) => setTeam(event.target.value)}
            required
            className={cn(selectClasses, "w-full")}
          >
            <option value="">Select team</option>
            <OptionList options={options.teams} />
          </select>
          <FieldError
            id="route-team-error"
            message={fieldError(route.error, "team")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Note</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            className={textareaClasses}
          />
          <FieldError
            id="route-note-error"
            message={fieldError(route.error, "note")}
          />
        </label>
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onDone}
            disabled={route.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() =>
              route.mutate(
                { team, note: note.trim() || undefined },
                { onSuccess: onDone },
              )
            }
            pending={route.isPending}
            disabled={!team}
          >
            Route request
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}

function EscalateForm({
  requestId,
  title,
  description,
  options,
  onClose,
  onDone,
}: FormProps) {
  const { routeKey } = useWorkspace();
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [caseReference, setCaseReference] = useState("");
  const escalate = useEscalateGuestRequest(requestId);

  return (
    <Modal
      onClose={onClose}
      title="Escalate to StayCity Support"
      description={[title, description].filter(Boolean).join(" · ")}
      size="md"
      busy={escalate.isPending}
    >
      <div className="space-y-4">
        <FormAlert error={escalate.error} />
        <label className="block">
          <span className={labelClasses}>Reason *</span>
          <select
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            className={cn(selectClasses, "w-full")}
          >
            <option value="">Select reason</option>
            <OptionList options={options.escalationReasons} />
          </select>
          <FieldError
            id="escalate-reason-error"
            message={fieldError(escalate.error, "reason")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Detail</span>
          <textarea
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            rows={3}
            className={textareaClasses}
          />
          <FieldError
            id="escalate-detail-error"
            message={fieldError(escalate.error, "detail")}
          />
        </label>
        <label className="block">
          <span className={labelClasses}>Support case reference</span>
          <input
            value={caseReference}
            onChange={(event) => setCaseReference(event.target.value)}
            className={fieldClasses}
          />
          <span className="mt-1.5 block text-[12px] text-ink-muted">
            Escalating does not open a support case.{" "}
            <Link
              href={`/properties/${routeKey}/help/contact`}
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              Create a support case
            </Link>{" "}
            and enter its reference here.
          </span>
          <FieldError
            id="escalate-case-error"
            message={fieldError(escalate.error, "supportCaseReference")}
          />
        </label>
        <div className="flex justify-end gap-2">
          <ModalButton
            tone="secondary"
            onClick={onDone}
            disabled={escalate.isPending}
          >
            Cancel
          </ModalButton>
          <ModalButton
            onClick={() =>
              escalate.mutate(
                {
                  reason,
                  detail: detail.trim() || undefined,
                  supportCaseReference: caseReference.trim() || undefined,
                },
                { onSuccess: onDone },
              )
            }
            pending={escalate.isPending}
            disabled={!reason}
          >
            Escalate
          </ModalButton>
        </div>
      </div>
    </Modal>
  );
}
