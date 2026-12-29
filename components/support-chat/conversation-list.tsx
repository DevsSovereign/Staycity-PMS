"use client";

import { formatListDate } from "@/lib/support-chat/dates";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { chatPrimary } from "./chat-styles";
import { useSupportChat } from "./support-chat-provider";

export function ConversationList() {
  const { conversations, openConversation, startNew } = useSupportChat();

  return (
    <>
      <ul className="flex-1 divide-y divide-line overflow-y-auto">
        {conversations.map((conversation) => {
          const isUnread = conversation.unreadCount > 0;
          return (
            <li key={conversation.id}>
              <button
                type="button"
                onClick={() => openConversation(conversation.id)}
                className={cn(
                  "flex w-full flex-col gap-1 px-5 py-3.5 text-left transition-colors hover:bg-canvas",
                  focusRing,
                )}
              >
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="truncate text-[13px] font-semibold text-ink">
                    {conversation.agentName ?? "StayCity support"}
                  </span>
                  {conversation.updatedAt ? (
                    <span className="shrink-0 text-[11px] text-ink-subtle">
                      {formatListDate(conversation.updatedAt)}
                    </span>
                  ) : null}
                </span>
                <span className="flex w-full items-center justify-between gap-3">
                  <span
                    className={cn(
                      "truncate text-xs",
                      isUnread ? "font-semibold text-ink" : "text-ink-muted",
                    )}
                  >
                    {conversation.preview ?? "No messages yet"}
                  </span>
                  {isUnread ? (
                    <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-notification px-1 text-[10px] font-semibold text-white">
                      {conversation.unreadCount}
                    </span>
                  ) : conversation.isClosed ? (
                    <span className="shrink-0 text-[11px] text-ink-subtle">
                      Ended
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="shrink-0 border-t border-line p-4">
        <button type="button" onClick={startNew} className={chatPrimary}>
          Start a new conversation
        </button>
      </div>
    </>
  );
}
