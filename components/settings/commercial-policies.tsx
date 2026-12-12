import Link from "next/link";
import {
  ChevronRight,
  Clock,
  Percent,
  ReceiptText,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  CardHeading,
  Pill,
  SettingRows,
  SettingsCard,
  SettingsLink,
  SettingsPage,
} from "./settings-parts";

const workflows: {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    href: "rooms/rates",
    title: "Rates and restrictions",
    description: "Rates, booking window and minimum stay.",
    icon: Percent,
  },
  {
    href: "rooms/charges",
    title: "Guest charges",
    description: "Applicable validated property charges.",
    icon: ReceiptText,
  },
  {
    href: "reservations",
    title: "Direct reservation terms",
    description: "Agreed payment and cancellation terms.",
    icon: Clock,
  },
];

export function CommercialPolicies({ propertyId }: { propertyId: string }) {
  return (
    <SettingsPage
      propertyId={propertyId}
      crumb="Commercial policies"
      title="Commercial policies"
      description="View applicable platform terms and open the existing commercial workflows."
    >
      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <SettingsCard>
          <CardHeading
            title="Marketplace booking policies"
            description="Managed by StayCity · Read-only for the property"
          />
          <p className="mt-3 text-[13px] font-bold text-ink">
            Standard cancellation policy
          </p>
          <SettingRows
            rows={[
              {
                label: "At least 7 days before check-in",
                value: "100% accommodation refund",
              },
              {
                label: "48 hours to under 7 days",
                value: "50% accommodation refund",
              },
              { label: "Under 48 hours", value: "No accommodation refund" },
              { label: "No-show", value: "No accommodation refund" },
            ]}
          />
          <p className="mt-4 text-xs text-ink-muted">
            Individual reservations retain their booked policy and applicable
            refundable tax/fee components. Exceptions follow the existing
            Finance and Support policy.
          </p>
        </SettingsCard>
        <SettingsCard>
          <CardHeading
            title="Marketplace financial terms"
            description="Applicable commercial terms; not editable here."
          />
          <SettingRows
            rows={[
              { label: "Commission", value: "15% of eligible accommodation" },
              { label: "Separate guest service fee", value: "None" },
              { label: "Settlement", value: "Eligible daily settlement" },
              {
                label: "Payout destination",
                value: <Pill tone="gray">Host-managed</Pill>,
              },
              { label: "Tax treatment", value: "Applicable verified profile" },
            ]}
          />
          <SettingsLink
            href={`/properties/${propertyId}/finance`}
            className="mt-4"
          >
            View Finance
          </SettingsLink>
        </SettingsCard>
      </div>

      <SettingsCard className="mt-3">
        <CardHeading
          title="Manage property commercial settings"
          description="Use the existing owning workflows. No second price or fee calculator."
        />
        <ul className="mt-3 flex flex-col gap-1.5">
          {workflows.map((item) => (
            <li key={item.title}>
              <Link
                href={`/properties/${propertyId}/${item.href}`}
                className={cn(
                  "flex items-center gap-3 rounded-lg bg-[#f0f3f7] px-3 py-2 transition-colors hover:bg-brand-50",
                  focusRing,
                )}
              >
                <item.icon
                  className="size-5 shrink-0 text-brand-500"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">
                    {item.title}
                  </span>
                  <span className="block text-xs text-ink-muted">
                    {item.description}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-brand-600"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </SettingsCard>
    </SettingsPage>
  );
}
