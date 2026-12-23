"use client";

import { useId, useRef, useState } from "react";
import { Image as ImageIcon, Paperclip, Upload, X } from "lucide-react";
import { UPLOAD_LIMITS, uploadPropertyAssets } from "@/lib/api/upload";
import { formatSize } from "@/lib/maintenance/model";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance-parts";

export type EvidenceFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  file: File;
};

export async function uploadEvidence(
  propertyId: string,
  files: File[],
  stage: "REPORT" | "PROGRESS" | "RESOLUTION",
) {
  if (!files.length) return [];
  const uploaded = await uploadPropertyAssets(propertyId, files);
  return uploaded.map((file) => ({
    name: file.originalName || file.filename,
    size: file.sizeBytes,
    type: file.mimeType,
    url: file.url,
    stage,
  }));
}

type EvidenceFieldProps = {
  files: EvidenceFile[];
  onChange: (files: EvidenceFile[]) => void;
  compact?: boolean;
};

export function EvidenceField({
  files,
  onChange,
  compact,
}: EvidenceFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const room = UPLOAD_LIMITS.maxFiles - files.length;
    if (room <= 0) return;
    const added = Array.from(list)
      .slice(0, room)
      .map((file) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`,
        name: file.name,
        size: file.size,
        type: file.type,
        file,
      }));
    onChange([...files, ...added]);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative flex flex-col items-center rounded-lg border border-dashed text-center transition-colors",
          compact ? "px-4 py-0" : "px-4 py-5",
          dragging
            ? "border-brand-500 bg-brand-50"
            : compact
              ? "border-brand-500/40 bg-brand-50/40"
              : "border-line-strong",
        )}
      >
        {compact ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              "flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[13px] font-semibold text-brand-600",
              focusRing,
            )}
          >
            <Upload className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Upload photos or files
          </button>
        ) : null}
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-500",
            compact && "hidden",
          )}
        >
          <Upload className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p
          className={cn(
            "mt-2.5 text-[13px] font-semibold text-ink",
            compact && "hidden",
          )}
        >
          Upload photos or files
        </p>
        <p className={cn("mt-0.5 text-xs text-ink-muted", compact && "hidden")}>
          Drag and drop or{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              "rounded font-semibold text-brand-600 underline underline-offset-2 hover:text-brand-700",
              focusRing,
            )}
          >
            browse files
          </button>
        </p>
        <input
          ref={inputRef}
          id={id}
          type="file"
          multiple
          accept={UPLOAD_LIMITS.accept}
          aria-label="Upload photos or files"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {files.length ? (
        <ul className="mt-3 flex flex-col gap-2">
          {files.map((file) => {
            const Icon = file.type.startsWith("image/") ? ImageIcon : Paperclip;
            return (
              <li
                key={file.id}
                className="flex items-center gap-3 rounded-lg border border-line px-3 py-2"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-500">
                  <Icon
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-ink">
                    {file.name}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {formatSize(file.size)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() =>
                    onChange(files.filter((item) => item.id !== file.id))
                  }
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-canvas hover:text-ink",
                    focusRing,
                  )}
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
