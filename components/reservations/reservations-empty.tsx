import Image from "next/image";
import emptyIcon from "@/assets/reservation-empty.png";

export function ReservationsEmpty() {
  return (
    <div className="flex flex-col items-center px-6 py-24 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-brand-50">
        <Image src={emptyIcon} alt="" loading="eager" className="size-7" />
      </div>
      <h2 className="mt-4 text-xl font-bold text-ink">No reservations yet</h2>
      <p className="mt-1.5 text-sm/6 text-ink-muted">
        Bookings for this property will appear here.
        <br />
        Use Create reservation to add a booking.
      </p>
    </div>
  );
}
