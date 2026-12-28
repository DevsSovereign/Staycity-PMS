"use client";

import { useCallback, useRef } from "react";
import { createOperationReference } from "./client";
import { isApiError } from "./errors";

export function useOperationReference(prefix: string) {
  const reference = useRef<string | null>(null);

  const current = useCallback(() => {
    reference.current ??= createOperationReference(prefix);
    return reference.current;
  }, [prefix]);

  const settle = useCallback((error?: unknown) => {
    const definitive =
      error === undefined || (isApiError(error) && error.status < 500);
    if (definitive) reference.current = null;
  }, []);

  return { current, settle };
}
