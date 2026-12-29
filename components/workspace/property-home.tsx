"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { navSections } from "@/lib/navigation/pms-nav";

export function PropertyHome() {
  const router = useRouter();
  const { routeKey, can } = useWorkspace();
  const first = navSections
    .flatMap((section) => section.items)
    .find((item) => !item.permission || can(item.permission));
  const target = `/properties/${routeKey}/${first?.slug ?? "dashboard"}`;

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return <PageSpinner />;
}
