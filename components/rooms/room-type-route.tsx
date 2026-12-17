"use client";

import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
import { ActivateRoomType } from "./activate-room-type";
import { EditRoomType } from "./edit-room-type";
import { RegisterAdditionalRooms } from "./register-more-rooms";
import { RetireRoomType } from "./retire-room-type";
import { EditRoomTypePhotos, ReviewRoomTypeChanges } from "./room-type-changes";
import { RoomTypeDetail } from "./room-type-detail";
import { RoomTypeNotFound } from "./type-not-found";

const views = {
  detail: RoomTypeDetail,
  edit: EditRoomType,
  photos: EditRoomTypePhotos,
  review: ReviewRoomTypeChanges,
  retire: RetireRoomType,
  activate: ActivateRoomType,
};

export type RoomTypeView = keyof typeof views | "register";

export function RoomTypeRoute({
  propertyId,
  roomTypeId,
  roomTypes,
  view,
}: {
  propertyId: string;
  roomTypeId: string;
  roomTypes: ApprovedRoomType[];
  view: RoomTypeView;
}) {
  const list = useRoomTypeList(propertyId, roomTypes);
  const match = list.find((item) => item.id === roomTypeId);
  if (!match) return <RoomTypeNotFound propertyId={propertyId} />;
  const roomType: ApprovedRoomType = {
    id: match.id,
    name: match.name,
    approved: match.approved,
  };
  if (view === "register") {
    return (
      <RegisterAdditionalRooms
        key={`${propertyId}-${roomTypeId}`}
        propertyId={propertyId}
        roomType={roomType}
        roomTypes={list}
      />
    );
  }
  const View = views[view];
  return (
    <View
      key={`${propertyId}-${roomTypeId}`}
      propertyId={propertyId}
      roomType={roomType}
    />
  );
}
