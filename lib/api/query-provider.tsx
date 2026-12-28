"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setSessionEndHandler } from "./client";
import { isApiError } from "./errors";

function shouldRetry(failureCount: number, error: unknown) {
  if (isApiError(error) && error.status < 500) return false;
  return failureCount < 2;
}

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [client] = useState(createClient);

  useEffect(() => {
    setSessionEndHandler(() => {
      client.clear();
      router.replace("/login");
    });
  }, [client, router]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
