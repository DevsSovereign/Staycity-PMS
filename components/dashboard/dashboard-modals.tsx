"use client";

import {
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import { Modal, ModalButton, ModalFooter } from "@/components/ui/modal";
import type {
  FinalChecksStatus,
  PayoutStatus,
} from "@/lib/dashboard/publication-store";
import { cn } from "@/lib/utils/cn";

type Tone = "warning" | "success" | "danger" | "info" | "neutral";

const boxTones: Record<Tone, string> = {
  warning: "border-[#f7d9b5] bg-[#fef3e6] text-[#b25e09]",
  success: "border-success/20 bg-success-50 text-success",
  danger: "border-danger/20 bg-[#fdecec] text-danger",
  info: "border-brand-500/20 bg-brand-50 text-brand-600",
  neutral: "border-line bg-[#f2f4f7] text-ink-muted",
};

const boxIcons: Record<Tone, LucideIcon> = {
  warning: Clock,
  success: CircleCheck,
  danger: CircleAlert,
  info: LoaderCircle,
  neutral: Clock,
};

function StatusBox({
  tone,
  title,
  description,
}: {
  tone: Tone;
  title: string;
  description: string;
}) {
  const Icon = boxIcons[tone];
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3.5",
        boxTones[tone],
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-[18px] shrink-0",
          tone === "info" && "animate-spin",
        )}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: string }) {
  return (
    <div className="mt-5">
      <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
        {children}
      </p>
    </div>
  );
}

function InfoLine({ children }: { children: string }) {
  return (
    <p className="mt-5 flex items-start gap-2 text-xs text-ink-muted">
      <Info
        className="mt-px size-3.5 shrink-0 text-brand-500"
        strokeWidth={2}
        aria-hidden="true"
      />
      {children}
    </p>
  );
}

export function PayoutModal({
  propertyName,
  status,
  onClose,
}: {
  propertyName: string;
  status: PayoutStatus;
  onClose: () => void;
}) {
  const verified = status === "verified";
  return (
    <Modal
      title="Payout verification"
      description={propertyName}
      onClose={onClose}
    >
      {verified ? (
        <StatusBox
          tone="success"
          title="Verified"
          description="The payout account has been verified."
        />
      ) : (
        <StatusBox
          tone="warning"
          title="Awaiting Host"
          description="No verified payout account is available for this property."
        />
      )}
      <Section title="Who completes this?">
        Only the Host can add or update the payout account in the Host
        workspace. The Property Manager can view verification status here.
      </Section>
      <Section title="What happens next?">
        {verified
          ? "This requirement is complete. StayCity continues the remaining publication checks."
          : "Once the payout account is verified, this requirement updates automatically and StayCity continues the remaining publication checks."}
      </Section>
      {verified ? null : (
        <InfoLine>
          Publication is blocked until verification is complete.
        </InfoLine>
      )}
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Close
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

type CheckResult = "Passed" | "Unable to verify" | "Checking" | "Not started";

const resultTones: Record<CheckResult, string> = {
  Passed: "bg-success-50 text-success",
  "Unable to verify": "bg-[#fdecec] text-danger",
  Checking: "bg-brand-50 text-brand-600",
  "Not started": "bg-[#f2f4f7] text-ink-muted",
};

const checkNames = [
  "Approved listing and content",
  "Effective rates and guest terms",
  "Inventory and dated availability",
  "PMS–Marketplace connection",
];

const publicationContent: Record<
  FinalChecksStatus,
  {
    tone: Tone;
    title: string;
    description: string;
    results: CheckResult[];
    next: string;
    note: string;
  }
> = {
  waiting: {
    tone: "neutral",
    title: "Final checks not started",
    description:
      "StayCity will verify listing readiness and Marketplace synchronisation.",
    results: ["Not started", "Not started", "Not started", "Not started"],
    next: "Final checks start automatically once the remaining publication requirements are complete. Your setup is retained and the Dashboard follows the latest status.",
    note: "Publication is blocked until all required checks pass.",
  },
  checking: {
    tone: "info",
    title: "Final checks in progress",
    description:
      "StayCity is validating listing readiness and Marketplace synchronisation.",
    results: ["Passed", "Passed", "Checking", "Checking"],
    next: "Your listing goes live automatically once all required checks pass. No action is needed right now.",
    note: "Do not repeat your completed setup or manually publish the listing.",
  },
  passed: {
    tone: "success",
    title: "All readiness checks passed",
    description:
      "StayCity is making your listing available on the Marketplace.",
    results: ["Passed", "Passed", "Passed", "Passed"],
    next: "StayCity is confirming that your listing is live. Marketplace bookings start once publication is confirmed.",
    note: "Do not repeat your completed setup or manually publish the listing.",
  },
  failed: {
    tone: "danger",
    title: "Marketplace connection check failed",
    description:
      "StayCity could not verify synchronisation. Your listing is still unpublished.",
    results: ["Passed", "Passed", "Passed", "Unable to verify"],
    next: "StayCity must restore and verify the connection before publication can continue. Your setup is retained and the Dashboard follows the latest status.",
    note: "Do not repeat your completed setup or manually publish the listing.",
  },
};

export function PublicationModal({
  propertyName,
  status,
  onClose,
}: {
  propertyName: string;
  status: FinalChecksStatus;
  onClose: () => void;
}) {
  const content = publicationContent[status];
  return (
    <Modal
      title="Publication status"
      description={propertyName}
      onClose={onClose}
    >
      <StatusBox
        tone={content.tone}
        title={content.title}
        description={content.description}
      />
      <h3 className="mt-5 text-[13px] font-semibold text-ink">
        Latest check results
      </h3>
      <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
        {checkNames.map((name, index) => {
          const result = content.results[index];
          return (
            <li
              key={name}
              className="flex items-center justify-between gap-3 px-3.5 py-3"
            >
              <span className="text-[13px] text-ink">{name}</span>
              <span
                className={cn(
                  "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap",
                  resultTones[result],
                )}
              >
                {result}
              </span>
            </li>
          );
        })}
      </ul>
      <Section title="What happens next?">{content.next}</Section>
      <InfoLine>{content.note}</InfoLine>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose}>
          Close
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
