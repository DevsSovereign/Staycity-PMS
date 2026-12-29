"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  guestRequestKeys,
  guestRequestsApi,
  type GuestRequestEscalationInput,
  type GuestRequestInput,
  type GuestRequestQuery,
  type GuestRequestRouteInput,
  type GuestRequestUpdateInput,
} from "@/lib/api/guests";
import { useOperationReference } from "@/lib/api/use-operation";
import { toast } from "@/lib/toast/toast-store";

export function useGuestRequestOptions() {
  const { propertyId, can } = useWorkspace();
  return useQuery({
    queryKey: guestRequestKeys.categories(propertyId),
    queryFn: () => guestRequestsApi.categories(propertyId),
    enabled: can("guestservice.read"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useGuestRequests(query: GuestRequestQuery) {
  const { propertyId, can } = useWorkspace();
  return useQuery({
    queryKey: guestRequestKeys.list(propertyId, query),
    queryFn: () => guestRequestsApi.list(propertyId, query),
    enabled: can("guestservice.read"),
    placeholderData: keepPreviousData,
  });
}

export function useGuestRequest(requestId: string) {
  const { propertyId, can } = useWorkspace();
  return useQuery({
    queryKey: guestRequestKeys.detail(propertyId, requestId),
    queryFn: () => guestRequestsApi.get(propertyId, requestId),
    enabled: can("guestservice.read") && Boolean(requestId),
  });
}

function useInvalidateGuestRequests() {
  const { propertyId } = useWorkspace();
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: guestRequestKeys.all(propertyId),
    });
}

export function useCreateGuestRequest() {
  const { propertyId } = useWorkspace();
  const op = useOperationReference("OP-GUEST-REQUEST");
  const invalidate = useInvalidateGuestRequests();
  return useMutation({
    mutationFn: (body: GuestRequestInput) =>
      guestRequestsApi.create(propertyId, {
        ...body,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      return invalidate();
    },
    onError: (error) => op.settle(error),
  });
}

export function useAddGuestRequestUpdate(requestId: string) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateGuestRequests();
  return useMutation({
    mutationFn: (body: GuestRequestUpdateInput) =>
      guestRequestsApi.update(propertyId, requestId, body),
    onSuccess: () => {
      toast({ title: "Guest request updated" });
      return invalidate();
    },
  });
}

export function useRouteGuestRequest(requestId: string) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateGuestRequests();
  return useMutation({
    mutationFn: (body: GuestRequestRouteInput) =>
      guestRequestsApi.route(propertyId, requestId, body),
    onSuccess: () => {
      toast({ title: "Guest request routed" });
      return invalidate();
    },
  });
}

export function useEscalateGuestRequest(requestId: string) {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateGuestRequests();
  return useMutation({
    mutationFn: (body: GuestRequestEscalationInput) =>
      guestRequestsApi.escalate(propertyId, requestId, body),
    onSuccess: () => {
      toast({ title: "Guest request escalated" });
      return invalidate();
    },
  });
}
