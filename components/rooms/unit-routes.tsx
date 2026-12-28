"use client";

import { useWorkspace } from "@/components/workspace/workspace-provider";
import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { isUnitKind, useOffer } from "@/lib/rooms/inventory";
import { AddRoomType } from "./add-room-type";
import {
  AvailabilityBreakdown,
  type SalesChannel,
} from "./nightly-availability";
import { PhysicalRoomRoute } from "./physical-route";
import { RoomTypeRoute, type RoomTypeView } from "./room-type-route";
import { RoomTypes } from "./room-types";
import { UnitBreakdown } from "./unit-calendar";
import { UnitForm } from "./unit-form";
import { UnitOfferDetail } from "./unit-offer-detail";
import { UnitRecord } from "./unit-record";
import { UnitRegister } from "./unit-register";
import { UnitOffers } from "./unit-offers";

type PropertyProps = { propertyId: string };

function useShortlet() {
  return useWorkspace().property.propertyKind === "SHORTLET";
}

export function TypesRoute({ propertyId }: PropertyProps) {
  return useShortlet() ? (
    <UnitOffers propertyId={propertyId} />
  ) : (
    <RoomTypes propertyId={propertyId} />
  );
}

export function NewTypeRoute({ propertyId }: PropertyProps) {
  return useShortlet() ? (
    <UnitForm propertyId={propertyId} />
  ) : (
    <AddRoomType propertyId={propertyId} />
  );
}

export function TypeRoute({
  propertyId,
  roomTypeId,
  view,
}: PropertyProps & { roomTypeId: string; view: RoomTypeView }) {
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
  if (!isUnitKind(offer.data.kind))
    return (
      <RoomTypeRoute
        propertyId={propertyId}
        roomTypeId={roomTypeId}
        view={view}
      />
    );
  const key = `${roomTypeId}-${view}`;
  if (view === "edit")
    return <UnitForm key={key} propertyId={propertyId} offerId={roomTypeId} />;
  if (view === "register")
    return (
      <UnitRegister key={key} propertyId={propertyId} offerId={roomTypeId} />
    );
  return (
    <UnitOfferDetail key={key} propertyId={propertyId} offerId={roomTypeId} />
  );
}

export function PhysicalUnitRoute({
  propertyId,
  roomId,
}: PropertyProps & { roomId: string }) {
  return useShortlet() ? (
    <UnitRecord key={roomId} propertyId={propertyId} unitId={roomId} />
  ) : (
    <PhysicalRoomRoute propertyId={propertyId} roomId={roomId} view="detail" />
  );
}

export function BreakdownRoute({
  propertyId,
  roomTypeId,
  night,
  channel,
}: PropertyProps & {
  roomTypeId: string;
  night: string;
  channel: SalesChannel;
}) {
  return useShortlet() ? (
    <UnitBreakdown
      key={`${roomTypeId}-${night}`}
      propertyId={propertyId}
      offerId={roomTypeId}
      night={night}
      channel={channel}
    />
  ) : (
    <AvailabilityBreakdown
      propertyId={propertyId}
      roomTypeId={roomTypeId}
      night={night}
      channel={channel}
    />
  );
}
