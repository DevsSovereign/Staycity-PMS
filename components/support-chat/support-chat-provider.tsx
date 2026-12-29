"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Socket } from "socket.io-client";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { isApiError } from "@/lib/api/errors";
import { SupportChatClient } from "@/lib/support-chat/client";
import {
  asRecord,
  authorOf,
  mergeMessages,
  sortConversations,
  toConversation,
  toMessage,
} from "@/lib/support-chat/normalise";
import type {
  ChatAttachment,
  ChatConversation,
  ChatMessage,
} from "@/lib/support-chat/types";

const NEW_CONVERSATION = "new";
const POLL_INTERVAL_MS = 10_000;
const TYPING_TIMEOUT_MS = 6000;
const MAX_RECONNECT_DELAY_MS = 30_000;
const ASSUMED_PAGE_SIZE = 10;

type ChatView = "list" | "thread";
type ChatStatus = "idle" | "loading" | "ready" | "error";

type SupportChatState = {
  isOpen: boolean;
  status: ChatStatus;
  error: unknown;
  isUnavailable: boolean;
  isConnected: boolean;
  view: ChatView;
  conversations: ChatConversation[];
  activeConversation: ChatConversation | null;
  messages: ChatMessage[];
  hasEarlier: boolean;
  isLoadingMessages: boolean;
  messagesError: unknown;
  typingName: string | null;
  unreadCount: number;
  open: () => void;
  close: () => void;
  retry: () => void;
  showList: () => void;
  openConversation: (id: string) => void;
  startNew: () => void;
  reloadMessages: () => void;
  loadEarlier: () => Promise<void>;
  send: (text: string, attachments: ChatAttachment[]) => void;
  resend: (message: ChatMessage) => void;
  upload: (file: File) => Promise<ChatAttachment>;
  getFileUrl: (attachmentId: string) => Promise<string>;
  setTyping: (isTyping: boolean) => void;
  endConversation: () => Promise<void>;
  rateConversation: (rating: number) => Promise<void>;
};

const SupportChatContext = createContext<SupportChatState | null>(null);

const storageKey = (accountId: string) => `sc_support_chat_${accountId}`;

function hasUsedChat(accountId: string) {
  try {
    return localStorage.getItem(storageKey(accountId)) === "1";
  } catch {
    return false;
  }
}

function rememberChat(accountId: string) {
  try {
    localStorage.setItem(storageKey(accountId), "1");
  } catch {
    return;
  }
}

const previewOf = (message: ChatMessage) =>
  message.text || message.attachments[0]?.name || null;

export function SupportChatProvider({ children }: { children: ReactNode }) {
  const { propertyId, actor } = useWorkspace();
  const accountId = actor.id;
  const [client] = useState(() => new SupportChatClient(propertyId));
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<unknown>(null);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [view, setView] = useState<ChatView>("thread");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [messagesById, setMessagesById] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [earlierById, setEarlierById] = useState<Record<string, boolean>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [messagesError, setMessagesError] = useState<unknown>(null);
  const [typing, setTypingState] = useState<{
    conversationId: string;
    name: string;
  } | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const hasChosenView = useRef(false);
  const visibleId = isOpen && view === "thread" ? activeId : null;
  const latest = useRef({ visibleId, activeId, conversations });

  useEffect(() => {
    latest.current = { visibleId, activeId, conversations };
  }, [visibleId, activeId, conversations]);

  const [usedBefore] = useState(() =>
    typeof window === "undefined" ? false : hasUsedChat(accountId),
  );
  const isEnabled = hasOpened || usedBefore;

  const addMessages = useCallback(
    (conversationId: string, incoming: ChatMessage[]) => {
      setMessagesById((current) => ({
        ...current,
        [conversationId]: mergeMessages(
          current[conversationId] ?? [],
          incoming,
        ),
      }));
    },
    [],
  );

  const patchMessage = useCallback(
    (conversationId: string, clientId: string, patch: Partial<ChatMessage>) => {
      setMessagesById((current) => ({
        ...current,
        [conversationId]: (current[conversationId] ?? []).map((message) =>
          message.clientId === clientId ? { ...message, ...patch } : message,
        ),
      }));
    },
    [],
  );

  const patchConversation = useCallback(
    (conversationId: string, patch: Partial<ChatConversation>) => {
      setConversations((current) =>
        sortConversations(
          current.map((item) =>
            item.id === conversationId ? { ...item, ...patch } : item,
          ),
        ),
      );
    },
    [],
  );

  const markRead = useCallback(
    (conversationId: string) => {
      if (document.visibilityState !== "visible") return;
      patchConversation(conversationId, { unreadCount: 0 });
      client.markRead(conversationId).catch(() => undefined);
    },
    [client, patchConversation],
  );

  const refreshConversations = useCallback(async () => {
    const next = sortConversations(await client.listConversations());
    const shownId = latest.current.visibleId;
    setConversations(
      next.map((item) =>
        item.id === shownId ? { ...item, unreadCount: 0 } : item,
      ),
    );
    return next;
  }, [client]);

  const refreshMessages = useCallback(
    async (conversationId: string) => {
      const page = await client.getMessages(conversationId);
      addMessages(conversationId, page.messages);
      setEarlierById((current) =>
        conversationId in current
          ? current
          : {
              ...current,
              [conversationId]:
                page.hasMore ?? page.messages.length >= ASSUMED_PAGE_SIZE,
            },
      );
    },
    [client, addMessages],
  );

  const loadThread = useCallback(
    (conversationId: string) => {
      setMessagesError(null);
      setLoadingId(conversationId);
      refreshMessages(conversationId)
        .then(() => {
          if (latest.current.visibleId === conversationId) {
            markRead(conversationId);
          }
        })
        .catch((loadError: unknown) => {
          if (latest.current.activeId === conversationId) {
            setMessagesError(loadError);
          }
        })
        .finally(() =>
          setLoadingId((current) =>
            current === conversationId ? null : current,
          ),
        );
    },
    [refreshMessages, markRead],
  );

  const openConversation = useCallback(
    (conversationId: string) => {
      hasChosenView.current = true;
      setActiveId(conversationId);
      setView("thread");
      loadThread(conversationId);
    },
    [loadThread],
  );

  useEffect(() => {
    if (!isEnabled) return;
    let isCancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let typingTimer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let socket: Socket | null = null;

    const reconnect = () => {
      clearTimeout(retryTimer);
      const delay = Math.min(2000 * 2 ** failures, MAX_RECONNECT_DELAY_MS);
      failures += 1;
      retryTimer = setTimeout(async () => {
        await client.getSession(true).catch(() => undefined);
        if (!isCancelled) socket?.connect();
      }, delay);
    };

    const catchUp = () => {
      refreshConversations().catch(() => undefined);
      const currentId = latest.current.activeId;
      if (currentId) refreshMessages(currentId).catch(() => undefined);
    };

    const handleMessage = (payload: unknown) => {
      const message = toMessage(payload);
      if (!message) return;
      const { visibleId: shownId, conversations: known } = latest.current;
      addMessages(message.conversationId, [message]);
      if (message.author === "agent") setTypingState(null);
      if (!known.some((item) => item.id === message.conversationId)) {
        refreshConversations().catch(() => undefined);
        return;
      }
      const isShown =
        shownId === message.conversationId &&
        document.visibilityState === "visible";
      const isUnread = message.author === "agent" && !isShown;
      setConversations((current) =>
        sortConversations(
          current.map((item) =>
            item.id === message.conversationId
              ? {
                  ...item,
                  preview: previewOf(message) ?? item.preview,
                  updatedAt: message.createdAt,
                  unreadCount: item.unreadCount + (isUnread ? 1 : 0),
                }
              : item,
          ),
        ),
      );
      if (message.author === "agent" && isShown) {
        markRead(message.conversationId);
      }
    };

    const handleTyping = (payload: unknown) => {
      const event = asRecord(payload);
      const actorRecord = asRecord(event.actor);
      const conversationId = String(event.conversation_id ?? "");
      if (!conversationId || authorOf(event.actor) !== "agent") return;
      clearTimeout(typingTimer);
      if (event.is_typing !== true) {
        setTypingState(null);
        return;
      }
      setTypingState({
        conversationId,
        name:
          typeof actorRecord.name === "string" && actorRecord.name
            ? actorRecord.name
            : "Support",
      });
      typingTimer = setTimeout(() => setTypingState(null), TYPING_TIMEOUT_MS);
    };

    const handleConversation = (payload: unknown) => {
      const next = toConversation(payload);
      if (!next) return;
      if (!latest.current.conversations.some((item) => item.id === next.id)) {
        refreshConversations().catch(() => undefined);
        return;
      }
      setConversations((current) =>
        sortConversations(
          current.map((item) =>
            item.id === next.id
              ? {
                  ...next,
                  unreadCount: item.unreadCount,
                  agentId: next.agentId ?? item.agentId,
                  agentName: next.agentName ?? item.agentName,
                  preview: next.preview ?? item.preview,
                  rating: next.rating ?? item.rating,
                  updatedAt: next.updatedAt ?? item.updatedAt,
                }
              : item,
          ),
        ),
      );
    };

    const start = async () => {
      setStatus("loading");
      setError(null);
      setIsUnavailable(false);
      try {
        const loaded = await refreshConversations();
        if (isCancelled) return;
        if (!hasChosenView.current) {
          const current = loaded.find((item) => !item.isClosed);
          if (current) openConversation(current.id);
          else if (loaded.length > 0) setView("list");
          hasChosenView.current = true;
        }
        setStatus("ready");
      } catch (loadError) {
        if (isCancelled) return;
        setError(loadError);
        setIsUnavailable(
          isApiError(loadError) && loadError.code === "CHAT_NOT_CONFIGURED",
        );
        setStatus("error");
        return;
      }
      const created = await client.connect().catch(() => null);
      if (isCancelled || !created) return;
      socket = created;
      socketRef.current = created;
      created.on("connect", () => {
        failures = 0;
        setIsConnected(true);
        catchUp();
      });
      created.on("disconnect", () => {
        setIsConnected(false);
        setTypingState(null);
        if (!isCancelled && !created.active) reconnect();
      });
      created.on("connect_error", () => {
        setIsConnected(false);
        if (!isCancelled && !created.active) reconnect();
      });
      created.on("message.created", handleMessage);
      created.on("typing", handleTyping);
      created.onAny((event: string, payload: unknown) => {
        if (event.startsWith("conversation.")) handleConversation(payload);
      });
      created.connect();
    };

    start();
    return () => {
      isCancelled = true;
      clearTimeout(retryTimer);
      clearTimeout(typingTimer);
      socket?.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [
    isEnabled,
    attempt,
    client,
    addMessages,
    markRead,
    openConversation,
    refreshConversations,
    refreshMessages,
  ]);

  useEffect(() => {
    if (!isOpen || isConnected || status !== "ready") return;
    const timer = setInterval(() => {
      refreshConversations().catch(() => undefined);
      const shownId = latest.current.visibleId;
      if (shownId) refreshMessages(shownId).catch(() => undefined);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isOpen, isConnected, status, refreshConversations, refreshMessages]);

  useEffect(() => {
    const readOnReturn = () => {
      const { visibleId: shownId, conversations: known } = latest.current;
      if (
        shownId &&
        known.some((item) => item.id === shownId && item.unreadCount > 0)
      ) {
        markRead(shownId);
      }
    };
    document.addEventListener("visibilitychange", readOnReturn);
    return () => document.removeEventListener("visibilitychange", readOnReturn);
  }, [markRead]);

  const hasConversations = conversations.length > 0;
  useEffect(() => {
    if (hasConversations) rememberChat(accountId);
  }, [accountId, hasConversations]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const open = useCallback(() => {
    setIsOpen(true);
    setHasOpened(true);
    if (status === "error") retry();
    if (view === "thread" && activeId) markRead(activeId);
  }, [status, view, activeId, retry, markRead]);

  const close = useCallback(() => setIsOpen(false), []);
  const showList = useCallback(() => setView("list"), []);

  const startNew = useCallback(() => {
    setActiveId(null);
    setMessagesError(null);
    setView("thread");
  }, []);

  const reloadMessages = useCallback(() => {
    if (activeId) loadThread(activeId);
  }, [activeId, loadThread]);

  const messages = useMemo(
    () => messagesById[activeId ?? NEW_CONVERSATION] ?? [],
    [messagesById, activeId],
  );

  const loadEarlier = useCallback(async () => {
    const oldest = messages.find((message) => message.id !== null);
    if (!activeId || !oldest?.id) return;
    const page = await client.getMessages(activeId, oldest.id);
    const known = new Set(messages.map((message) => message.id));
    const hasNew = page.messages.some((message) => !known.has(message.id));
    addMessages(activeId, page.messages);
    setEarlierById((current) => ({
      ...current,
      [activeId]: hasNew && (page.hasMore ?? true),
    }));
  }, [activeId, messages, client, addMessages]);

  const deliver = useCallback(
    async (message: ChatMessage) => {
      const clientId = message.clientId ?? "";
      const isNew = message.conversationId === NEW_CONVERSATION;
      try {
        if (!isNew) {
          const saved = await client.sendMessage(
            message.conversationId,
            message.text,
            clientId,
            message.attachments.map((item) => item.id),
          );
          if (saved) {
            addMessages(message.conversationId, [
              { ...saved, author: "staff", clientId },
            ]);
          } else {
            patchMessage(message.conversationId, clientId, {
              delivery: "sent",
            });
          }
          patchConversation(message.conversationId, {
            preview: previewOf(message),
            updatedAt: saved?.createdAt ?? message.createdAt,
          });
          return;
        }
        const conversation = await client.startConversation(
          message.text,
          clientId,
        );
        setConversations((current) =>
          sortConversations([
            {
              ...conversation,
              unreadCount: 0,
              preview: message.text,
              updatedAt: conversation.updatedAt ?? message.createdAt,
            },
            ...current.filter((item) => item.id !== conversation.id),
          ]),
        );
        setMessagesById((current) => ({
          ...current,
          [NEW_CONVERSATION]: [],
          [conversation.id]: mergeMessages(
            [
              {
                ...message,
                conversationId: conversation.id,
                delivery: "sent",
              },
            ],
            current[conversation.id] ?? [],
          ),
        }));
        setActiveId((current) => current ?? conversation.id);
        refreshMessages(conversation.id).catch(() => undefined);
      } catch (sendError) {
        patchMessage(message.conversationId, clientId, {
          delivery: "failed",
          error: sendError,
        });
      }
    },
    [client, addMessages, patchMessage, patchConversation, refreshMessages],
  );

  const send = useCallback(
    (text: string, attachments: ChatAttachment[]) => {
      const message: ChatMessage = {
        id: null,
        clientId: crypto.randomUUID(),
        conversationId: activeId ?? NEW_CONVERSATION,
        author: "staff",
        authorId: null,
        authorName: null,
        text,
        attachments,
        createdAt: new Date().toISOString(),
        delivery: "sending",
        error: null,
      };
      addMessages(message.conversationId, [message]);
      deliver(message);
    },
    [activeId, addMessages, deliver],
  );

  const resend = useCallback(
    (message: ChatMessage) => {
      if (!message.clientId) return;
      patchMessage(message.conversationId, message.clientId, {
        delivery: "sending",
        error: null,
      });
      deliver(message);
    },
    [deliver, patchMessage],
  );

  const upload = useCallback(
    async (file: File) => {
      if (!activeId) {
        throw new Error("A conversation is needed before adding files.");
      }
      return client.uploadAttachment(activeId, file);
    },
    [activeId, client],
  );

  const getFileUrl = useCallback(
    (attachmentId: string) => client.getFileUrl(attachmentId),
    [client],
  );

  const setTyping = useCallback(
    (isTyping: boolean) => {
      if (activeId && socketRef.current?.connected) {
        socketRef.current.emit("typing", {
          conversation_id: activeId,
          is_typing: isTyping,
        });
      }
    },
    [activeId],
  );

  const endConversation = useCallback(async () => {
    if (!activeId) return;
    await client.close(activeId);
    patchConversation(activeId, { isClosed: true });
  }, [activeId, client, patchConversation]);

  const rateConversation = useCallback(
    async (rating: number) => {
      if (!activeId) return;
      await client.rate(activeId, rating);
      patchConversation(activeId, { rating });
    },
    [activeId, client, patchConversation],
  );

  const value = useMemo<SupportChatState>(
    () => ({
      isOpen,
      status,
      error,
      isUnavailable,
      isConnected,
      view,
      conversations,
      activeConversation:
        conversations.find((item) => item.id === activeId) ?? null,
      messages,
      hasEarlier: activeId ? (earlierById[activeId] ?? false) : false,
      isLoadingMessages: activeId !== null && loadingId === activeId,
      messagesError,
      typingName:
        typing && typing.conversationId === activeId ? typing.name : null,
      unreadCount: conversations.reduce(
        (total, item) => total + item.unreadCount,
        0,
      ),
      open,
      close,
      retry,
      showList,
      openConversation,
      startNew,
      reloadMessages,
      loadEarlier,
      send,
      resend,
      upload,
      getFileUrl,
      setTyping,
      endConversation,
      rateConversation,
    }),
    [
      isOpen,
      status,
      error,
      isUnavailable,
      isConnected,
      view,
      conversations,
      activeId,
      messages,
      earlierById,
      loadingId,
      messagesError,
      typing,
      open,
      close,
      retry,
      showList,
      openConversation,
      startNew,
      reloadMessages,
      loadEarlier,
      send,
      resend,
      upload,
      getFileUrl,
      setTyping,
      endConversation,
      rateConversation,
    ],
  );

  return (
    <SupportChatContext.Provider value={value}>
      {children}
    </SupportChatContext.Provider>
  );
}

export function useSupportChat() {
  const context = useContext(SupportChatContext);
  if (!context) {
    throw new Error("useSupportChat must be used within SupportChatProvider");
  }
  return context;
}
