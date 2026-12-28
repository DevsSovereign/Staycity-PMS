import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestRequestsOverview } from "@/components/guests/guest-requests";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Guest requests",
};

export default function GuestRequestsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <GuestRequestsOverview />
    </Suspense>
  );
}
