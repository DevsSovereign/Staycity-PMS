"use client";

import Link from "next/link";
import { LockKeyholeOpen } from "lucide-react";
import {
  SettingsPage,
  StateCard,
  stateAction,
  useSettingsBase,
} from "./settings-parts";

export function NoAccess({ title }: { title: string }) {
  const base = useSettingsBase();
  return (
    <SettingsPage
      crumb={title}
      title={title}
      description="View property settings."
    >
      <StateCard
        icon={LockKeyholeOpen}
        title="You don’t have access to edit this setting"
        text="Only authorised Hosts and Property Managers can modify this property’s configuration. You can manage your own account and view permitted stay policies."
        action={
          <Link href={base} className={stateAction}>
            Back to Settings
          </Link>
        }
      />
    </SettingsPage>
  );
}
