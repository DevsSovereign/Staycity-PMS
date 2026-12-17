"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  channelTitles,
  datesBetween,
  effectiveMinimum,
  nightsWord,
  overrideConflicts,
  rangesLabel,
  scopeChannels,
  scopeLabels,
  scopeShort,
  type Channel,
  type MinimumOverride,
} from "@/lib/data/pricing-records";
import { shiftDay, dayLabel } from "@/lib/data/restriction-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import {
  saveOverride,
  setOverrideDraft,
  useOverrideDraft,
  type OverrideDraft,
} from "@/lib/rooms/pricing-store";
import { useAccount } from "@/lib/settings/settings-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { wait } from "@/lib/utils/wait";
import { Modal, ModalButton, ModalFooter } from "../ui/modal";
import { PageSpinner } from "../ui/page-spinner";
import { outlineButton, primaryButton } from "./room-parts";
import { OverrideModal } from "./pricing-modals";
import {
  NotFound,
  PricingFrame,
  TableHead,
  TypeLoader,
  cellClasses,
  pricingHrefs,
  useTypeContext,
} from "./pricing-parts";
import { Note, cardClasses } from "./type-parts";

type Props = {
  propertyId: string;
  roomTypes: ApprovedRoomType[];
  roomTypeId: string;
};

const buttonSize = "h-10 min-w-[150px] px-4 text-[13px]";

function draftDates(draft: OverrideDraft) {
  return datesBetween(draft.from, shiftDay(draft.to, 1));
}

export function OverrideOverlaps({ propertyId, roomTypes, roomTypeId }: Props) {
  const { today, type, records } = useTypeContext(
    propertyId,
    roomTypes,
    roomTypeId,
  );
  const draft = useOverrideDraft(propertyId);
  const [modal, setModal] = useState<"edit" | "review" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const hrefs = pricingHrefs(propertyId, roomTypeId);

  if (leaving && !draft) return <PageSpinner />;
  if (!today || !type)
    return (
      <TypeLoader
        propertyId={propertyId}
        ready={Boolean(today)}
        found={Boolean(type)}
      >
        {null}
      </TypeLoader>
    );

  const conflicts =
    draft && draft.roomTypeId === roomTypeId
      ? overrideConflicts(draft, records.overrides, draft.editing)
      : [];
  if (!draft || draft.roomTypeId !== roomTypeId || !conflicts.length)
    return (
      <NotFound
        title="No overlapping rule to review"
        text="Add or edit a dated minimum stay to check it for overlaps."
        href={hrefs.type}
        label={`Back to ${type.name} pricing`}
      />
    );

  const overlapDates = [
    ...new Set(conflicts.flatMap((item) => item.dates.map((d) => d.date))),
  ];
  const overlapChannels = [
    ...new Set(conflicts.flatMap((item) => item.dates.map((d) => d.channel))),
  ];
  const freeChannels = scopeChannels(draft.scope).filter(
    (channel) => !overlapChannels.includes(channel),
  );
  const channelLabel = (channels: Channel[]) =>
    channels.length === 2
      ? "Direct and Marketplace"
      : channelTitles[channels[0]];

  const ruleRows: {
    key: string;
    rule: string;
    scope: MinimumOverride["scope"];
    dates: string[];
    nights: number;
  }[] = [
    ...conflicts.map(({ override }) => ({
      key: override.reference,
      rule: override.name,
      scope: override.scope,
      dates: datesBetween(override.from, shiftDay(override.to, 1)),
      nights: override.nights,
    })),
    {
      key: "new",
      rule: draft.name,
      scope: draft.scope,
      dates: draftDates(draft),
      nights: draft.nights,
    },
  ];

  return (
    <PricingFrame
      crumbs={[
        { label: "Rooms & Inventory", href: hrefs.rooms },
        { label: "Rates & restrictions", href: hrefs.rates },
        { label: type.name, href: hrefs.type },
        { label: "Minimum stay override overlaps" },
      ]}
      title="Minimum stay override overlaps"
      description="Resolve overlapping arrival rules for the same offer and channel."
    >
      <Note tone="warning" title="Conflicting minimum stay" className="mt-5">
        No new rule has been saved. Change the scope or dates, or explicitly
        replace the affected future rule.
      </Note>

      <section className={cn(cardClasses, "mt-4")}>
        <h2 className="text-lg font-bold text-ink">Existing and new rules</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <TableHead
              columns={[
                "Rule",
                "Offer",
                "Channel",
                "Arrival dates",
                "Min. nights",
              ]}
            />
            <tbody>
              {ruleRows.map((row) => (
                <tr key={row.key} className="border-b border-line">
                  <td className={cn(cellClasses, "font-bold text-ink")}>
                    {row.rule}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>{type.name}</td>
                  <td className={cn(cellClasses, "text-ink")}>
                    {scopeShort[row.scope]}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>
                    {rangesLabel(row.dates)}
                  </td>
                  <td className={cn(cellClasses, "text-ink")}>{row.nights}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Note tone="info" title="Affected scope" className="mt-5">
          {channelLabel(overlapChannels)} arrivals on{" "}
          {rangesLabel(overlapDates)} overlap.
          {freeChannels.length
            ? ` The ${channelLabel(freeChannels)} portion may be valid independently; resolve before save.`
            : " Resolve before save."}
        </Note>
      </section>

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => setModal("edit")}
          className={cn(outlineButton, buttonSize, "border-brand-500/50")}
        >
          Edit rule
        </button>
        <button
          type="button"
          onClick={() => setModal("review")}
          className={cn(primaryButton, buttonSize)}
        >
          Review replacement
        </button>
      </div>

      {modal === "edit" ? (
        <OverrideModal
          propertyId={propertyId}
          type={type}
          minimums={records.minimums}
          overrides={records.overrides}
          initial={draft}
          onClose={() => setModal(null)}
          onSaved={() => setLeaving(true)}
        />
      ) : modal === "review" ? (
        <ReviewReplacement
          propertyId={propertyId}
          today={today}
          typeName={type.name}
          draft={draft}
          conflicts={conflicts}
          records={records}
          onClose={() => setModal(null)}
          onApplied={() => setLeaving(true)}
        />
      ) : null}
    </PricingFrame>
  );
}

function ReviewReplacement({
  propertyId,
  today,
  typeName,
  draft,
  conflicts,
  records,
  onClose,
  onApplied,
}: {
  propertyId: string;
  today: string;
  typeName: string;
  draft: OverrideDraft;
  conflicts: ReturnType<typeof overrideConflicts>;
  records: ReturnType<typeof useTypeContext>["records"];
  onClose: () => void;
  onApplied: () => void;
}) {
  const router = useRouter();
  const account = useAccount();
  const [pending, setPending] = useState(false);
  const others = records.overrides.filter(
    (item) => item.reference !== draft.editing,
  );
  const newDates = draftDates(draft);
  const newChannels = scopeChannels(draft.scope);
  const covered = (date: string, channel: Channel) =>
    newDates.includes(date) && newChannels.includes(channel);

  const dates = [
    ...new Set([
      ...newDates,
      ...conflicts.flatMap(({ override }) =>
        datesBetween(override.from, shiftDay(override.to, 1)),
      ),
    ]),
  ].sort();

  const rows = dates.flatMap((date) => {
    const cells = (["direct", "marketplace"] as Channel[])
      .map((channel) => {
        const before = effectiveMinimum(
          records.minimums,
          others,
          date,
          channel,
        );
        const isNew = covered(date, channel);
        if (!isNew && !before.override) return null;
        const beforeText = `${nightsWord(before.nights)} · ${before.override?.name ?? "Standard minimum"}`;
        const afterText = isNew
          ? `${nightsWord(draft.nights)} · ${before.override ? "Replaced" : "New rule"}`
          : `${nightsWord(before.nights)} · Kept`;
        return { channel, beforeText, afterText };
      })
      .filter((cell) => cell !== null);
    if (
      cells.length === 2 &&
      cells[0].beforeText === cells[1].beforeText &&
      cells[0].afterText === cells[1].afterText
    )
      return [{ date, ...cells[0], channel: "Both" }];
    return cells.map((cell) => ({
      date,
      ...cell,
      channel: channelTitles[cell.channel],
    }));
  });

  const replacedSummary = conflicts.map(({ override, dates: hits }) => {
    const hitDates = [...new Set(hits.map((hit) => hit.date))];
    const kept = datesBetween(override.from, shiftDay(override.to, 1)).filter(
      (date) =>
        scopeChannels(override.scope).some(
          (channel) =>
            !hits.some((hit) => hit.date === date && hit.channel === channel),
        ),
    );
    return { override, hitDates, kept };
  });

  const apply = async () => {
    setPending(true);
    await wait(900);
    onApplied();
    const reference = saveOverride(
      propertyId,
      today,
      draft,
      account.name,
      conflicts.map(({ override, dates: hits }) => ({
        reference: override.reference,
        dates: hits,
      })),
    );
    setOverrideDraft(propertyId, null);
    toast({
      title: "Replacement applied",
      description: `${reference} · ${nightsWord(draft.nights)} for ${scopeShort[draft.scope]} arrivals ${rangesLabel(newDates)}.`,
      tone: "success",
    });
    onClose();
    router.push(pricingHrefs(propertyId, draft.roomTypeId).override(reference));
  };

  return (
    <Modal
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Review minimum-stay replacement"
      description={`${typeName} · ${scopeLabels[draft.scope]}`}
    >
      <div className="border-t border-line pt-4">
        <p className="text-[15px] font-bold text-ink">
          Minimum stays after saving
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-[13px]">
            <TableHead columns={["Arrival", "Channel", "Before", "After"]} />
            <tbody>
              {rows.map((row) => (
                <tr
                  key={`${row.date}-${row.channel}`}
                  className="border-b border-line"
                >
                  <td className="px-3 py-3 font-semibold text-ink">
                    {dayLabel(row.date)}
                  </td>
                  <td className="px-3 py-3 text-ink">{row.channel}</td>
                  <td className="px-3 py-3 text-ink">{row.beforeText}</td>
                  <td className="px-3 py-3 text-ink">{row.afterText}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Note
          tone="info"
          title="Applies to new eligible bookings"
          className="mt-5"
        >
          {replacedSummary.map(({ override, hitDates, kept }) => (
            <p key={override.reference}>
              {override.name} is replaced for {rangesLabel(hitDates)} only.
              {kept.length
                ? ` It keeps ${rangesLabel(kept)}.`
                : " No arrival dates remain on it."}
            </p>
          ))}
          <p>Confirmed bookings and valid holds keep their terms.</p>
        </Note>
      </div>
      <ModalFooter>
        <ModalButton tone="secondary" onClick={onClose} disabled={pending}>
          Back
        </ModalButton>
        <ModalButton pending={pending} onClick={apply}>
          Apply replacement
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}
