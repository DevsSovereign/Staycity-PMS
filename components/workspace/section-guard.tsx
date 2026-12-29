"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { navSections } from "@/lib/navigation/pms-nav";
import { requiredPermissions } from "@/lib/navigation/route-access";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";

export function SectionGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { routeKey, can } = useWorkspace();
  const prefix = `/properties/${routeKey}/`;
  const path = pathname.startsWith(prefix)
    ? decodeURIComponent(pathname.slice(prefix.length))
    : "";
  const allowed = requiredPermissions(path).every((permission) =>
    can(permission),
  );

  if (allowed) return children;

  const home = navSections
    .flatMap((section) => section.items)
    .find((item) => !item.permission || can(item.permission));

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Lock className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-bold text-ink">
        You don&apos;t have access to this page
      </h1>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">
        Your role at this property doesn&apos;t include it. Ask your property
        manager if you need access.
      </p>
      {home ? (
        <Link
          href={`${prefix}${home.slug}`}
          className={cn(
            "mt-5 inline-flex h-10 items-center rounded-lg bg-brand-500 px-5 text-[13px] font-semibold text-white hover:bg-brand-600",
            focusRing,
          )}
        >
          Go to {home.label}
        </Link>
      ) : null}
    </div>
  );
}
