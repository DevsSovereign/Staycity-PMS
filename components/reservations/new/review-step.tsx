"use client";

import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

type ReviewRow = { label: string; value: ReactNode };

type ReviewCardProps = {
  title: string;
  editLabel: string;
  onEdit: () => void;
  rows: ReviewRow[];
};

const editButtonClasses =
  "rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30";

function ReviewCard({ title, editLabel, onEdit, rows }: ReviewCardProps) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <button type="button" onClick={onEdit} className={editButtonClasses}>
          {editLabel}
        </button>
      </div>
      <dl className="mt-4 flex flex-col gap-3 text-[13px]">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[120px_1fr] gap-3">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="font-semibold break-words text-ink">
              {row.value || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export type ReviewSection = {
  title: string;
  editLabel: string;
  onEdit: () => void;
  rows: ReviewRow[];
};

type ReviewStepProps = {
  sections: ReviewSection[];
  email: string;
  sendConfirmation: boolean;
  onSendConfirmationChange: (value: boolean) => void;
};

export function ReviewStep({
  sections,
  email,
  sendConfirmation,
  onSendConfirmationChange,
}: ReviewStepProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <ReviewCard key={section.title} {...section} />
        ))}
      </div>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-lg font-bold text-ink">Guest confirmation</h2>
        <label className="mt-3 flex w-fit cursor-pointer items-start gap-2.5 has-disabled:cursor-not-allowed">
          <Checkbox
            className="mt-px"
            checked={Boolean(email) && sendConfirmation}
            disabled={!email}
            onChange={(e) => onSendConfirmationChange(e.target.checked)}
          />
          <span>
            <span className="block text-[13px] font-semibold text-ink">
              {email
                ? `Send a confirmation email to ${email}`
                : "Send a confirmation email"}
            </span>
            <span className="mt-0.5 block text-xs text-ink-muted">
              {email
                ? "The email is sent after the reservation is confirmed."
                : "Add an email address in guest details to send a confirmation."}
            </span>
          </span>
        </label>
      </section>
    </div>
  );
}

type UnavailableBannerProps = {
  roomName: string;
  range: string;
};

export function UnavailableBanner({ roomName, range }: UnavailableBannerProps) {
  return (
    <div
      role="alert"
      className="mt-4 flex gap-3 rounded-xl border border-[#f6d7a6] bg-[#fef6e7] px-4 py-3"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fdebc8]">
        <TriangleAlert className="size-4 text-[#b45309]" aria-hidden="true" />
      </span>
      <div>
        <p className="text-[13px] font-bold text-ink">
          {roomName} is no longer available for {range}
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Choose another room type or change the dates. Your guest and payment
          details will carry over.
        </p>
      </div>
    </div>
  );
}
