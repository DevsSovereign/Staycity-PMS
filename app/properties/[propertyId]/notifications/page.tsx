import { Suspense } from "react";
import type { Metadata } from "next";
import { NotificationsPage } from "@/components/pms/notifications-page";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Notifications",
};

export default function PropertyNotificationsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <NotificationsPage />
    </Suspense>
  );
}
