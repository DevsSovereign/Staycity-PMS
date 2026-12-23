"use client";

import type { DeskStayRow } from "@/lib/api/front-desk";
import { ReadinessModal } from "./arrival-readiness";
import { CheckInFlow } from "./check-in";
import {
  LateArrivalModal,
  NoShowModal,
  UnresolvedArrivalModal,
} from "./unresolved-arrival";

export type DeskModal =
  | null
  | { kind: "readiness" }
  | { kind: "check-in"; rows: DeskStayRow[] }
  | { kind: "unresolved"; rows: DeskStayRow[] }
  | { kind: "late"; row: DeskStayRow }
  | { kind: "no-show"; row: DeskStayRow };

export function DeskModalHost({
  today,
  modal,
  onChange,
  onViewArrivals,
}: {
  today: string;
  modal: DeskModal;
  onChange: (modal: DeskModal) => void;
  onViewArrivals: (offer?: string) => void;
}) {
  const close = () => onChange(null);
  if (!modal) return null;
  if (modal.kind === "readiness") {
    return (
      <ReadinessModal
        today={today}
        onClose={close}
        onViewArrivals={(intent) => {
          close();
          onViewArrivals(intent.offer);
        }}
      />
    );
  }
  if (modal.kind === "unresolved") {
    return (
      <UnresolvedArrivalModal
        rows={modal.rows}
        onClose={close}
        onCheckIn={(row) => onChange({ kind: "check-in", rows: [row] })}
        onLate={(row) => onChange({ kind: "late", row })}
        onNoShow={(row) => onChange({ kind: "no-show", row })}
      />
    );
  }
  if (modal.kind === "late") {
    return <LateArrivalModal row={modal.row} onClose={close} />;
  }
  if (modal.kind === "no-show") {
    return <NoShowModal row={modal.row} onClose={close} />;
  }
  return (
    <CheckInFlow
      key={modal.rows.map((row) => row.stayId).join("-")}
      rows={modal.rows}
      onClose={close}
    />
  );
}
