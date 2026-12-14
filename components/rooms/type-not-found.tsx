import Link from "next/link";

export function RoomTypeNotFound({ propertyId }: { propertyId: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xl font-bold text-ink">Room type not found</p>
      <p className="mt-1 text-sm text-ink-muted">
        This room type isn&apos;t set up for this property.
      </p>
      <Link
        href={`/properties/${propertyId}/rooms/types`}
        className="mt-4 rounded text-sm font-semibold text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:outline-none"
      >
        Back to Room types
      </Link>
    </div>
  );
}
