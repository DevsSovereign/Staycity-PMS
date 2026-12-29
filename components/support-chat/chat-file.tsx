"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ChatAttachment } from "@/lib/support-chat/types";
import { focusRing } from "../maintenance/maintenance-parts";
import { useSupportChat } from "./support-chat-provider";

export function ChatFile({ attachment }: { attachment: ChatAttachment }) {
  const { getFileUrl } = useSupportChat();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const { id, name, isImage } = attachment;

  useEffect(() => {
    if (!isImage) return;
    let isCancelled = false;
    getFileUrl(id)
      .then((url) => {
        if (!isCancelled) setImageUrl(url);
      })
      .catch(() => undefined);
    return () => {
      isCancelled = true;
    };
  }, [id, isImage, getFileUrl]);

  const openFile = async () => {
    const tab = window.open("about:blank", "_blank");
    try {
      const url = await getFileUrl(id);
      if (!tab) {
        window.location.assign(url);
        return;
      }
      tab.opener = null;
      tab.location.replace(url);
    } catch {
      tab?.close();
    }
  };

  return (
    <button
      type="button"
      onClick={openFile}
      className={cn("block max-w-full rounded-lg text-left", focusRing)}
      aria-label={`Open ${name}`}
    >
      {imageUrl ? (
        <Image
          unoptimized
          width={224}
          height={160}
          src={imageUrl}
          alt={name}
          onError={() => setImageUrl(null)}
          className="h-40 w-56 max-w-full rounded-lg bg-surface object-cover"
        />
      ) : (
        <span className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink">
          <FileText
            className="size-4 shrink-0 text-ink-muted"
            aria-hidden="true"
          />
          <span className="truncate">{name}</span>
        </span>
      )}
    </button>
  );
}
