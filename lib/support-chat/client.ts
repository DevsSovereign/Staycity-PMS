import { io, type Socket } from "socket.io-client";
import { ApiError } from "@/lib/api/errors";
import {
  asRecord,
  toAttachment,
  toConversation,
  toConversations,
  toMessage,
  toMessagePage,
} from "./normalise";
import type {
  ChatAttachment,
  ChatConversation,
  ChatMessage,
  MessagePage,
} from "./types";

const SESSION_PATH = "/api/support-chat/session";
const FILE_PATH = "/api/support-chat/attachments";
const EXPIRY_MARGIN_MS = 30_000;

type ChatSession = {
  token: string;
  baseUrl: string;
  expiresAt: number;
};

async function toError(response: Response) {
  const body = asRecord(await response.json().catch(() => ({})));
  const error = asRecord(body.error);
  return new ApiError(
    response.status,
    {
      code:
        typeof error.code === "string" ? error.code : `CHAT_${response.status}`,
      message: typeof error.message === "string" ? error.message : "",
    },
    typeof body.correlationId === "string" ? body.correlationId : null,
  );
}

async function reach(url: string, init: RequestInit) {
  try {
    return await fetch(url, init);
  } catch {
    throw new ApiError(0, { code: "CHAT_OFFLINE", message: "" }, null);
  }
}

export class SupportChatClient {
  private session: ChatSession | null = null;
  private pending: Promise<ChatSession> | null = null;

  constructor(private readonly propertyId: string) {}

  private async createSession(): Promise<ChatSession> {
    const open = () =>
      reach(SESSION_PATH, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ propertyId: this.propertyId }),
        credentials: "same-origin",
      });
    let response = await open();
    if (response.status === 401) {
      const refreshed = await fetch("/api/auth/refresh", { method: "POST" })
        .then((result) => result.ok)
        .catch(() => false);
      if (refreshed) response = await open();
    }
    if (!response.ok) throw await toError(response);
    const data = asRecord(asRecord(await response.json()).data);
    return {
      token: String(data.token),
      baseUrl: String(data.baseUrl),
      expiresAt: Date.now() + Number(data.expiresIn) * 1000,
    };
  }

  async getSession(isForced = false): Promise<ChatSession> {
    if (
      !isForced &&
      this.session &&
      this.session.expiresAt - EXPIRY_MARGIN_MS > Date.now()
    ) {
      return this.session;
    }
    this.pending ??= this.createSession().finally(() => {
      this.pending = null;
    });
    this.session = await this.pending;
    return this.session;
  }

  private async request(path: string, init: RequestInit = {}) {
    const send = async (isForced: boolean) => {
      const { token, baseUrl } = await this.getSession(isForced);
      return reach(`${baseUrl}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Client-Platform": "web",
          ...(typeof init.body === "string"
            ? { "Content-Type": "application/json" }
            : {}),
        },
      });
    };
    let response = await send(false);
    if (response.status === 401) response = await send(true);
    if (!response.ok) throw await toError(response);
    return response.json().catch(() => ({})) as Promise<unknown>;
  }

  private post(path: string, body: unknown) {
    return this.request(path, { method: "POST", body: JSON.stringify(body) });
  }

  async listConversations(): Promise<ChatConversation[]> {
    return toConversations(await this.request("/conversations"));
  }

  async startConversation(
    text: string,
    clientId: string,
  ): Promise<ChatConversation> {
    const conversation = toConversation(
      await this.post("/conversations", {
        initial_message: text,
        client_message_id: clientId,
      }),
    );
    if (!conversation) {
      throw new ApiError(502, { code: "CHAT_502", message: "" }, null);
    }
    return conversation;
  }

  async getMessages(
    conversationId: string,
    before?: string,
  ): Promise<MessagePage> {
    const query = before ? `?before=${encodeURIComponent(before)}` : "";
    const body = await this.request(
      `/conversations/${encodeURIComponent(conversationId)}/messages${query}`,
    );
    return toMessagePage(body, conversationId);
  }

  async sendMessage(
    conversationId: string,
    text: string,
    clientId: string,
    attachmentIds: string[],
  ): Promise<ChatMessage | null> {
    const body = await this.post(
      `/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        ...(text ? { text } : {}),
        client_message_id: clientId,
        ...(attachmentIds.length ? { attachment_ids: attachmentIds } : {}),
      },
    );
    return toMessage(body, conversationId);
  }

  async uploadAttachment(
    conversationId: string,
    file: File,
  ): Promise<ChatAttachment> {
    const form = new FormData();
    form.append("file", file);
    const attachment = toAttachment(
      await this.request(
        `/conversations/${encodeURIComponent(conversationId)}/attachments`,
        { method: "POST", body: form },
      ),
    );
    if (!attachment) {
      throw new ApiError(502, { code: "CHAT_502", message: "" }, null);
    }
    return attachment.name
      ? attachment
      : {
          ...attachment,
          name: file.name,
          isImage: file.type.startsWith("image/"),
        };
  }

  async getFileUrl(attachmentId: string): Promise<string> {
    const open = async (isForced: boolean) => {
      const { token } = await this.getSession(isForced);
      return reach(`${FILE_PATH}/${encodeURIComponent(attachmentId)}`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "same-origin",
      });
    };
    let response = await open(false);
    if (response.status === 401) response = await open(true);
    if (!response.ok) throw await toError(response);
    return String(asRecord(asRecord(await response.json()).data).url);
  }

  async markRead(conversationId: string) {
    await this.post(
      `/conversations/${encodeURIComponent(conversationId)}/read`,
      {},
    );
  }

  async close(conversationId: string) {
    await this.post(
      `/conversations/${encodeURIComponent(conversationId)}/close`,
      {},
    );
  }

  async rate(conversationId: string, rating: number) {
    await this.post(
      `/conversations/${encodeURIComponent(conversationId)}/rating`,
      { rating },
    );
  }

  async connect(): Promise<Socket> {
    const { baseUrl } = await this.getSession();
    const url = new URL(baseUrl);
    const project = url.pathname.split("/").filter(Boolean).pop();
    return io(`${url.origin}/${project}`, {
      path: "/realtime",
      transports: ["websocket"],
      forceNew: true,
      autoConnect: false,
      auth: (respond) => {
        this.getSession().then(
          ({ token }) => respond({ token }),
          () => respond({}),
        );
      },
    });
  }
}
