import { CircleAlert } from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import { formatTime } from "@/lib/support-chat/dates";
import type { ChatMessage } from "@/lib/support-chat/types";
import { cn } from "@/lib/utils/cn";
import { ChatFile } from "./chat-file";
import { chatLink } from "./chat-styles";

export function MessageBubble({
  message,
  name,
  onResend,
}: {
  message: ChatMessage;
  name: string | null;
  onResend: (message: ChatMessage) => void;
}) {
  if (message.author === "system") {
    return (
      <p className="px-6 text-center text-xs text-ink-muted">{message.text}</p>
    );
  }

  const isStaff = message.author === "staff";
  const isFailed = message.delivery === "failed";
  const failure = errorMessage(message.error);

  return (
    <div
      className={cn(
        "flex max-w-[85%] flex-col gap-1",
        isStaff ? "items-end self-end" : "items-start self-start",
      )}
    >
      {name ? (
        <p className="text-xs font-semibold text-ink-muted">{name}</p>
      ) : null}
      <div
        className={cn(
          "flex max-w-full flex-col gap-2 rounded-2xl px-3.5 py-2.5",
          isFailed
            ? "bg-danger/5"
            : isStaff
              ? "bg-brand-500 text-white"
              : "bg-canvas text-ink",
        )}
      >
        {message.attachments.map((attachment) => (
          <ChatFile key={attachment.id} attachment={attachment} />
        ))}
        {message.text ? (
          <p
            className={cn(
              "text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]",
              isFailed && "text-ink",
            )}
          >
            {message.text}
          </p>
        ) : null}
      </div>
      {isFailed ? (
        <p
          role="alert"
          className="flex flex-wrap items-center justify-end gap-x-1.5 text-xs text-danger"
        >
          <CircleAlert className="size-3.5" aria-hidden="true" />
          {failure ?? "Not sent"}
          <button
            type="button"
            onClick={() => onResend(message)}
            className={chatLink}
          >
            Try again
          </button>
        </p>
      ) : (
        <p className="text-[11px] text-ink-subtle">
          {message.delivery === "sending"
            ? "Sending…"
            : formatTime(message.createdAt)}
        </p>
      )}
    </div>
  );
}
