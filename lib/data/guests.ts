export type GuestRelationship = "returning" | "first-time" | "not-yet-stayed";
export type GuestStayStatus =
  | "currently-staying"
  | "checked-out"
  | "upcoming"
  | "arriving-today"
  | "no-active-stay";

export type GuestSource = "Direct" | "Marketplace" | "Walk-in";
export type GuestBookingRelationship =
  | "Booking contact"
  | "Booker + guest"
  | "Staying guest";

export type GuestReservationOutcome =
  | "Confirmed"
  | "Checked-in"
  | "Partial check-in"
  | "Checked-out"
  | "No-show"
  | "Cancelled"
  | "Upcoming";

export type GuestContactOrigin = "local" | "marketplace";

export type GuestNote = {
  id: string;
  body: string;
  author: string;
  role: string;
  createdAt: string;
};

export type GuestReservationLink = {
  reference: string;
  bookedFrom: string;
  bookedTo: string;
  source: GuestSource;
  relationship: GuestBookingRelationship;
  accommodation: string;
  status: GuestReservationOutcome;
  roomAllocated: boolean;
};

export type PropertyGuest = {
  id: string;
  reference: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  guestSince: string;
  relationship: GuestRelationship;
  stayStatus: GuestStayStatus;
  visits: number;
  associatedReservations: number;
  completedStays: number;
  lastArrival: string | null;
  latestArrival: string | null;
  contactOrigin: GuestContactOrigin;
  historyAvailable: boolean;
  currentStay: {
    reservationReference: string;
    label: string;
    dates: string;
    statusLabel: string;
    hrefLabel: string;
  } | null;
  lastDeparture: string | null;
  reservations: GuestReservationLink[];
  notes: GuestNote[];
};

const seedGuests: Record<string, PropertyGuest[]> = {
  "grand-palace-hotel": [
    {
      id: "gst-00124",
      reference: "GST-00124",
      fullName: "Emily Carter",
      email: "emily.carter@example.com",
      phone: "+234 802 000 0141",
      guestSince: "2025-08-12",
      relationship: "returning",
      stayStatus: "currently-staying",
      visits: 3,
      associatedReservations: 5,
      completedStays: 2,
      lastArrival: "2026-12-11",
      latestArrival: "2026-12-11",
      contactOrigin: "marketplace",
      historyAvailable: true,
      currentStay: {
        reservationReference: "RES-1047",
        label: "Room 204 · Deluxe King",
        dates: "11–14 Dec 2026",
        statusLabel: "Checked in",
        hrefLabel: "View current stay",
      },
      lastDeparture: null,
      reservations: [
        {
          reference: "RES-1047",
          bookedFrom: "2026-12-11",
          bookedTo: "2026-12-14",
          source: "Marketplace",
          relationship: "Booker + guest",
          accommodation: "Deluxe King · Room 204",
          status: "Checked-in",
          roomAllocated: true,
        },
        {
          reference: "RES-0988",
          bookedFrom: "2026-09-02",
          bookedTo: "2026-09-05",
          source: "Direct",
          relationship: "Booking contact",
          accommodation: "Deluxe King · Room 118",
          status: "Checked-out",
          roomAllocated: true,
        },
        {
          reference: "RES-0918",
          bookedFrom: "2026-10-10",
          bookedTo: "2026-10-12",
          source: "Direct",
          relationship: "Booking contact",
          accommodation: "Standard Queen · Room 105",
          status: "No-show",
          roomAllocated: true,
        },
        {
          reference: "RES-0840",
          bookedFrom: "2026-06-18",
          bookedTo: "2026-06-20",
          source: "Marketplace",
          relationship: "Booker + guest",
          accommodation: "Deluxe King",
          status: "Cancelled",
          roomAllocated: false,
        },
        {
          reference: "RES-0721",
          bookedFrom: "2026-03-04",
          bookedTo: "2026-03-06",
          source: "Walk-in",
          relationship: "Staying guest",
          accommodation: "Standard Queen · Room 102",
          status: "Checked-out",
          roomAllocated: true,
        },
      ],
      notes: [
        {
          id: "note-1",
          body: "Prefers a quiet room when available.",
          author: "Adeyemi John",
          role: "Property Manager",
          createdAt: "2026-12-11T10:42:00",
        },
      ],
    },
    {
      id: "gst-01348",
      reference: "GST-01348",
      fullName: "Bola Adeyemi",
      email: "bola.adeyemi@example.com",
      phone: "+234 803 441 2098",
      guestSince: "2026-11-02",
      relationship: "first-time",
      stayStatus: "upcoming",
      visits: 0,
      associatedReservations: 1,
      completedStays: 0,
      lastArrival: null,
      latestArrival: null,
      contactOrigin: "local",
      historyAvailable: true,
      currentStay: {
        reservationReference: "RES-1052",
        label: "3 booked rooms · Not allocated",
        dates: "13–15 Dec 2026",
        statusLabel: "Confirmed",
        hrefLabel: "View reservation",
      },
      lastDeparture: null,
      reservations: [
        {
          reference: "RES-1052",
          bookedFrom: "2026-12-13",
          bookedTo: "2026-12-15",
          source: "Direct",
          relationship: "Booking contact",
          accommodation: "3 booked rooms",
          status: "Confirmed",
          roomAllocated: false,
        },
      ],
      notes: [],
    },
    {
      id: "gst-00841",
      reference: "GST-00841",
      fullName: "Daniel King",
      email: "daniel.king@example.com",
      phone: "+234 701 220 8841",
      guestSince: "2026-04-18",
      relationship: "first-time",
      stayStatus: "currently-staying",
      visits: 1,
      associatedReservations: 1,
      completedStays: 0,
      lastArrival: "2026-12-10",
      latestArrival: "2026-12-10",
      contactOrigin: "local",
      historyAvailable: true,
      currentStay: {
        reservationReference: "RES-1050",
        label: "Room 502 · Deluxe King",
        dates: "10–13 Dec 2026",
        statusLabel: "Partial check-in",
        hrefLabel: "View current stay",
      },
      lastDeparture: null,
      reservations: [
        {
          reference: "RES-1050",
          bookedFrom: "2026-12-10",
          bookedTo: "2026-12-13",
          source: "Direct",
          relationship: "Booker + guest",
          accommodation: "Room 502 · Deluxe King",
          status: "Partial check-in",
          roomAllocated: true,
        },
      ],
      notes: [],
    },
    {
      id: "gst-00326",
      reference: "GST-00326",
      fullName: "James Smith",
      email: "james.smith@example.com",
      phone: "+234 802 000 0325",
      guestSince: "2026-12-01",
      relationship: "first-time",
      stayStatus: "checked-out",
      visits: 1,
      associatedReservations: 1,
      completedStays: 1,
      lastArrival: "2026-12-08",
      latestArrival: "2026-12-08",
      contactOrigin: "local",
      historyAvailable: true,
      currentStay: null,
      lastDeparture: "2026-12-10",
      reservations: [
        {
          reference: "RES-1044",
          bookedFrom: "2026-12-08",
          bookedTo: "2026-12-10",
          source: "Walk-in",
          relationship: "Staying guest",
          accommodation: "Standard Queen · Room 105",
          status: "Checked-out",
          roomAllocated: true,
        },
      ],
      notes: [],
    },
    {
      id: "gst-01110",
      reference: "GST-01110",
      fullName: "Emma Carter",
      email: "emma.carter@example.com",
      phone: "+234 809 118 2210",
      guestSince: "2026-01-20",
      relationship: "returning",
      stayStatus: "no-active-stay",
      visits: 2,
      associatedReservations: 2,
      completedStays: 2,
      lastArrival: "2026-08-14",
      latestArrival: "2026-08-14",
      contactOrigin: "local",
      historyAvailable: true,
      currentStay: null,
      lastDeparture: "2026-08-16",
      reservations: [
        {
          reference: "RES-0661",
          bookedFrom: "2026-08-14",
          bookedTo: "2026-08-16",
          source: "Direct",
          relationship: "Booking contact",
          accommodation: "Deluxe King · Room 210",
          status: "Checked-out",
          roomAllocated: true,
        },
      ],
      notes: [],
    },
    {
      id: "gst-01502",
      reference: "GST-01502",
      fullName: "Grace Williams",
      email: "grace.williams@example.com",
      phone: "+234 806 441 0902",
      guestSince: "2026-12-05",
      relationship: "not-yet-stayed",
      stayStatus: "upcoming",
      visits: 0,
      associatedReservations: 1,
      completedStays: 0,
      lastArrival: null,
      latestArrival: null,
      contactOrigin: "local",
      historyAvailable: true,
      currentStay: {
        reservationReference: "RES-1058",
        label: "Deluxe King · Not allocated",
        dates: "18–20 Dec 2026",
        statusLabel: "Confirmed",
        hrefLabel: "View reservation",
      },
      lastDeparture: null,
      reservations: [
        {
          reference: "RES-1058",
          bookedFrom: "2026-12-18",
          bookedTo: "2026-12-20",
          source: "Direct",
          relationship: "Booking contact",
          accommodation: "Deluxe King",
          status: "Upcoming",
          roomAllocated: false,
        },
      ],
      notes: [],
    },
    {
      id: "gst-00991",
      reference: "GST-00991",
      fullName: "John Smith",
      email: "j.smith@example.com",
      phone: "+234 802 000 0991",
      guestSince: "2025-11-03",
      relationship: "returning",
      stayStatus: "arriving-today",
      visits: 2,
      associatedReservations: 3,
      completedStays: 2,
      lastArrival: "2026-05-12",
      latestArrival: "2026-05-12",
      contactOrigin: "local",
      historyAvailable: true,
      currentStay: {
        reservationReference: "RES-1060",
        label: "Standard Queen · Room 108",
        dates: "12–14 Dec 2026",
        statusLabel: "Arriving today",
        hrefLabel: "View reservation",
      },
      lastDeparture: null,
      reservations: [
        {
          reference: "RES-1060",
          bookedFrom: "2026-12-12",
          bookedTo: "2026-12-14",
          source: "Direct",
          relationship: "Booking contact",
          accommodation: "Standard Queen · Room 108",
          status: "Confirmed",
          roomAllocated: true,
        },
      ],
      notes: [],
    },
    {
      id: "gst-01029",
      reference: "GST-01029",
      fullName: "John Smith",
      email: "john.smith.ops@example.com",
      phone: "+234 805 220 1029",
      guestSince: "2026-11-28",
      relationship: "not-yet-stayed",
      stayStatus: "upcoming",
      visits: 0,
      associatedReservations: 1,
      completedStays: 0,
      lastArrival: null,
      latestArrival: null,
      contactOrigin: "local",
      historyAvailable: false,
      currentStay: {
        reservationReference: "RES-1055",
        label: "Deluxe King · Not allocated",
        dates: "16–18 Dec 2026",
        statusLabel: "Confirmed",
        hrefLabel: "View reservation",
      },
      lastDeparture: null,
      reservations: [
        {
          reference: "RES-1055",
          bookedFrom: "2026-12-16",
          bookedTo: "2026-12-18",
          source: "Marketplace",
          relationship: "Booking contact",
          accommodation: "Deluxe King",
          status: "Upcoming",
          roomAllocated: false,
        },
      ],
      notes: [],
    },
  ],
  "oceanview-apartments": [],
};

function cloneGuest(guest: PropertyGuest): PropertyGuest {
  return {
    ...guest,
    currentStay: guest.currentStay ? { ...guest.currentStay } : null,
    reservations: guest.reservations.map((item) => ({ ...item })),
    notes: guest.notes.map((item) => ({ ...item })),
  };
}

function seedFor(propertyId: string) {
  return (seedGuests[propertyId] ?? []).map(cloneGuest);
}

const guestChangedEvent = "staycity-pms:guests-changed";

export function getGuestsStorageKey(propertyId: string) {
  return `staycity-pms:guests:${propertyId}`;
}

export function getGuestsSnapshot(propertyId: string) {
  if (typeof window === "undefined") {
    return JSON.stringify(seedFor(propertyId));
  }
  return (
    window.localStorage.getItem(getGuestsStorageKey(propertyId)) ??
    JSON.stringify(seedFor(propertyId))
  );
}

export function parseGuestsSnapshot(raw: string): PropertyGuest[] {
  try {
    const parsed = JSON.parse(raw) as PropertyGuest[];
    return Array.isArray(parsed) ? parsed.map(cloneGuest) : [];
  } catch {
    return [];
  }
}

export function getPropertyGuestsList(propertyId: string) {
  return parseGuestsSnapshot(getGuestsSnapshot(propertyId));
}

export function getGuest(propertyId: string, guestId: string) {
  return (
    getPropertyGuestsList(propertyId).find(
      (guest) => guest.id === guestId || guest.reference === guestId,
    ) ?? null
  );
}

function saveGuests(propertyId: string, guests: PropertyGuest[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    getGuestsStorageKey(propertyId),
    JSON.stringify(guests),
  );
  window.dispatchEvent(new Event(guestChangedEvent));
}

export function updateGuestContact(
  propertyId: string,
  guestId: string,
  patch: { fullName: string; email: string; phone: string },
) {
  const guests = getPropertyGuestsList(propertyId);
  const next = guests.map((guest) =>
    guest.id === guestId
      ? {
          ...guest,
          fullName: patch.fullName.trim(),
          email: patch.email.trim() || null,
          phone: patch.phone.trim() || null,
        }
      : guest,
  );
  saveGuests(propertyId, next);
  return next.find((guest) => guest.id === guestId) ?? null;
}

export function addGuestNote(
  propertyId: string,
  guestId: string,
  body: string,
  author = "Adeyemi John",
  role = "Property Manager",
) {
  const guests = getPropertyGuestsList(propertyId);
  const note: GuestNote = {
    id: `note-${Date.now()}`,
    body: body.trim(),
    author,
    role,
    createdAt: new Date().toISOString(),
  };
  const next = guests.map((guest) =>
    guest.id === guestId ? { ...guest, notes: [note, ...guest.notes] } : guest,
  );
  saveGuests(propertyId, next);
  return note;
}

export function correctGuestAssociation(
  propertyId: string,
  fromGuestId: string,
  toGuestId: string,
  reservationReference: string,
) {
  const guests = getPropertyGuestsList(propertyId);
  const fromGuest = guests.find((guest) => guest.id === fromGuestId);
  const toGuest = guests.find((guest) => guest.id === toGuestId);
  if (!fromGuest || !toGuest) return null;

  const link = fromGuest.reservations.find(
    (item) => item.reference === reservationReference,
  );
  if (!link) return null;

  const next = guests.map((guest) => {
    if (guest.id === fromGuestId) {
      const reservations = guest.reservations.filter(
        (item) => item.reference !== reservationReference,
      );
      return {
        ...guest,
        reservations,
        associatedReservations: reservations.length,
      };
    }
    if (guest.id === toGuestId) {
      const reservations = [link, ...guest.reservations];
      return {
        ...guest,
        reservations,
        associatedReservations: reservations.length,
      };
    }
    return guest;
  });

  saveGuests(propertyId, next);
  return {
    reservationReference,
    fromGuestId,
    toGuestId,
  };
}

export function getGuestSummary(guests: PropertyGuest[]) {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();

  return {
    records: guests.length,
    returning: guests.filter((guest) => guest.relationship === "returning")
      .length,
    currentlyStaying: guests.filter(
      (guest) => guest.stayStatus === "currently-staying",
    ).length,
    firstTimeArrivals: guests.filter((guest) => {
      if (guest.relationship !== "first-time" || !guest.lastArrival) return false;
      const arrival = new Date(guest.lastArrival);
      return arrival.getMonth() === month && arrival.getFullYear() === year;
    }).length,
  };
}

export function relationshipLabel(value: GuestRelationship) {
  if (value === "returning") return "Returning";
  if (value === "first-time") return "First-time";
  return "Not yet stayed";
}

export function stayStatusLabel(value: GuestStayStatus) {
  if (value === "currently-staying") return "Currently staying";
  if (value === "checked-out") return "Checked out";
  if (value === "upcoming") return "Upcoming booking";
  if (value === "arriving-today") return "Arriving today";
  return "No active stay";
}

export function formatGuestDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatGuestDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  const time = new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${day} · ${time}`;
}

export function formatBookedRange(from: string, to: string) {
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${from} – ${to}`;
  }
  const sameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();
  if (sameMonth) {
    return `${start.getDate()}–${end.getDate()} ${new Intl.DateTimeFormat("en", {
      month: "short",
      year: "numeric",
    }).format(end)}`;
  }
  return `${formatGuestDate(from)} – ${formatGuestDate(to)}`;
}

export function guestInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
}

export { guestChangedEvent };
