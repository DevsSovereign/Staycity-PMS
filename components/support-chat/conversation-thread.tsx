"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import { formatDay } from "@/lib/support-chat/dates";
import { ChatComposer } from "./chat-composer";
import { chatLink } from "./chat-styles";
import { ConversationEnd } from "./conversation-end";
import { MessageBubble } from "./message-bubble";
import { useSupportChat } from "./support-chat-provider";

const NEAR_BOTTOM_PX = 120;

export function ConversationThread() {
  const {
    activeConversation,
    messages,
    hasEarlier,
    isLoadingMessages,
    messagesError,
    isConnected,
    typingName,
    reloadMessages,
    loadEarlier,
    resend,
    endConversation,
  } = useSupportChat();
  const [isLoadingEarlier, setIsLoadingEarlier] = useState(false);
  const [isConfirmingEnd, setIsConfirmingEnd] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearBottom = useRef(true);
  const previousHeight = useRef<number | null>(null);

  const lastMessage = messages[messages.length - 1];
  const isOwnPending = lastMessage?.delivery === "sending";
  const loadFailure = errorMessage(messagesError);
  const actionFailure = errorMessage(actionError);

  useLayoutEffect(() => {
    const area = scrollRef.current;
    if (!area) return;
    if (previousHeight.current !== null) {
      area.scrollTop += area.scrollHeight - previousHeight.current;
      previousHeight.current = null;
    } else if (isNearBottom.current || isOwnPending) {
      area.scrollTop = area.scrollHeight;
    }
  }, [messages, typingName, isOwnPending]);

  useEffect(() => {
    const area = scrollRef.current;
    if (!area) return;
    const observer = new ResizeObserver(() => {
      if (isNearBottom.current) area.scrollTop = area.scrollHeight;
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  const showEarlier = async () => {
    setIsLoadingEarlier(true);
    setActionError(null);
    try {
      previousHeight.current = scrollRef.current?.scrollHeight ?? null;
      await loadEarlier();
    } catch (error) {
      previousHeight.current = null;
      setActionError(error);
    } finally {
      setIsLoadingEarlier(false);
    }
  };

  const end = async () => {
    setIsEnding(true);
    setActionError(null);
    try {
      await endConversation();
    } catch (error) {
      setActionError(error);
    } finally {
      setIsEnding(false);
      setIsConfirmingEnd(false);
    }
  };

  const isStarting = !activeConversation && isOwnPending;

  return (
    <>
      {activeConversation && !activeConversation.isClosed ? (
        <div className="flex min-h-11 shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-2">
          {isConfirmingEnd ? (
            <>
              <p className="text-xs text-ink">End this chat?</p>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setIsConfirmingEnd(false)}
                  disabled={isEnding}
                  className={chatLink}
                >
                  Keep chatting
                </button>
                <button
                  type="button"
                  onClick={end}
                  disabled={isEnding}
                  className="rounded text-xs font-semibold text-danger hover:underline disabled:opacity-60"
                >
                  {isEnding ? "Ending…" : "End chat"}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-ink-muted" role="status">
                {isConnected ? "Connected" : "Reconnecting…"}
              </p>
              <button
                type="button"
                onClick={() => setIsConfirmingEnd(true)}
                className={chatLink}
              >
                End chat
              </button>
            </>
          )}
        </div>
      ) : null}

      <div
        ref={scrollRef}
        onScroll={(event) => {
          const area = event.currentTarget;
          isNearBottom.current =
            area.scrollHeight - area.scrollTop - area.clientHeight <
            NEAR_BOTTOM_PX;
        }}
        className="flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-5"
      >
        {!activeConversation && messages.length === 0 ? (
          <div className="m-auto max-w-[280px] text-center">
            <p className="text-[15px] font-semibold text-ink">
              How can we help?
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              Send us a message about a booking, a room, a payment or your
              account. Mention the reservation or room if it&apos;s about one.
            </p>
          </div>
        ) : null}
        {isLoadingMessages && messages.length === 0 ? (
          <div className="m-auto" role="status" aria-label="Loading messages">
            <LoaderCircle className="size-6 animate-spin text-brand-500" />
          </div>
        ) : null}
        {messagesError ? (
          <p role="alert" className="text-center text-xs text-danger">
            {loadFailure}{" "}
            <button type="button" onClick={reloadMessages} className={chatLink}>
              Try again
            </button>
          </p>
        ) : null}
        {hasEarlier ? (
          <button
            type="button"
            onClick={showEarlier}
            disabled={isLoadingEarlier}
            className={`${chatLink} self-center`}
          >
            {isLoadingEarlier ? "Loading…" : "Show earlier messages"}
          </button>
        ) : null}
        <div className="flex flex-col gap-3" role="log" aria-live="polite">
          {messages.map((message, index) => {
            const previous = messages[index - 1];
            const day = formatDay(message.createdAt);
            const isNewDay = !previous || formatDay(previous.createdAt) !== day;
            const showName =
              message.author === "agent" &&
              (isNewDay ||
                previous?.author !== "agent" ||
                previous.authorId !== message.authorId);
            const knownName =
              message.authorId &&
              message.authorId === activeConversation?.agentId
                ? activeConversation.agentName
                : null;
            return (
              <Fragment key={message.clientId ?? message.id}>
                {isNewDay ? (
                  <p className="py-1 text-center text-[11px] text-ink-subtle">
                    {day}
                  </p>
                ) : null}
                <MessageBubble
                  message={message}
                  name={
                    showName
                      ? (message.authorName ?? knownName ?? "Support")
                      : null
                  }
                  onResend={resend}
                />
              </Fragment>
            );
          })}
        </div>
        {typingName ? (
          <p className="text-xs text-ink-muted" role="status">
            {typingName} is typing…
          </p>
        ) : null}
      </div>

      {actionFailure ? (
        <p role="alert" className="shrink-0 px-5 pb-2 text-xs text-danger">
          {actionFailure}
        </p>
      ) : null}
      {activeConversation?.isClosed ? (
        <ConversationEnd rating={activeConversation.rating} />
      ) : (
        <ChatComposer
          canAttach={activeConversation !== null}
          isDisabled={isStarting}
        />
      )}
    </>
  );
}
