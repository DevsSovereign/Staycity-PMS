"use client";

import type { SalesChannel } from "@/lib/data/availability-records";
import type { ApprovedRoomType } from "@/lib/data/room-registration";
import { useInventoryModel } from "@/lib/rooms/unit-store";
import { AddRoomType } from "./add-room-type";
import { AvailabilityBreakdown } from "./nightly-availability";
import { PhysicalRoomRoute } from "./physical-route";
import { RoomTypeRoute, type RoomTypeView } from "./room-type-route";
import { RoomTypes } from "./room-types";
import { UnitBreakdown } from "./unit-calendar";
import { UnitForm } from "./unit-form";
import { UnitOfferDetail } from "./unit-offer-detail";
import { PreviewBar } from "./unit-parts";
import { UnitRecord } from "./unit-record";
import { UnitRegister } from "./unit-register";
import { UnitOffers } from "./unit-offers";

type PropertyProps = { propertyId: string; roomTypes: ApprovedRoomType[] };

export function TypesRoute({ propertyId, roomTypes }: PropertyProps) {
  const model = useInventoryModel();
  return (
    <>
      {model === "hotel" ? (
        <RoomTypes propertyId={propertyId} roomTypes={roomTypes} />
      ) : (
        <UnitOffers key={model} propertyId={propertyId} model={model} />
      )}
      <PreviewBar />
    </>
  );
}

export function NewTypeRoute({ propertyId }: { propertyId: string }) {
  const model = useInventoryModel();
  return (
    <>
      {model === "hotel" ? (
        <AddRoomType propertyId={propertyId} />
      ) : (
        <UnitForm key={model} propertyId={propertyId} model={model} />
      )}
      <PreviewBar />
    </>
  );
}

export function TypeRoute({
  propertyId,
  roomTypeId,
  roomTypes,
  view,
}: PropertyProps & { roomTypeId: string; view: RoomTypeView }) {
  const model = useInventoryModel();
  if (model === "hotel")
    return (
      <>
        <RoomTypeRoute
          propertyId={propertyId}
          roomTypeId={roomTypeId}
          roomTypes={roomTypes}
          view={view}
        />
        <PreviewBar />
      </>
    );
  const key = `${model}-${roomTypeId}`;
  return (
    <>
      {view === "edit" ? (
        <UnitForm
          key={key}
          propertyId={propertyId}
          model={model}
          offerId={roomTypeId}
        />
      ) : view === "register" ? (
        <UnitRegister
          key={key}
          propertyId={propertyId}
          model={model}
          offerId={roomTypeId}
        />
      ) : (
        <UnitOfferDetail
          key={key}
          propertyId={propertyId}
          model={model}
          offerId={roomTypeId}
        />
      )}
      <PreviewBar />
    </>
  );
}

export function PhysicalUnitRoute({
  propertyId,
  roomId,
  roomTypes,
}: PropertyProps & { roomId: string }) {
  const model = useInventoryModel();
  return (
    <>
      {model === "hotel" ? (
        <PhysicalRoomRoute
          propertyId={propertyId}
          roomId={roomId}
          roomTypes={roomTypes}
          view="detail"
        />
      ) : (
        <UnitRecord
          key={`${model}-${roomId}`}
          propertyId={propertyId}
          model={model}
          unitId={roomId}
        />
      )}
      <PreviewBar />
    </>
  );
}

export function BreakdownRoute({
  propertyId,
  roomTypes,
  roomTypeId,
  night,
  channel,
}: PropertyProps & {
  roomTypeId: string;
  night: string;
  channel: SalesChannel;
}) {
  const model = useInventoryModel();
  return (
    <>
      {model === "hotel" ? (
        <AvailabilityBreakdown
          propertyId={propertyId}
          roomTypes={roomTypes}
          roomTypeId={roomTypeId}
          night={night}
          channel={channel}
        />
      ) : (
        <UnitBreakdown
          key={`${model}-${roomTypeId}-${night}`}
          propertyId={propertyId}
          model={model}
          offerId={roomTypeId}
          night={night}
          channel={channel}
        />
      )}
      <PreviewBar />
    </>
  );
}
