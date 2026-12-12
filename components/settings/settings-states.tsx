"use client";

import { useTransition } from "react";
import Link from "next/link";
import { CircleAlert, LoaderCircle, LockKeyholeOpen } from "lucide-react";
import { markSettingsLoaded } from "@/lib/settings/settings-store";
import { wait } from "@/lib/utils/wait";
import { SettingsPage, StateCard, stateAction } from "./settings-parts";

export function NoAccess({
  propertyId,
  title,
}: {
  propertyId: string;
  title: string;
}) {
  return (
    <SettingsPage
      propertyId={propertyId}
      crumb={title}
      title={title}
      description="View property settings."
    >
      <StateCard
        icon={LockKeyholeOpen}
        title="You don’t have access to edit this setting"
        text="Only authorised Hosts and Property Managers can modify this property’s configuration. You can manage your own account and view permitted stay policies."
        action={
          <Link
            href={`/properties/${propertyId}/settings`}
            className={stateAction}
          >
            Back to Settings
          </Link>
        }
      />
    </SettingsPage>
  );
}

export function SettingsUnavailable({ propertyId }: { propertyId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <SettingsPage
      propertyId={propertyId}
      crumb="Stay policies"
      title="Stay policies"
      description="Manage the current property policy configuration."
    >
      <StateCard
        icon={CircleAlert}
        title="Settings data is unavailable"
        text="We couldn’t retrieve the current configuration. No settings have changed. Try again before making an edit."
        action={
          <button
            type="button"
            disabled={pending}
            aria-busy={pending || undefined}
            onClick={() =>
              startTransition(async () => {
                await wait(900);
                markSettingsLoaded();
              })
            }
            className={stateAction}
          >
            {pending ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-label="Loading"
              />
            ) : (
              "Try again"
            )}
          </button>
        }
      />
    </SettingsPage>
  );
}
