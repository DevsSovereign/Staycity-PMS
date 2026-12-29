"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BedDouble,
  ChevronRight,
  CircleAlert,
  Clock,
  History,
  LockKeyholeOpen,
  ReceiptText,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  settingsApi,
  settingsKeys,
  type SettingsLandingArea,
  type SettingsSlug,
} from "@/lib/api/settings";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance/maintenance-parts";
import {
  IconCircle,
  Notice,
  Pill,
  QueryState,
  SettingsLink,
  SettingsPage,
} from "./settings-parts";
import { requiredPermission } from "./settings-section";

type Tile = {
  slug: SettingsSlug;
  title: string;
  description: string;
  icon: LucideIcon;
  action: string;
  readOnly?: boolean;
};

const tileDefaults: Record<SettingsSlug, Omit<Tile, "slug" | "readOnly">> = {
  profile: {
    title: "Property profile",
    description:
      "Property details, verified identity and reception contact information.",
    icon: BedDouble,
    action: "View settings",
  },
  "stay-policies": {
    title: "Stay policies",
    description:
      "Arrival and departure times, room preparation and house rules.",
    icon: Clock,
    action: "View settings",
  },
  "commercial-policies": {
    title: "Commercial policies",
    description:
      "View applicable Marketplace policies and find existing commercial settings.",
    icon: ReceiptText,
    action: "View policies",
  },
  history: {
    title: "Settings change history",
    description: "Review the kept versions of this property's settings.",
    icon: History,
    action: "View history",
  },
  account: {
    title: "My account",
    description: "Manage your own personal information.",
    icon: UserRound,
    action: "View settings",
  },
  security: {
    title: "Security",
    description: "Password and session management.",
    icon: LockKeyholeOpen,
    action: "View settings",
  },
  notifications: {
    title: "Notification preferences",
    description: "Choose optional updates that you receive.",
    icon: CircleAlert,
    action: "View settings",
  },
};

function toTile(area: SettingsLandingArea): Tile {
  const defaults = tileDefaults[area.slug];
  return {
    ...defaults,
    slug: area.slug,
    title: area.title ?? defaults.title,
    description: area.description ?? defaults.description,
    action: area.readOnly ? "View policies" : defaults.action,
    readOnly: area.readOnly,
  };
}

function TileCard({ routeKey, tile }: { routeKey: string; tile: Tile }) {
  return (
    <li className="relative">
      <Link
        href={`/properties/${routeKey}/settings/${tile.slug}`}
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

export function SettingsOverview() {
  const { propertyId, routeKey, property, can } = useWorkspace();
  const landing = useQuery({
    queryKey: settingsKeys.landing(propertyId),
    queryFn: () => settingsApi.landing(propertyId),
  });

  if (!landing.data) {
    return (
      <SettingsPage
        title="Settings"
        description="Manage your property configuration and your personal preferences."
      >
        <QueryState query={landing} />
      </SettingsPage>
    );
  }

  const allowed = (area: SettingsLandingArea) =>
    !requiredPermission[area.slug] || can(requiredPermission[area.slug]);
  const propertyTiles = landing.data
    .filter((area) => !area.personal && allowed(area))
    .map(toTile);
  const personalTiles = landing.data
    .filter((area) => area.personal)
    .map(toTile);

  return (
    <SettingsPage
      title="Settings"
      description="Manage your property configuration and your personal preferences."
    >
      {propertyTiles.length ? (
        <Group
          title="Property settings"
          description={`These settings apply to ${property.name}.`}
        >
          <ul
            className={cn(
              "mt-3 grid gap-3",
              propertyTiles.length > 1
                ? "md:grid-cols-2 xl:grid-cols-3"
                : "grid-cols-1",
            )}
          >
            {propertyTiles.map((tile) => (
              <TileCard key={tile.slug} routeKey={routeKey} tile={tile} />
            ))}
          </ul>
        </Group>
      ) : null}
      {personalTiles.length ? (
        <Group
          title="My settings"
          description="Personal preferences follow your account across properties."
        >
          <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {personalTiles.map((tile) => (
              <TileCard key={tile.slug} routeKey={routeKey} tile={tile} />
            ))}
          </ul>
        </Group>
      ) : null}
      <Notice title="Looking for setup progress?" className="mt-8">
        The Dashboard is the single source for setup readiness. Rates,
        inventory, staff and financial records are managed in their existing
        modules.
      </Notice>
      {can("setup.write") ? (
        <SettingsLink
          href={`/properties/${routeKey}/dashboard`}
          className="mt-4 ml-3"
        >
          Go to Dashboard
        </SettingsLink>
      ) : null}
    </SettingsPage>
  );
}
