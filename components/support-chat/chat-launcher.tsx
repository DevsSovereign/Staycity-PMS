"use client";

import { MessagesSquare } from "lucide-react";
import { useSupportChat } from "./support-chat-provider";

export function ChatLauncher() {
  const { isOpen, unreadCount, open, close } = useSupportChat();

  return (
    <button
      type="button"
      onClick={isOpen ? close : open}
      aria-expanded={isOpen}
      aria-label={
        unreadCount > 0
          ? `Chat with support, ${unreadCount} unread`
          : "Chat with support"
      }
      title="Chat with support"
      className="relative flex size-9 items-center justify-center rounded-full border border-line bg-canvas text-ink-muted transition-colors hover:bg-line/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
    >
      <MessagesSquare className="size-4" strokeWidth={1.75} />
      {unreadCount > 0 ? (
        <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-notification px-1 text-[10px] font-semibold text-white">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </button>
  );
}
