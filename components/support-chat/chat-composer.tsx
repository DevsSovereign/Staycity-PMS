"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  LoaderCircle,
  Paperclip,
  SendHorizontal,
  X,
} from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import type { ChatAttachment } from "@/lib/support-chat/types";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import { useSupportChat } from "./support-chat-provider";

const MAX_FILES = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const TYPING_IDLE_MS = 2500;

type PendingFile = {
  key: string;
  name: string;
  attachment: ChatAttachment | null;
};

export function ChatComposer({
  canAttach,
  isDisabled,
}: {
  canAttach: boolean;
  isDisabled: boolean;
}) {
  const { send, upload, setTyping } = useSupportChat();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<unknown>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failure = notice ?? errorMessage(uploadError);

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus();
    }
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, []);

  const stopTyping = () => {
    if (!typingTimer.current) return;
    clearTimeout(typingTimer.current);
    typingTimer.current = null;
    setTyping(false);
  };

  const resize = () => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 128)}px`;
  };

  const handleChange = (value: string) => {
    setText(value);
    resize();
    if (!value.trim()) {
      stopTyping();
      return;
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    else setTyping(true);
    typingTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  const handleFiles = (chosen: File[]) => {
    setNotice(null);
    setUploadError(null);
    if (files.length + chosen.length > MAX_FILES) {
      setNotice(`You can add up to ${MAX_FILES} files to a message.`);
      return;
    }
    for (const file of chosen) {
      if (file.size === 0 || file.size > MAX_FILE_BYTES) {
        setNotice(
          file.size === 0
            ? `${file.name} is empty.`
            : `${file.name} is larger than 10 MB.`,
        );
        continue;
      }
      const key = crypto.randomUUID();
      setFiles((current) => [
        ...current,
        { key, name: file.name, attachment: null },
      ]);
      upload(file)
        .then((attachment) =>
          setFiles((current) =>
            current.map((item) =>
              item.key === key ? { ...item, attachment } : item,
            ),
          ),
        )
        .catch((error: unknown) => {
          setFiles((current) => current.filter((item) => item.key !== key));
          setUploadError(error);
        });
    }
  };

  const isUploading = files.some((file) => !file.attachment);
  const canSend =
    !isDisabled && !isUploading && (text.trim() !== "" || files.length > 0);

  const submit = () => {
    if (!canSend) return;
    send(
      text.trim(),
      files.map((file) => file.attachment).filter((item) => item !== null),
    );
    stopTyping();
    setText("");
    setFiles([]);
    setNotice(null);
    setUploadError(null);
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.focus();
    }
  };

  return (
    <form
      className="shrink-0 border-t border-line p-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {failure ? (
        <p role="alert" className="px-1 pb-2 text-xs text-danger">
          {failure}
        </p>
      ) : null}
      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-2 pb-2">
          {files.map((file) => (
            <li
              key={file.key}
              className="flex max-w-full items-center gap-2 rounded-lg border border-line py-1.5 pr-1.5 pl-2.5 text-xs text-ink"
            >
              {file.attachment ? (
                <FileText
                  className="size-4 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
              ) : (
                <LoaderCircle
                  className="size-4 shrink-0 animate-spin text-brand-500"
                  aria-label="Uploading"
                />
              )}
              <span className="max-w-[180px] truncate">{file.name}</span>
              <button
                type="button"
                onClick={() =>
                  setFiles((current) =>
                    current.filter((item) => item.key !== file.key),
                  )
                }
                className={cn(
                  "rounded-full p-1 text-ink-muted hover:bg-canvas",
                  focusRing,
                )}
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex items-end gap-1 rounded-xl border border-line p-1.5 transition-colors focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500">
        {canAttach ? (
          <>
            <input
              ref={fileRef}
              type="file"
              multiple
              hidden
              accept="image/*,.pdf"
              onChange={(event) => {
                handleFiles(Array.from(event.target.files ?? []));
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-canvas",
                focusRing,
              )}
              aria-label="Attach a file"
            >
              <Paperclip className="size-[18px]" />
            </button>
          </>
        ) : null}
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Write a message"
          aria-label="Message"
          className="max-h-32 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-[16px] leading-5 text-ink outline-none placeholder:text-ink-subtle sm:text-[13px]"
        />
        <button
          type="submit"
          disabled={!canSend}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white transition-colors hover:bg-brand-600 disabled:bg-line disabled:text-ink-subtle",
            focusRing,
          )}
          aria-label="Send message"
        >
          <SendHorizontal className="size-[18px]" />
        </button>
      </div>
    </form>
  );
}
