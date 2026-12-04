import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, CircleCheck, Cog, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import type { Property, PropertyStatus } from "@/lib/data/properties";

const statusBadges = {
  "setup-in-progress": {
    tone: "warning",
    icon: Cog,
    label: "Setup in progress",
  },
  "pms-ready": { tone: "success", icon: CircleCheck, label: "PMS ready" },
} as const satisfies Record<PropertyStatus, object>;

export function PropertyCard({ property }: { property: Property }) {
  const status = statusBadges[property.status];

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-line/70 bg-surface p-5 shadow-[0_1px_3px_rgba(16,25,40,0.06)] md:flex-row md:items-center md:gap-7">
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-lg bg-brand-50 md:aspect-auto md:h-32 md:w-40">
        {property.image ? (
          <Image
            src={property.image}
            alt={property.name}
            fill
            sizes="(min-width: 768px) 160px, 100vw"
            placeholder="blur"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Building2
              className="size-8 text-brand-500/50"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="text-subheading text-ink">{property.name}</h2>
        <p className="mt-1 text-body text-ink-muted">
          {property.type} · {property.location} · {property.code}
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          <Badge tone="brand" icon={User}>
            {property.role}
          </Badge>
          <Badge tone={status.tone} icon={status.icon}>
            {status.label}
          </Badge>
        </div>
      </div>

      <Link
        href={`/properties/${property.id}/reservations`}
        className={buttonClasses({ size: "sm", className: "md:shrink-0" })}
      >
        Open property
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
