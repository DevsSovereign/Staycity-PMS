"use client";

import { useOffer } from "@/lib/rooms/inventory";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { ActivateRoomType } from "./activate-room-type";
import { EditRoomType } from "./edit-room-type";
import { RegisterAdditionalRooms } from "./register-more-rooms";
import { RetireRoomType } from "./retire-room-type";
import { EditRoomTypePhotos } from "./room-type-changes";
import { RoomTypeDetail } from "./room-type-detail";

const views = {
  detail: RoomTypeDetail,
  edit: EditRoomType,
  photos: EditRoomTypePhotos,
  retire: RetireRoomType,
  activate: ActivateRoomType,
  register: RegisterAdditionalRooms,
};

export type RoomTypeView = keyof typeof views;

export function RoomTypeRoute({
  propertyId,
  roomTypeId,
  view,
}: {
  propertyId: string;
  roomTypeId: string;
  view: RoomTypeView;
}) {
  const offer = useOffer(roomTypeId);
  if (offer.isPending) return <PageSpinner />;
  if (offer.error)
    return (
      <LoadError
        error={offer.error}
        onRetry={() => offer.refetch()}
        retrying={offer.isFetching}
      />
    );
  const View = views[view];
  return (
    <View
      key={`${roomTypeId}-${view}`}
      propertyId={propertyId}
      offer={offer.data}
    />
  );
}
