import { Suspense } from "react";
import type { Metadata } from "next";
import { NewTypeRoute } from "@/components/rooms/unit-routes";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/rooms/types/new">;

export const metadata: Metadata = {
  title: "Add room type",
};

export default function AddRoomTypePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <NewTypeRoute key={propertyId} propertyId={propertyId} />;
}
