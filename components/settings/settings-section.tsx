"use client";

import { notFound } from "next/navigation";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { settingsTitles } from "@/lib/settings/titles";
import { ChangeHistory } from "./change-history";
import { CommercialPolicies } from "./commercial-policies";
import { NotificationPreferences } from "./notification-preferences";
import { PropertyProfile } from "./property-profile";
import { SecurityAccess } from "./security-access";
import { NoAccess } from "./settings-states";
import {
  EditHouseRules,
  EditStayPolicies,
  StayPoliciesView,
} from "./stay-policies";
import { UserAccount } from "./user-account";

export const requiredPermission: Record<string, string> = {
  profile: "setup.write",
  "edit-stay-policies": "setup.write",
  "edit-house-rules": "setup.write",
  "commercial-policies": "setup.write",
  history: "activity.read",
};

export function SettingsSection({ page }: { page: string }) {
  const { can } = useWorkspace();
  if (!settingsTitles[page]) notFound();
  const permission = requiredPermission[page];
  if (permission && !can(permission)) {
    return <NoAccess title={settingsTitles[page]} />;
  }

  switch (page) {
    case "profile":
      return <PropertyProfile />;
    case "stay-policies":
      return <StayPoliciesView />;
    case "edit-stay-policies":
      return <EditStayPolicies />;
    case "edit-house-rules":
      return <EditHouseRules />;
    case "commercial-policies":
      return <CommercialPolicies />;
    case "history":
      return <ChangeHistory />;
    case "security":
      return <SecurityAccess />;
    case "notifications":
      return <NotificationPreferences />;
    default:
      return <UserAccount />;
  }
}
