import Link from "next/link";
import {
  BedDouble,
  ChevronRight,
  CircleAlert,
  Clock,
  LockKeyholeOpen,
  ReceiptText,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Property } from "@/lib/data/properties";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  IconCircle,
  Notice,
  Pill,
  SettingsLink,
  SettingsPage,
} from "./settings-parts";

type Tile = {
  slug: string;
  title: string;
  description: string;
  icon: LucideIcon;
  action: string;
  readOnly?: boolean;
};

const managerTiles: Tile[] = [
  {
    slug: "profile",
    title: "Property profile",
    description:
      "Property details, verified identity and reception contact information.",
    icon: BedDouble,
    action: "View settings",
  },
  {
    slug: "stay-policies",
    title: "Stay policies",
    description:
      "Arrival and departure times, room preparation and house rules.",
    icon: Clock,
    action: "View settings",
  },
  {
    slug: "commercial-policies",
    title: "Commercial policies",
    description:
      "View applicable Marketplace policies and find existing commercial settings.",
    icon: ReceiptText,
    action: "View policies",
  },
];

const staffTiles: Tile[] = [
  {
    slug: "stay-policies",
    title: "Stay policies",
    description:
      "View the applicable arrival, departure and house rules for your work.",
    icon: Clock,
    action: "View policies",
    readOnly: true,
  },
];

const personalTiles: Tile[] = [
  {
    slug: "account",
    title: "My account",
    description: "Manage your own personal information.",
    icon: UserRound,
    action: "View settings",
  },
  {
    slug: "security",
    title: "Security",
    description: "Password and session management.",
    icon: LockKeyholeOpen,
    action: "View settings",
  },
  {
    slug: "notifications",
    title: "Notification preferences",
    description: "Choose optional updates that you receive.",
    icon: CircleAlert,
    action: "View settings",
  },
];

export function canManageSettings(property: Property) {
  return property.role === "Property Manager";
}

function TileCard({ propertyId, tile }: { propertyId: string; tile: Tile }) {
  return (
    <li className="relative">
      <Link
        href={`/properties/${propertyId}/settings/${tile.slug}`}
        className={cn(
          "group flex h-full min-h-[112px] flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brand-500/40",
          focusRing,
        )}
      >
        <div className="flex items-start gap-3">
          <IconCircle
            icon={tile.icon}
            className="size-9"
            iconClassName="size-[18px]"
          />
          <div className={cn("min-w-0", tile.readOnly && "pr-20")}>
            <h3 className="text-[15px] font-bold text-ink">{tile.title}</h3>
            <p className="mt-1 text-[13px] text-ink-muted">
              {tile.description}
            </p>
          </div>
        </div>
        <span className="mt-auto flex items-center gap-1 pt-4 pl-12 text-xs font-semibold text-brand-600 group-hover:text-brand-700">
          {tile.action}
          <ChevronRight
            className="size-3.5"
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </span>
      </Link>
      {tile.readOnly ? (
        <span className="pointer-events-none absolute top-3 right-3">
          <Pill tone="gray">Read-only</Pill>
        </span>
      ) : null}
    </li>
  );
}

function Group({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
      {children}
    </section>
  );
}

export function SettingsOverview({ property }: { property: Property }) {
  const manager = canManageSettings(property);
  const propertyTiles = manager ? managerTiles : staffTiles;
  return (
    <SettingsPage
      propertyId={property.id}
      title="Settings"
      description="Manage your property configuration and your personal preferences."
    >
      <Group
        title="Property settings"
        description={`These settings apply to ${property.name}.`}
      >
        <ul
          className={cn(
            "mt-3 grid gap-3",
            manager ? "md:grid-cols-2 xl:grid-cols-3" : "grid-cols-1",
          )}
        >
          {propertyTiles.map((tile) => (
            <TileCard key={tile.slug} propertyId={property.id} tile={tile} />
          ))}
        </ul>
      </Group>
      <Group
        title="My settings"
        description="Personal preferences follow your account across properties."
      >
        <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {personalTiles.map((tile) => (
            <TileCard key={tile.slug} propertyId={property.id} tile={tile} />
          ))}
        </ul>
      </Group>
      <Notice title="Looking for setup progress?" className="mt-8">
        The Dashboard is the single source for setup readiness. Rates,
        inventory, staff and financial records are managed in their existing
        modules.
      </Notice>
      {manager ? (
        <SettingsLink
          href={`/properties/${property.id}/dashboard`}
          className="mt-4 ml-3"
        >
          Go to Dashboard
        </SettingsLink>
      ) : null}
    </SettingsPage>
  );
}
