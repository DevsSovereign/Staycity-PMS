import type {
  ChatAttachment,
  ChatAuthor,
  ChatConversation,
  ChatMessage,
  MessagePage,
} from "./types";

type Raw = Record<string, unknown>;

const STAFF_AUTHORS = [
  "visitor",
  "customer",
  "user",
  "contact",
  "end_user",
  "inbound",
  "incoming",
];
const SYSTEM_AUTHORS = ["system", "event", "activity"];
const CLOSED_STATUSES = ["closed", "resolved", "ended", "archived"];

export const asRecord = (value: unknown): Raw =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Raw)
    : {};

const textOf = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value) return value;
    if (typeof value === "number") return String(value);
  }
  return null;
};

const isoOf = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value !== "string" && typeof value !== "number") continue;
    const date = new Date(
      typeof value === "number" && value < 1e12 ? value * 1000 : value,
    );
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return null;
};

const listOf = (body: unknown, key: string): unknown[] => {
  if (Array.isArray(body)) return body;
  const raw = asRecord(body);
  for (const candidate of [raw[key], raw.items, raw.results, raw.data]) {
    if (Array.isArray(candidate)) return candidate;
  }
  return raw.data ? listOf(raw.data, key) : [];
};

const entityOf = (body: unknown, key: string): Raw => {
  const raw = asRecord(body);
  if (raw[key] && typeof raw[key] === "object") return asRecord(raw[key]);
  if (raw.data && typeof raw.data === "object") return entityOf(raw.data, key);
  return raw;
};

export const authorOf = (value: unknown): ChatAuthor => {
  const raw = asRecord(value);
  const type = textOf(value, raw.type, raw.role, raw.kind)?.toLowerCase() ?? "";
  if (STAFF_AUTHORS.includes(type)) return "staff";
  return SYSTEM_AUTHORS.includes(type) ? "system" : "agent";
};

export const toAttachment = (body: unknown): ChatAttachment | null => {
  const raw = entityOf(body, "attachment");
  const id = textOf(raw.id, raw.attachment_id);
  if (!id) return null;
  const name =
    textOf(raw.name, raw.file_name, raw.filename, raw.original_name) ?? "";
  const type =
    textOf(raw.mime_type, raw.content_type, raw.mimetype, raw.type) ?? "";
  return {
    id,
    name,
    isImage: type.startsWith("image") || /\.(png|jpe?g|webp|gif)$/i.test(name),
  };
};

export const toMessage = (
  body: unknown,
  conversationId?: string,
): ChatMessage | null => {
  const raw = entityOf(body, "message");
  const id = textOf(raw.id, raw.message_id);
  const parentId =
    textOf(
      raw.conversation_id,
      asRecord(raw.conversation).id,
      asRecord(body).conversation_id,
    ) ?? conversationId;
  if (!id || !parentId) return null;
  const author = [
    raw.sender,
    raw.author,
    raw.actor,
    raw.sender_type,
    raw.author_type,
    raw.from,
    raw.direction,
  ].find(Boolean);
  const person = asRecord(raw.sender ?? raw.author ?? raw.actor);
  return {
    id,
    clientId: textOf(raw.client_message_id),
    conversationId: parentId,
    author: textOf(raw.type) === "system" ? "system" : authorOf(author),
    authorId: textOf(raw.sender_id, person.id),
    authorName: textOf(
      person.name,
      person.display_name,
      raw.sender_name,
      raw.author_name,
    ),
    text: textOf(raw.text, raw.body, raw.content) ?? "",
    attachments: (Array.isArray(raw.attachments) ? raw.attachments : [])
      .map(toAttachment)
      .filter((item) => item !== null),
    createdAt:
      isoOf(raw.created_at, raw.createdAt, raw.sent_at, raw.timestamp) ??
      new Date().toISOString(),
    delivery: "sent",
    error: null,
  };
};

export const toMessagePage = (
  body: unknown,
  conversationId: string,
): MessagePage => {
  const raw = asRecord(body);
  const paging = asRecord(
    raw.pagination ??
      raw.meta ??
      raw.page_info ??
      asRecord(raw.data).pagination,
  );
  const hasMore =
    raw.has_more ?? asRecord(raw.data).has_more ?? paging.has_more;
  return {
    messages: listOf(body, "messages")
      .map((item) => toMessage(item, conversationId))
      .filter((item) => item !== null),
    hasMore: typeof hasMore === "boolean" ? hasMore : null,
  };
};

export const toConversation = (body: unknown): ChatConversation | null => {
  const raw = entityOf(body, "conversation");
  const id = textOf(raw.id, raw.conversation_id);
  if (!id) return null;
  const agent = asRecord(raw.assigned_agent ?? raw.agent ?? raw.assignee);
  const last = asRecord(raw.last_message);
  const unread = Number(
    raw.unread_count ?? raw.visitor_unread_count ?? raw.unread,
  );
  const rating = Number(
    asRecord(raw.rating).rating ?? asRecord(raw.rating).score ?? raw.rating,
  );
  return {
    id,
    isClosed:
      CLOSED_STATUSES.includes(
        (textOf(raw.status, raw.state) ?? "").toLowerCase(),
      ) || Boolean(raw.closed_at),
    agentId: textOf(agent.id),
    agentName: textOf(agent.name, agent.display_name, raw.agent_name),
    preview: textOf(
      raw.last_message,
      last.text,
      last.body,
      last.content,
      raw.last_message_preview,
      raw.preview,
      raw.subject,
    ),
    unreadCount: Number.isFinite(unread) && unread > 0 ? unread : 0,
    rating:
      Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null,
    updatedAt: isoOf(
      raw.last_message_at,
      last.created_at,
      raw.updated_at,
      raw.created_at,
    ),
  };
};

export const toConversations = (body: unknown): ChatConversation[] =>
  listOf(body, "conversations")
    .map(toConversation)
    .filter((item) => item !== null);

const byTime = (first: ChatMessage, second: ChatMessage) =>
  Number(first.delivery !== "sent") - Number(second.delivery !== "sent") ||
  first.createdAt.localeCompare(second.createdAt);

const isUnidentifiedCopy = (message: ChatMessage, next: ChatMessage) =>
  message.id === null &&
  message.delivery === "sent" &&
  next.author === "staff" &&
  message.text === next.text;

export const mergeMessages = (
  current: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] => {
  let merged = current;
  for (const next of incoming) {
    const isSame = (message: ChatMessage) =>
      (next.id !== null && message.id === next.id) ||
      (next.clientId !== null && message.clientId === next.clientId) ||
      isUnidentifiedCopy(message, next);
    const existing = merged.find(isSame);
    const combined = existing
      ? {
          ...next,
          clientId: next.clientId ?? existing.clientId,
          attachments: next.attachments.length
            ? next.attachments
            : existing.attachments,
        }
      : next;
    merged = [...merged.filter((message) => !isSame(message)), combined];
  }
  return [...merged].sort(byTime);
};

export const sortConversations = (conversations: ChatConversation[]) =>
  [...conversations].sort((first, second) =>
    (second.updatedAt ?? "").localeCompare(first.updatedAt ?? ""),
  );
