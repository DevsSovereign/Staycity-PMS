"use client";

import { offerName, useOffers, useSpace } from "@/lib/rooms/inventory";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import {
  CapacityConflictPage,
  ChangeRoomType,
  RetirePhysicalRoom,
  ReviewRoomTypeChange,
  RoomTypeChanged,
} from "./physical-room-changes";
import {
  PhysicalRoomDetail,
  PhysicalRoomHistory,
} from "./physical-room-detail";

export type PhysicalView =
  | "detail"
  | "history"
  | "retire"
  | "conflict"
  | "change-type"
  | "review"
  | "done";

const views = {
  detail: PhysicalRoomDetail,
  history: PhysicalRoomHistory,
  retire: RetirePhysicalRoom,
  conflict: CapacityConflictPage,
  "change-type": ChangeRoomType,
  review: ReviewRoomTypeChange,
  done: RoomTypeChanged,
};

export function PhysicalRoomRoute({
  propertyId,
  roomId,
  view,
}: {
  propertyId: string;
  roomId: string;
  view: PhysicalView;
}) {
  const space = useSpace(roomId);
  const offers = useOffers(true);

  if (space.isPending) return <PageSpinner />;

  if (space.error)
    return (
      <LoadError
        error={space.error}
        onRetry={() => space.refetch()}
        retrying={space.isFetching}
      />
    );

  const room = space.data;
  const types = (offers.data ?? []).map((offer) => ({
    id: offer.id,
    name: offerName(offer),
    status: offer.status,
  }));
  const typeName =
    room.offer?.name ??
    types.find((type) => type.id === room.offerId)?.name ??
    "Room";

  const View = views[view];
  return (
    <View
      key={`${view}-${room.id}`}
      propertyId={propertyId}
      room={room}
      typeName={typeName}
      types={types}
    />
  );
}
