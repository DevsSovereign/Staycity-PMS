"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { wait } from "@/lib/utils/wait";

export function useSimulatedSubmit() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const submitTo = (href: string) => {
    startTransition(async () => {
      await wait(800);
      router.push(href);
    });
  };

  return { pending, submitTo };
}
