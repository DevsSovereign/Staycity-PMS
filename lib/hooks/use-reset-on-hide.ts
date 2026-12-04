"use client";

import { useEffectEvent, useLayoutEffect } from "react";

export function useResetOnHide(reset: () => void) {
  const onHide = useEffectEvent(reset);

  useLayoutEffect(() => {
    return () => onHide();
  }, []);
}
