"use client";

import type { DeskData } from "@/lib/data/front-desk";
import { useDeskPreview } from "@/lib/front-desk/front-desk-store";
import { ReadinessModal, TypeReadinessModal } from "./arrival-readiness";
import { CheckInFlow } from "./check-in";
import { UnresolvedArrivalModal } from "./unresolved-arrival";

export type DeskModal =
  | null
  | { kind: "readiness" }
  | { kind: "type"; typeId: string; fromReadiness: boolean }
  | { kind: "check-in"; reference: string; mode: "check-in" | "status" }
  | { kind: "unresolved" };

export function DeskModalHost({
  propertyId,
  today,
  data,
  modal,
  onChange,
  onViewArrivals,
}: {
  propertyId: string;
  today: string;
  data: DeskData;
  modal: DeskModal;
  onChange: (modal: DeskModal) => void;
  onViewArrivals: (typeId?: string) => void;
}) {
  const preview = useDeskPreview();
  const close = () => onChange(null);
  if (!modal) return null;
  if (modal.kind === "readiness") {
    return (
      <ReadinessModal
        propertyId={propertyId}
        data={data}
        today={today}
        failed={preview.scenario === "readiness-error"}
        onClose={close}
        onViewArrivals={(intent) => {
          close();
          onViewArrivals(intent.typeId);
        }}
        onReviewType={(typeId) =>
          onChange({ kind: "type", typeId, fromReadiness: true })
        }
      />
    );
  }
  if (modal.kind === "type") {
    return (
      <TypeReadinessModal
        propertyId={propertyId}
        data={data}
        today={today}
        typeId={modal.typeId}
        onBack={() =>
          modal.fromReadiness ? onChange({ kind: "readiness" }) : close()
        }
        onClose={close}
        onViewArrivals={(intent) => {
          close();
          onViewArrivals(intent.typeId);
        }}
      />
    );
  }
  if (modal.kind === "unresolved") {
    if (!data.unresolved) return null;
    const reference = data.unresolved.reference;
    return (
      <UnresolvedArrivalModal
        propertyId={propertyId}
        today={today}
        data={data}
        arrival={data.unresolved}
        onClose={close}
        onCheckIn={() =>
          onChange({ kind: "check-in", reference, mode: "check-in" })
        }
      />
    );
  }
  return (
    <CheckInFlow
      key={`${modal.reference}-${modal.mode}`}
      propertyId={propertyId}
      today={today}
      data={data}
      reference={modal.reference}
      mode={modal.mode}
      onClose={close}
      onViewArrivals={(typeId) => {
        close();
        onViewArrivals(typeId);
      }}
    />
  );
}
