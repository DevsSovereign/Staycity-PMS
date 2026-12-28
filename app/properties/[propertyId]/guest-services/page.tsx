import { Suspense } from "react";
import type { Metadata } from "next";
import { GuestsOverview } from "@/components/guests/guests-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Guest Services",
};

export default function GuestServicesPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <GuestsOverview />
    </Suspense>
  );
}
