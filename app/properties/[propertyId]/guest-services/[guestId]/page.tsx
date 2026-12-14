import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestProfile } from "@/components/guests/guest-profile";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/guest-services/[guestId]">;

export const metadata: Metadata = {
  title: "Guest profile",
};

export default function GuestProfilePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <GuestProfilePageContent params={params} />
    </Suspense>
  );
}

async function GuestProfilePageContent({
  params,
}: {
  params: Props["params"];
}) {
  const { propertyId, guestId } = await params;
  return <GuestProfile propertyId={propertyId} guestId={guestId} />;
}
