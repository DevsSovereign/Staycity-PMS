"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  getInitialRoomInventory,
  getRoomInventorySnapshot,
  parseRoomInventorySnapshot,
  roomInventoryChangedEvent,
} from "@/lib/data/room-inventory";

export function useRoomInventory(propertyId: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const onStorage = (event: StorageEvent) => {
        if (
          event.key === null ||
          event.key === `staycity-pms:room-inventory:${propertyId}`
        ) {
          onStoreChange();
        }
      };

      window.addEventListener(roomInventoryChangedEvent, onStoreChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(roomInventoryChangedEvent, onStoreChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [propertyId],
  );
  const getSnapshot = useCallback(
    () => getRoomInventorySnapshot(propertyId),
    [propertyId],
  );
  const getServerSnapshot = useCallback(
    () => JSON.stringify(getInitialRoomInventory(propertyId)),
    [propertyId],
  );

  return parseRoomInventorySnapshot(
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot),
  );
}
