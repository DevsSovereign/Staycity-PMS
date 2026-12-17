"use client";

import Link from "next/link";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useAllRooms } from "@/lib/rooms/registration-store";
import { useRoomTypeList } from "@/lib/rooms/room-type-store";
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
  roomTypes,
  view,
}: {
  propertyId: string;
  roomId: string;
  roomTypes: ApprovedRoomType[];
  view: PhysicalView;
}) {
  const rooms = useAllRooms(propertyId);
  const types = useRoomTypeList(propertyId, roomTypes);
  const room = rooms.find((item) => item.id === roomId);

  if (!room)
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-xl font-bold text-ink">Room not found</p>
        <p className="mt-1 text-sm text-ink-muted">
          This physical room isn&apos;t registered for this property.
        </p>
        <Link
          href={`/properties/${propertyId}/rooms/physical`}
          className="mt-4 rounded text-sm font-semibold text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
        >
          Back to Physical rooms
        </Link>
      </div>
    );

  const View = views[view];
  return (
    <View
      key={`${view}-${room.id}`}
      propertyId={propertyId}
      room={room}
      typeName={
        types.find((type) => type.id === room.roomTypeId)?.name ?? "Room"
      }
      types={types}
    />
  );
}
