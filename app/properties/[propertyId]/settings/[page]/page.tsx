import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChangeHistory } from "@/components/settings/change-history";
import { CommercialPolicies } from "@/components/settings/commercial-policies";
import { NotificationPreferences } from "@/components/settings/notification-preferences";
import { PropertyProfile } from "@/components/settings/property-profile";
import { SecurityAccess } from "@/components/settings/security-access";
import { canManageSettings } from "@/components/settings/settings-overview";
import { NoAccess } from "@/components/settings/settings-states";
import {
  EditHouseRules,
  EditStayPolicies,
  StayPoliciesView,
} from "@/components/settings/stay-policies";
import { UserAccount } from "@/components/settings/user-account";
import { PageSpinner } from "@/components/ui/page-spinner";
import { getProperty } from "@/lib/data/properties";
import { getPropertyProfile } from "@/lib/data/property-profile";

type Props = PageProps<"/properties/[propertyId]/settings/[page]">;

const titles: Record<string, string> = {
  profile: "Property profile",
  "stay-policies": "Stay policies",
  "edit-stay-policies": "Edit stay policies",
  "edit-house-rules": "Edit house rules",
  "commercial-policies": "Commercial policies",
  history: "Settings change history",
  account: "My account",
  security: "Security",
  notifications: "Notification preferences",
};

const managerOnly = new Set([
  "profile",
  "edit-stay-policies",
  "edit-house-rules",
  "commercial-policies",
  "history",
]);

export function generateStaticParams() {
  return Object.keys(titles).map((page) => ({ page }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return { title: titles[page] };
}

export default function SettingsSectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SettingsSection params={params} />
    </Suspense>
  );
}

async function SettingsSection({ params }: { params: Props["params"] }) {
  const { propertyId, page } = await params;
  const property = getProperty(propertyId);
  const profile = getPropertyProfile(propertyId);
  if (!property || !profile || !titles[page]) notFound();
  const manager = canManageSettings(property);
  if (managerOnly.has(page) && !manager) {
    return <NoAccess propertyId={propertyId} title={titles[page]} />;
  }

  switch (page) {
    case "profile":
      return <PropertyProfile property={property} profile={profile} />;
    case "stay-policies":
      return (
        <StayPoliciesView
          propertyId={propertyId}
          timezone={profile.timezone}
          canEdit={manager}
        />
      );
    case "edit-stay-policies":
      return (
        <EditStayPolicies
          key={propertyId}
          propertyId={propertyId}
          timezone={profile.timezone}
        />
      );
    case "edit-house-rules":
      return <EditHouseRules key={propertyId} propertyId={propertyId} />;
    case "commercial-policies":
      return <CommercialPolicies propertyId={propertyId} />;
    case "history":
      return <ChangeHistory propertyId={propertyId} />;
    case "security":
      return <SecurityAccess propertyId={propertyId} />;
    case "notifications":
      return <NotificationPreferences propertyId={propertyId} />;
    default:
      return <UserAccount property={property} />;
  }
}
