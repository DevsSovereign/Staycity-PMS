export type ChatAuthor = "staff" | "agent" | "system";

export type ChatAttachment = {
  id: string;
  name: string;
  isImage: boolean;
};

export type ChatMessage = {
  id: string | null;
  clientId: string | null;
  conversationId: string;
  author: ChatAuthor;
  authorId: string | null;
  authorName: string | null;
  text: string;
  attachments: ChatAttachment[];
  createdAt: string;
  delivery: "sending" | "sent" | "failed";
  error: unknown;
};

export type ChatConversation = {
  id: string;
  isClosed: boolean;
  agentId: string | null;
  agentName: string | null;
  preview: string | null;
  unreadCount: number;
  rating: number | null;
  updatedAt: string | null;
};

export type MessagePage = {
  messages: ChatMessage[];
  hasMore: boolean | null;
};
