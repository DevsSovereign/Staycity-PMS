"use client";

import { LoadError } from "@/components/ui/load-error";
import { PageSpinner } from "@/components/ui/page-spinner";
import { useMe } from "@/lib/api/use-session";
import { PropertyCard } from "./property-card";

export function PropertyList() {
  const me = useMe();

  if (me.isPending) return <PageSpinner />;
  if (me.error) {
    return (
      <LoadError
        error={me.error}
        onRetry={() => me.refetch()}
        retrying={me.isFetching}
      />
    );
  }

  return (
    <ul className="mt-11 flex flex-col gap-5">
      {me.data.properties.map((property) => (
        <li key={property.propertyId}>
          <PropertyCard property={property} />
        </li>
      ))}
    </ul>
  );
}
