"use client";

import { useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { SectionGuard } from "@/components/workspace/section-guard";

export function PmsShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const { routeKey } = useWorkspace();

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <Sidebar
        propertyId={routeKey}
        open={navOpen}
        onNavigate={() => setNavOpen(false)}
      />

      {navOpen ? (
        <div
          aria-hidden="true"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
        />
      ) : null}

      <div className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Topbar onOpenNav={() => setNavOpen(true)} />
        <main className="flex flex-1 flex-col">
          <SectionGuard>{children}</SectionGuard>
        </main>
      </div>
      <Toaster />
    </div>
  );
}
