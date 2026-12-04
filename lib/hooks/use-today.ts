import { useSyncExternalStore } from "react";
import { toDateKey } from "@/lib/utils/dates";

const subscribe = () => () => {};

export function useToday() {
  return useSyncExternalStore(
    subscribe,
    () => toDateKey(new Date()),
    () => null,
  );
}
