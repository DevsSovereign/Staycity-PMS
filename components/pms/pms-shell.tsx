"use client";

import { useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Sidebar } from "./sidebar";
import { Topbar, type PropertySummary } from "./topbar";

type PmsShellProps = {
  property: PropertySummary;
  properties: PropertySummary[];
  children: ReactNode;
};

export function PmsShell({ property, properties, children }: PmsShellProps) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <Sidebar
        propertyId={property.id}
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
        <Topbar
          property={property}
          properties={properties}
          onOpenNav={() => setNavOpen(true)}
        />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
