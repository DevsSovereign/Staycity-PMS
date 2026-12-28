"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import type { StaffProperty } from "@/lib/api/auth";
import { useMe } from "@/lib/api/use-session";
import {
  findProperty,
  workspaceApi,
  workspaceKeys,
  type HmsContext,
} from "@/lib/api/workspace";

export type Workspace = HmsContext & {
  propertyId: string;
  routeKey: string;
  email: string;
  displayName: string;
  properties: StaffProperty[];
  can: (permission: string) => boolean;
};

const WorkspaceContext = createContext<Workspace | null>(null);

type WorkspaceProviderProps = {
  routeKey: string;
  children: ReactNode;
};

export function WorkspaceProvider({
  routeKey,
  children,
}: WorkspaceProviderProps) {
  const me = useMe();
  const selected = me.data ? findProperty(me.data.properties, routeKey) : null;
  const propertyId = selected?.propertyId ?? "";

  const context = useQuery({
    queryKey: workspaceKeys.context(propertyId),
    queryFn: () => workspaceApi.context(propertyId),
    enabled: Boolean(propertyId),
  });

  const workspace = useMemo<Workspace | null>(() => {
    if (!me.data || !context.data) return null;
    const permissions = new Set(context.data.permissions);
    return {
      ...context.data,
      propertyId,
      routeKey,
      email: me.data.email,
      displayName: context.data.actor.name ?? me.data.fullName ?? me.data.email,
      properties: me.data.properties,
      can: (permission) => permissions.has(permission),
    };
  }, [me.data, context.data, propertyId, routeKey]);

  if (me.data && !selected) notFound();

  const failed = me.error ?? context.error;
  if (failed) {
    return (
      <div className="flex min-h-dvh bg-canvas">
        <LoadError
          error={failed}
          onRetry={() => (me.error ? me.refetch() : context.refetch())}
          retrying={me.isFetching || context.isFetching}
        />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="flex min-h-dvh bg-canvas">
        <PageSpinner />
      </div>
    );
  }

  return (
    <WorkspaceContext.Provider value={workspace}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  }
  return workspace;
}
