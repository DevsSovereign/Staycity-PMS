"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getGuestsSnapshot,
  getGuestsStorageKey,
  guestChangedEvent,
  parseGuestsSnapshot,
} from "@/lib/data/guests";

export function useGuests(propertyId: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (
          event.key === null ||
          event.key === getGuestsStorageKey(propertyId)
        ) {
          onStoreChange();
        }
      };

      window.addEventListener(guestChangedEvent, onStoreChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(guestChangedEvent, onStoreChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [propertyId],
  );

  const getSnapshot = useCallback(
    () => getGuestsSnapshot(propertyId),
    [propertyId],
  );

  const getServerSnapshot = useCallback(
    () => getGuestsSnapshot(propertyId),
    [propertyId],
  );

  return parseGuestsSnapshot(
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot),
  );
}
