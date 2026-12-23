"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { staffApi, staffKeys, type AssignableRole } from "@/lib/api/staff";

export function useStaffRoles() {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: staffKeys.roles(propertyId),
    queryFn: () => staffApi.roles(propertyId),
    staleTime: 5 * 60_000,
  });
}

export function useStaffRoleLabel() {
  const roles = useStaffRoles();
  const items = roles.data?.items;
  return useCallback(
    (roleId: AssignableRole) =>
      items?.find((role) => role.id === roleId)?.label ?? humanize(roleId),
    [items],
  );
}

export function useStaffMember(grantId: string) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: staffKeys.detail(propertyId, grantId),
    queryFn: () => staffApi.get(propertyId, grantId),
  });
}
