"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getStaffSnapshot,
  getStaffStorageKey,
  parseStaffSnapshot,
  staffChangedEvent,
} from "@/lib/data/staff";

export function useStaff(propertyId: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === getStaffStorageKey(propertyId)) {
          onStoreChange();
        }
      };

      window.addEventListener(staffChangedEvent, onStoreChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(staffChangedEvent, onStoreChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [propertyId],
  );

  const getSnapshot = useCallback(
    () => getStaffSnapshot(propertyId),
    [propertyId],
  );

  const getServerSnapshot = useCallback(
    () => getStaffSnapshot(propertyId),
    [propertyId],
  );

  return parseStaffSnapshot(
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot),
  );
}
