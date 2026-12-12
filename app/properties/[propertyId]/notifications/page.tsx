import { Suspense } from "react";
import type { Metadata } from "next";
import { NotificationsPage } from "@/components/pms/notifications-page";
import { PageSpinner } from "@/components/ui/page-spinner";

type Props = PageProps<"/properties/[propertyId]/notifications">;

export const metadata: Metadata = {
  title: "Notifications",
};

export default function PropertyNotificationsPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <Notifications params={params} />
    </Suspense>
  );
}

async function Notifications({ params }: { params: Props["params"] }) {
  const { propertyId } = await params;
  return <NotificationsPage key={propertyId} propertyId={propertyId} />;
}
