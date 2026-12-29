"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { chatPrimary } from "./chat-styles";
import { useSupportChat } from "./support-chat-provider";

const scores = [1, 2, 3, 4, 5];

export function ConversationEnd({ rating }: { rating: number | null }) {
  const { rateConversation, startNew } = useSupportChat();
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const shown = rating ?? saving ?? 0;
  const message = errorMessage(error);

  const rate = async (score: number) => {
    setSaving(score);
    setError(null);
    try {
      await rateConversation(score);
    } catch (rateError) {
      setError(rateError);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="shrink-0 border-t border-line p-4 text-center">
      <p className="text-[13px] font-semibold text-ink">
        {rating
          ? "Thanks for your rating"
          : "This chat has ended. How did we do?"}
      </p>
      <div className="my-3 flex justify-center gap-1">
        {scores.map((score) => (
          <button
            key={score}
            type="button"
            onClick={() => rate(score)}
            disabled={rating !== null || saving !== null}
            className={cn("rounded p-1.5", focusRing)}
            aria-label={`Rate ${score} out of 5`}
            aria-pressed={shown === score}
          >
            <Star
              className={cn(
                "size-6",
                score <= shown
                  ? "fill-[#f5a623] text-[#f5a623]"
                  : "text-ink-subtle",
              )}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
      {message ? (
        <p role="alert" className="pb-3 text-xs text-danger">
          {message}
        </p>
      ) : null}
      <button type="button" onClick={startNew} className={chatPrimary}>
        Start a new conversation
      </button>
    </div>
  );
}
