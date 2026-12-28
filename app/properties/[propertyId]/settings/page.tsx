import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsOverview } from "@/components/settings/settings-overview";
import { PageSpinner } from "@/components/ui/page-spinner";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SettingsOverview />
    </Suspense>
  );
}
