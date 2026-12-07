"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  cleaningTeamChangedEvent,
  getCleaningTeamSnapshot,
  parseCleaningTeamSnapshot,
} from "@/lib/data/cleaning-team";

export function useCleaningTeam(propertyId: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (
          event.key === null ||
          event.key === `staycity-pms:cleaning-team:${propertyId}`
        ) {
          onStoreChange();
        }
      };

      window.addEventListener(cleaningTeamChangedEvent, onStoreChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(cleaningTeamChangedEvent, onStoreChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [propertyId],
  );
  const getSnapshot = useCallback(
    () => getCleaningTeamSnapshot(propertyId),
    [propertyId],
  );

  return parseCleaningTeamSnapshot(
    useSyncExternalStore(subscribe, getSnapshot, () => "[]"),
  );
}
