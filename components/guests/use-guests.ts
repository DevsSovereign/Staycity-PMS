"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  guestKeys,
  guestsApi,
  type GuestCorrection,
  type GuestLookup,
  type GuestProfileQuery,
  type GuestQuery,
} from "@/lib/api/guests";
import { useOperationReference } from "@/lib/api/use-operation";
import { toast } from "@/lib/toast/toast-store";

export function useGuestDirectory(query: GuestQuery) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: guestKeys.list(propertyId, query),
    queryFn: () => guestsApi.list(propertyId, query),
    placeholderData: keepPreviousData,
  });
}

export function useGuestCount(query: GuestQuery, enabled: boolean) {
  const { propertyId } = useWorkspace();
  const counted = { ...query, page: 1, pageSize: 1 };
  return useQuery({
    queryKey: guestKeys.list(propertyId, counted),
    queryFn: () => guestsApi.list(propertyId, counted),
    select: (data) => data.pagination.total,
    enabled,
  });
}

export function useGuestProfile(profileId: string, query: GuestProfileQuery) {
  const { propertyId } = useWorkspace();
  return useQuery({
    queryKey: guestKeys.profile(propertyId, profileId, query),
    queryFn: () => guestsApi.get(propertyId, profileId, query),
    placeholderData: keepPreviousData,
  });
}

export function useGuestNotes(profileId: string, includeCorrected: boolean) {
  const { propertyId } = useWorkspace();
  const query = { includeCorrected, pageSize: 50 };
  return useQuery({
    queryKey: guestKeys.notes(propertyId, profileId, query),
    queryFn: () => guestsApi.notes(propertyId, profileId, query),
  });
}

export function lookupBody(term: string): GuestLookup {
  const value = term.trim();
  if (value.includes("@")) return { email: value };
  if (/^\+?[\d\s()-]{5,}$/.test(value)) return { phone: value };
  return { fullName: value };
}

export function useGuestLookup(term: string) {
  const { propertyId } = useWorkspace();
  const body = lookupBody(term);
  return useQuery({
    queryKey: guestKeys.lookup(propertyId, body),
    queryFn: () => guestsApi.lookup(propertyId, body),
    enabled: term.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

function useInvalidateGuests() {
  const { propertyId } = useWorkspace();
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: guestKeys.all(propertyId) });
}

export function useCorrectGuest(profileId: string) {
  const { propertyId } = useWorkspace();
  const op = useOperationReference("OP-GUEST");
  const invalidate = useInvalidateGuests();
  return useMutation({
    mutationFn: (body: GuestCorrection) =>
      guestsApi.correct(propertyId, profileId, {
        ...body,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      toast({ title: "Guest details updated" });
      return invalidate();
    },
    onError: (error) => op.settle(error),
  });
}

export function useAddGuestNote(profileId: string) {
  const { propertyId } = useWorkspace();
  const op = useOperationReference("OP-GUEST-NOTE");
  const invalidate = useInvalidateGuests();
  return useMutation({
    mutationFn: (body: { body: string; category?: string }) =>
      guestsApi.addNote(propertyId, profileId, {
        ...body,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      toast({ title: "Note saved" });
      return invalidate();
    },
    onError: (error) => op.settle(error),
  });
}

export function useCorrectGuestNote() {
  const { propertyId } = useWorkspace();
  const invalidate = useInvalidateGuests();
  return useMutation({
    mutationFn: ({
      noteId,
      ...body
    }: {
      noteId: string;
      body: string;
      reason: string;
    }) => guestsApi.correctNote(propertyId, noteId, body),
    onSuccess: () => {
      toast({ title: "Note corrected" });
      return invalidate();
    },
  });
}

export function useCorrectAssociation() {
  const { propertyId } = useWorkspace();
  const op = useOperationReference("OP-GUEST-LINK");
  const invalidate = useInvalidateGuests();
  return useMutation({
    mutationFn: ({
      associationId,
      ...body
    }: {
      associationId: string;
      guestProfileId: string;
      reason: string;
    }) =>
      guestsApi.correctAssociation(propertyId, associationId, {
        ...body,
        operationReference: op.current(),
      }),
    onSuccess: () => {
      op.settle();
      toast({ title: "Booking link corrected" });
      return invalidate();
    },
    onError: (error) => op.settle(error),
  });
}
