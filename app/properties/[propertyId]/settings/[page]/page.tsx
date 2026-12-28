import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsSection } from "@/components/settings/settings-section";
import { PageSpinner } from "@/components/ui/page-spinner";
import { settingsTitles } from "@/lib/settings/titles";

type Props = PageProps<"/properties/[propertyId]/settings/[page]">;

export function generateStaticParams() {
  return Object.keys(settingsTitles).map((page) => ({ page }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return { title: settingsTitles[page] };
}

export default function SettingsSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SettingsSectionContent params={params} />
    </Suspense>
  );
}

async function SettingsSectionContent({ params }: { params: Props["params"] }) {
  const { page } = await params;
  return <SettingsSection key={page} page={page} />;
}
