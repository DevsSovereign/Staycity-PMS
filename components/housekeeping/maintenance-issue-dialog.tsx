"use client";

import { useState, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import type { RoomInventoryRecord } from "@/lib/data/room-inventory";

type Props = {
  room: RoomInventoryRecord;
  onClose: () => void;
  onReport: (issue: {
    title: string;
    description: string;
    photoName: string | null;
  }) => void;
};

export function MaintenanceIssueDialog({
  room,
  onClose,
  onReport,
}: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photoName, setPhotoName] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issueTitle = title.trim();
    const issueDescription = description.trim();
    if (!issueTitle || !issueDescription) return;
    onReport({
      title: issueTitle,
      description: issueDescription,
      photoName,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="maintenance-issue-title"
        className="max-h-[calc(100dvh-3rem)] w-full max-w-lg overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
          <div>
            <h2
              id="maintenance-issue-title"
              className="text-lg font-bold text-ink"
            >
              Report maintenance issue
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Room {room.number} · {room.roomType}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-xs text-ink-muted">
          Send the issue to your maintenance team for review.
        </p>
        <form onSubmit={submit} className="mt-3 space-y-3">
          <label className="block text-xs font-semibold text-ink">
            Issue title <span className="text-danger">*</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={120}
              placeholder="e.g. Air conditioning not cooling"
              className="mt-1.5 h-10 w-full rounded-lg border border-line bg-surface px-3 text-xs font-normal text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </label>
          <label className="block text-xs font-semibold text-ink">
            Description <span className="text-danger">*</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
              maxLength={1000}
              rows={4}
              placeholder="Describe the issue and where it is located."
              className="mt-1.5 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-xs font-normal text-ink outline-none placeholder:text-ink-subtle focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-xs text-ink-muted hover:border-brand-500">
            <span className="flex items-center gap-2">
              <ImagePlus className="size-4" aria-hidden="true" />
              {photoName ?? "Add photo (optional)"}
            </span>
            <span className="font-semibold text-brand-500">Choose file</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) =>
                setPhotoName(event.target.files?.[0]?.name ?? null)
              }
            />
          </label>
          <p className="border-t border-line pt-3 text-[11px] text-ink-muted">
            Maintenance will review this issue and manage any required room
            block.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-brand-500 px-4 text-xs font-semibold text-white hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
            >
              Report issue
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
