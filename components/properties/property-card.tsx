import Link from "next/link";
import { ArrowRight, Building2, CircleCheck, Cog, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import type { StaffProperty } from "@/lib/api/auth";
import { describeRoles, propertyHref } from "@/lib/api/workspace";

const ready = {
  tone: "success",
  icon: CircleCheck,
  label: "PMS ready",
} as const;
const inSetup = {
  tone: "warning",
  icon: Cog,
  label: "Setup in progress",
} as const;

export function PropertyCard({ property }: { property: StaffProperty }) {
  const status = property.hmsSetupStatus === "ACTIVE" ? ready : inSetup;

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-line/70 bg-surface p-5 shadow-[0_1px_3px_rgba(16,25,40,0.06)] md:flex-row md:items-center md:gap-7">
      <div className="flex aspect-[16/9] w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 md:aspect-auto md:h-32 md:w-40">
        <Building2
          className="size-8 text-brand-500/50"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="text-subheading text-ink">{property.propertyName}</h2>
        <p className="mt-1 text-body text-ink-muted">
          {property.location} · {property.propertyReference}
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          <Badge tone="brand" icon={User}>
            {describeRoles(property.roles)}
          </Badge>
          <Badge tone={status.tone} icon={status.icon}>
            {status.label}
          </Badge>
        </div>
      </div>

      <Link
        href={propertyHref(property)}
        className={buttonClasses({ size: "sm", className: "md:shrink-0" })}
      >
        Open property
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
