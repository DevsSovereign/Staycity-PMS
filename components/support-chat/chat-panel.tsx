"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, X } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { chatPrimary, chatSecondary } from "./chat-styles";
import { ConversationList } from "./conversation-list";
import { ConversationThread } from "./conversation-thread";
import { useSupportChat } from "./support-chat-provider";

const iconButton = cn(
  "flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface",
  focusRing,
);

export function ChatPanel() {
  const { routeKey } = useWorkspace();
  const {
    isOpen,
    status,
    error,
    isUnavailable,
    view,
    conversations,
    activeConversation,
    close,
    retry,
    showList,
  } = useSupportChat();
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    panelRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, close]);

  if (!isOpen) return null;

  const isThread = view === "thread";
  const title = isThread
    ? (activeConversation?.agentName ?? "Chat with support")
    : "Your conversations";
  const failure = errorMessage(error);

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Support chat"
      className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-surface outline-none sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(620px,calc(100dvh-6rem))] sm:w-[380px] sm:rounded-2xl sm:border sm:border-line sm:shadow-2xl"
    >
      <header className="flex shrink-0 items-center gap-2 bg-brand-50 px-4 py-3">
        {isThread && conversations.length > 0 ? (
          <button
            type="button"
            onClick={showList}
            className={iconButton}
            aria-label="All conversations"
          >
            <ArrowLeft className="size-4" />
          </button>
        ) : null}
        <h2 className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">
          {title}
        </h2>
        <button
          type="button"
          onClick={close}
          className={iconButton}
          aria-label="Close chat"
        >
          <X className="size-4" />
        </button>
      </header>

      {status === "error" ? (
        <div
          className="flex flex-1 flex-col items-center justify-center px-8 text-center"
          role="alert"
        >
          {failure ? (
            <p className="text-sm font-semibold text-ink">{failure}</p>
          ) : null}
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            You can still send a support request and StayCity will reply.
          </p>
          <div className="mt-5 flex w-full flex-col gap-3">
            {isUnavailable ? null : (
              <button type="button" onClick={retry} className={chatPrimary}>
                Try again
              </button>
            )}
            <Link
              href={`/properties/${routeKey}/help/contact`}
              onClick={close}
              className={isUnavailable ? chatPrimary : chatSecondary}
            >
              Create a support request
            </Link>
          </div>
        </div>
      ) : status !== "ready" ? (
        <div
          className="flex flex-1 items-center justify-center"
          role="status"
          aria-label="Opening chat"
        >
          <LoaderCircle className="size-6 animate-spin text-brand-500" />
        </div>
      ) : isThread ? (
        <ConversationThread key={activeConversation?.id ?? "new"} />
      ) : (
        <ConversationList />
      )}
    </section>
  );
}
