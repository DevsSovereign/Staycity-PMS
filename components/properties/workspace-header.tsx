"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { useMe, useSignOut } from "@/lib/api/use-session";

export function WorkspaceHeader() {
  const me = useMe();
  const signOut = useSignOut();
  const name = me.data?.fullName ?? me.data?.email;

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface">
      <div className="flex h-17 items-center justify-between gap-4 px-6 lg:px-12">
        <Link
          href="/properties"
          className="flex items-center gap-6 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <Logo className="h-8" />
          <span aria-hidden="true" className="h-6 w-px bg-line-strong" />
          <span className="text-body font-semibold text-ink">PMS</span>
        </Link>

        <div className="flex items-center gap-6 sm:gap-8">
          {name ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={name} className="size-9 text-[13px]" />
              <span className="hidden text-body font-medium text-ink sm:inline">
                {name}
              </span>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => signOut.mutate()}
            disabled={signOut.isPending}
            className="rounded text-body text-brand-500 transition-colors hover:text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
