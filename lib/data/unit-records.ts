import type { StaticImageData } from "next/image";
import balconyPool from "@/assets/rooms/balcony-pool.jpg";
import bathroomBasin from "@/assets/rooms/bathroom-basin.jpg";
import bathroomShower from "@/assets/rooms/bathroom-shower.jpg";
import bathroomTub from "@/assets/rooms/bathroom-tub.jpg";
import bedroomBright from "@/assets/rooms/bedroom-bright.jpg";
import bedroomDark from "@/assets/rooms/bedroom-dark.jpg";
import bedroomGrey from "@/assets/rooms/bedroom-grey.jpg";
import bedroomLamp from "@/assets/rooms/bedroom-lamp.jpg";
import bedroomWindow from "@/assets/rooms/bedroom-window.jpg";
import diningArea from "@/assets/rooms/dining-area.jpg";
import livingArea from "@/assets/rooms/living-area.jpg";
import loungeView from "@/assets/rooms/lounge-view.jpg";
import suiteGarden from "@/assets/rooms/suite-garden.jpg";
import suiteGlass from "@/assets/rooms/suite-glass.jpg";
import terraceView from "@/assets/rooms/terrace-view.jpg";
import workDesk from "@/assets/rooms/work-desk.jpg";
import { addDays, parseDateKey, toDateKey } from "@/lib/utils/dates";
import type { BlockReason, HousekeepingState } from "./room-registration";
import type {
  RoomTypeActivity,
  RoomTypeDetails,
  RoomTypePhoto,
} from "./room-type-details";

export type InventoryModel = "hotel" | "distinct" | "pool";
export type UnitModel = Exclude<InventoryModel, "hotel">;

export const modelPropertyNames: Record<UnitModel, string> = {
  distinct: "Harbour View Residence",
  pool: "Palm Court Apartments",
};

export const modelOptions: { value: InventoryModel; label: string }[] = [
  { value: "hotel", label: "Hotel" },
  { value: "distinct", label: "Shortlet · Distinct" },
  { value: "pool", label: "Shortlet · Pool" },
];

export type UnitOffer = RoomTypeDetails & {
  id: string;
  unitType: string;
  bedrooms: number;
  bathrooms: number;
};

export type UnitBlock = {
  from: string;
  until: string;
  reason: BlockReason;
  note: string;
};

export type PhysicalUnit = {
  id: string;
  offerId: string;
  floor: string;
  location: string;
  note: string;
  condition: HousekeepingState;
  blocks: UnitBlock[];
  issue: string | null;
};

export type UnitStay = {
  reference: string;
  guest: string;
  offerId: string;
  unitId: string | null;
  checkIn: string;
  checkOut: string;
  status: "confirmed" | "in-house";
};

export type UnitHold = {
  offerId: string;
  night: string;
  count: number;
};

export type UnitData = {
  offers: UnitOffer[];
  units: PhysicalUnit[];
  stays: UnitStay[];
  holds: UnitHold[];
  activity: Record<string, RoomTypeActivity[]>;
};

export const unitTypeOptions = [
  "Apartment / Flat",
  "Penthouse",
  "Studio",
  "Duplex",
  "Townhouse",
  "Villa",
];

export const unitAmenityOptions = [
  "Wi-Fi",
  "Kitchen",
  "Washing machine",
  "Air conditioning",
  "Work desk",
  "Television",
  "Wardrobe",
  "Private bathroom",
  "Balcony",
  "Bathtub",
  "Dishwasher",
  "Iron",
  "Hair dryer",
  "Coffee machine",
  "City view",
  "Parking",
];

export const unitServiceOptions = [
  "Housekeeping on request",
  "Daily housekeeping",
  "Laundry service",
  "Airport pickup",
  "Grocery delivery",
];

export const unitRuleOptions = [
  "No parties or events",
  "No smoking",
  "No pets",
  "Quiet hours from 10:00 pm",
  "No visitors after 10:00 pm",
];

export const unitReasonOptions: { value: BlockReason; label: string }[] = [
  { value: "owner-use", label: "Owner / private use" },
  { value: "maintenance", label: "Maintenance / repair" },
  { value: "renovation", label: "Renovation" },
  { value: "closure", label: "Other closure" },
];

export const unitReasonLabels: Record<BlockReason, string> = {
  "owner-use": "Owner / private use",
  maintenance: "Maintenance",
  renovation: "Renovation",
  closure: "Closure",
  temporary: "Temporary closure",
  operational: "Operational closure",
};

export const unitReasonShort: Record<BlockReason, string> = {
  "owner-use": "Owner use",
  maintenance: "Maintenance",
  renovation: "Renovation",
  closure: "Closure",
  temporary: "Closure",
  operational: "Closure",
};

export const unitReasonNotes: Record<BlockReason, string> = {
  "owner-use":
    "Actual release must be confirmed when private use ends. Reservation and hold conflicts are checked before saving.",
  maintenance:
    "Expected end dates are planning dates. Reservation and hold conflicts are checked before saving.",
  renovation:
    "Confirm works are complete before reopening. Reservation and hold conflicts are checked before saving.",
  closure:
    "Reopen the unit once the closure ends. Reservation and hold conflicts are checked before saving.",
  temporary:
    "Reopen the unit once the closure ends. Reservation and hold conflicts are checked before saving.",
  operational:
    "Reopen the unit once the closure ends. Reservation and hold conflicts are checked before saving.",
};

const photo = (
  id: string,
  label: string,
  src: StaticImageData,
): RoomTypePhoto => ({ id, label, src });

const shift = (today: string, days: number) =>
  toDateKey(addDays(parseDateKey(today), days));

function seedActivity(
  offerId: string,
  today: string,
  photos: number,
  lastPhoto: string,
  before: string,
  after: string,
): RoomTypeActivity[] {
  return [
    {
      id: `${offerId}-seed-photos`,
      kind: "photos",
      title: "Photos updated",
      summary: "New gallery photo added.",
      at: `${shift(today, -1)}T10:24:00`,
      by: "Adeyemi John",
      changes: [
        {
          field: "Listing photos",
          before: `${photos - 1} photos`,
          after: `${photos} photos · ${lastPhoto} added`,
        },
      ],
    },
    {
      id: `${offerId}-seed-details`,
      kind: "details",
      title: "Listing details updated",
      summary: "Offer description updated.",
      at: `${shift(today, -3)}T15:42:00`,
      by: "Adeyemi John",
      changes: [{ field: "Public description", before, after }],
    },
    {
      id: `${offerId}-seed-registered`,
      kind: "registered",
      title: "Accommodation registered",
      summary: "Initial public details imported from onboarding.",
      at: `${shift(today, -5)}T09:12:00`,
      by: "Adeyemi John",
      changes: [],
    },
  ];
}

const garden: UnitOffer = {
  id: "garden-apartment",
  name: "Garden Apartment",
  internalLabel: "U-01 Garden",
  reference: "U-01",
  description:
    "A one-bedroom garden apartment with a kitchen, workspace and private patio.",
  accommodationType: "Distinct shortlet",
  unitType: "Apartment / Flat",
  bedrooms: 1,
  bathrooms: 1,
  maxAdults: 2,
  maxChildren: 0,
  bedType: "Queen bed",
  bedCount: 1,
  extraBedType: "",
  extraBedCount: 0,
  nightlyRate: 120000,
  amenities: [
    "Wi-Fi",
    "Kitchen",
    "Air conditioning",
    "Work desk",
    "Television",
    "Private bathroom",
  ],
  services: ["Housekeeping on request"],
  rules: ["No parties or events", "No smoking"],
  photos: [
    photo("ga-bedroom", "Bedroom", suiteGarden),
    photo("ga-bathroom", "Bathroom", bathroomBasin),
    photo("ga-living", "Living area", livingArea),
    photo("ga-patio", "Patio", terraceView),
    photo("ga-work", "Work area", workDesk),
    photo("ga-dining", "Dining area", diningArea),
    photo("ga-bed", "Bed area", bedroomBright),
  ],
  status: "active",
};

const penthouse: UnitOffer = {
  id: "penthouse-suite",
  name: "Penthouse Suite",
  internalLabel: "U-02 Penthouse",
  reference: "U-02",
  description:
    "A two-bedroom penthouse with a separate sitting area, workspace and private balcony.",
  accommodationType: "Distinct shortlet",
  unitType: "Penthouse",
  bedrooms: 2,
  bathrooms: 2,
  maxAdults: 4,
  maxChildren: 0,
  bedType: "Queen bed",
  bedCount: 2,
  extraBedType: "",
  extraBedCount: 0,
  nightlyRate: 180000,
  amenities: [
    "Wi-Fi",
    "Kitchen",
    "Air conditioning",
    "Work desk",
    "Television",
    "Private bathroom",
    "Balcony",
  ],
  services: ["Housekeeping on request"],
  rules: ["No parties or events", "No smoking"],
  photos: [
    photo("ph-bedroom", "Bedroom", bedroomDark),
    photo("ph-bathroom", "Bathroom", bathroomShower),
    photo("ph-second", "Second bedroom", bedroomGrey),
    photo("ph-balcony", "Balcony", balconyPool),
    photo("ph-lounge", "Sitting area", loungeView),
    photo("ph-work", "Work area", workDesk),
    photo("ph-bathtub", "Bathtub", bathroomTub),
  ],
  status: "active",
};

const twoBedroom: UnitOffer = {
  id: "two-bedroom-apartments",
  name: "Two-bedroom Apartments",
  internalLabel: "2BR Apartment",
  reference: "UT-001",
  description:
    "Two-bedroom apartments with a seating area, kitchen and workspace. Units share the same layout and features.",
  accommodationType: "Identical-unit pool",
  unitType: "Apartment / Flat",
  bedrooms: 2,
  bathrooms: 2,
  maxAdults: 4,
  maxChildren: 1,
  bedType: "Queen bed",
  bedCount: 2,
  extraBedType: "",
  extraBedCount: 0,
  nightlyRate: 160000,
  amenities: [
    "Wi-Fi",
    "Kitchen",
    "Washing machine",
    "Air conditioning",
    "Work desk",
    "Television",
    "Wardrobe",
    "Private bathroom",
  ],
  services: ["Housekeeping on request"],
  rules: ["No smoking", "Quiet hours from 10:00 pm"],
  photos: [
    photo("tb-bedroom", "Bedroom", suiteGlass),
    photo("tb-bathroom", "Bathroom", bathroomBasin),
    photo("tb-second", "Second bedroom", bedroomWindow),
    photo("tb-balcony", "Balcony", loungeView),
    photo("tb-living", "Living area", livingArea),
    photo("tb-dining", "Dining area", diningArea),
    photo("tb-bedside", "Bedside", bedroomLamp),
  ],
  status: "active",
};

export function getUnitSeed(model: UnitModel, today: string): UnitData {
  if (model === "distinct") {
    return {
      offers: [garden, penthouse],
      units: [
        {
          id: "U-01",
          offerId: garden.id,
          floor: "Ground floor",
          location: "Garden wing",
          note: "Private patio entrance",
          condition: "dirty",
          blocks: [
            {
              from: shift(today, 3),
              until: shift(today, 5),
              reason: "owner-use",
              note: "Owner will occupy the apartment for two nights.",
            },
          ],
          issue: null,
        },
        {
          id: "U-02",
          offerId: penthouse.id,
          floor: "3rd floor",
          location: "Main building",
          note: "Lift access to the penthouse level",
          condition: "ready",
          blocks: [],
          issue: null,
        },
      ],
      stays: [
        {
          reference: "RES-1108",
          guest: "Ada Nwosu",
          offerId: penthouse.id,
          unitId: "U-02",
          checkIn: shift(today, 2),
          checkOut: shift(today, 5),
          status: "confirmed",
        },
      ],
      holds: [],
      activity: {
        [garden.id]: seedActivity(
          garden.id,
          today,
          garden.photos.length,
          "Patio",
          "A one-bedroom apartment with a kitchen.",
          garden.description,
        ),
        [penthouse.id]: seedActivity(
          penthouse.id,
          today,
          penthouse.photos.length,
          "Balcony",
          "A two-bedroom penthouse with a private balcony.",
          penthouse.description,
        ),
      },
    };
  }
  return {
    offers: [twoBedroom],
    units: [
      {
        id: "A01",
        offerId: twoBedroom.id,
        floor: "Ground floor",
        location: "Block A",
        note: "",
        condition: "ready",
        blocks: [],
        issue: null,
      },
      {
        id: "A02",
        offerId: twoBedroom.id,
        floor: "Ground floor",
        location: "Block A",
        note: "",
        condition: "ready",
        blocks: [],
        issue: null,
      },
      {
        id: "A03",
        offerId: twoBedroom.id,
        floor: "First floor",
        location: "Block A",
        note: "",
        condition: "dirty",
        blocks: [],
        issue: null,
      },
      {
        id: "A04",
        offerId: twoBedroom.id,
        floor: "Ground floor",
        location: "Block A",
        note: "Near the courtyard",
        condition: "clean",
        blocks: [
          {
            from: today,
            until: shift(today, 1),
            reason: "maintenance",
            note: "Air conditioning repair.",
          },
        ],
        issue: "MNT-2041",
      },
    ],
    stays: [
      {
        reference: "RES-1098",
        guest: "Kemi Ajayi",
        offerId: twoBedroom.id,
        unitId: "A01",
        checkIn: shift(today, -1),
        checkOut: shift(today, 2),
        status: "in-house",
      },
      {
        reference: "RES-1110",
        guest: "Maya Eze",
        offerId: twoBedroom.id,
        unitId: null,
        checkIn: shift(today, 1),
        checkOut: shift(today, 5),
        status: "confirmed",
      },
      {
        reference: "RES-1114",
        guest: "Tola Adebayo",
        offerId: twoBedroom.id,
        unitId: null,
        checkIn: shift(today, 2),
        checkOut: shift(today, 6),
        status: "confirmed",
      },
    ],
    holds: [{ offerId: twoBedroom.id, night: shift(today, 2), count: 1 }],
    activity: {
      [twoBedroom.id]: seedActivity(
        twoBedroom.id,
        today,
        twoBedroom.photos.length,
        "Balcony",
        "Two-bedroom apartments with a kitchen.",
        twoBedroom.description,
      ),
    },
  };
}

export function emptyOffer(): UnitOffer {
  return {
    id: "",
    name: "",
    internalLabel: "",
    reference: "",
    description: "",
    accommodationType: "",
    unitType: "Apartment / Flat",
    bedrooms: 1,
    bathrooms: 1,
    maxAdults: 2,
    maxChildren: 0,
    bedType: "Queen bed",
    bedCount: 1,
    extraBedType: "",
    extraBedCount: 0,
    nightlyRate: 0,
    amenities: ["Wi-Fi", "Kitchen", "Air conditioning"],
    services: ["Housekeeping on request"],
    rules: ["No parties or events", "No smoking"],
    photos: [],
    status: "draft",
  };
}

export type UnitDisposition = "occupied" | "ready" | "not-ready" | "blocked";

export const dispositionOrder: UnitDisposition[] = [
  "occupied",
  "ready",
  "not-ready",
  "blocked",
];

export const dispositionLabels: Record<UnitDisposition, string> = {
  occupied: "Occupied",
  ready: "Vacant · Ready",
  "not-ready": "Vacant · Not Ready",
  blocked: "Vacant · Blocked",
};

export const dispositionColors: Record<UnitDisposition, string> = {
  occupied: "#1f6fc5",
  ready: "#5cb88a",
  "not-ready": "#e3a94b",
  blocked: "#d9645f",
};

export function blockOn(unit: PhysicalUnit, night: string) {
  return (
    unit.blocks.find((block) => block.from <= night && night < block.until) ??
    null
  );
}

export function stayCovers(stay: UnitStay, night: string) {
  return stay.checkIn <= night && night < stay.checkOut;
}

export function inHouseStay(data: UnitData, unitId: string) {
  return (
    data.stays.find(
      (stay) => stay.status === "in-house" && stay.unitId === unitId,
    ) ?? null
  );
}

export function currentBlock(unit: PhysicalUnit, today: string) {
  return (
    [...unit.blocks]
      .filter((block) => block.until > today)
      .sort((a, b) => a.from.localeCompare(b.from))[0] ?? null
  );
}

export function dispositionOf(
  data: UnitData,
  unit: PhysicalUnit,
  today: string,
): UnitDisposition {
  if (blockOn(unit, today)) return "blocked";
  if (inHouseStay(data, unit.id)) return "occupied";
  return unit.condition === "ready" ? "ready" : "not-ready";
}

export function tally(
  data: UnitData,
  units: PhysicalUnit[],
  today: string,
): Record<UnitDisposition, number> {
  const counts: Record<UnitDisposition, number> = {
    occupied: 0,
    ready: 0,
    "not-ready": 0,
    blocked: 0,
  };
  units.forEach((unit) => {
    counts[dispositionOf(data, unit, today)] += 1;
  });
  return counts;
}

export type NightCell = {
  kind: "past" | "today" | "future";
  registered: number;
  confirmed: number;
  holds: number;
  blocked: number;
  available: number;
  caption: string;
};

export function nightCell(
  data: UnitData,
  model: UnitModel,
  offerId: string,
  night: string,
  today: string,
): NightCell {
  const units = data.units.filter((unit) => unit.offerId === offerId);
  const stays = data.stays.filter(
    (stay) => stay.offerId === offerId && stayCovers(stay, night),
  );
  const holds = data.holds
    .filter((hold) => hold.offerId === offerId && hold.night === night)
    .reduce((total, hold) => total + hold.count, 0);
  const blockedUnits = units.filter((unit) => blockOn(unit, night));
  const base = {
    registered: units.length,
    confirmed: stays.length,
    holds,
    blocked: blockedUnits.length,
  };
  if (night < today)
    return { ...base, kind: "past", available: 0, caption: "" };
  if (night === today) {
    const ready = units.filter(
      (unit) => dispositionOf(data, unit, today) === "ready",
    ).length;
    if (ready)
      return { ...base, kind: "today", available: ready, caption: "Ready now" };
    const first = units[0];
    const caption =
      model === "distinct" && first
        ? {
            occupied: "Occupied",
            blocked:
              unitReasonShort[blockOn(first, today)?.reason ?? "closure"],
            "not-ready": "Not Ready",
            ready: "Ready now",
          }[dispositionOf(data, first, today)]
        : "None ready";
    return { ...base, kind: "today", available: 0, caption };
  }
  const available = Math.max(
    units.length - stays.length - holds - blockedUnits.length,
    0,
  );
  let caption: string;
  if (model === "distinct") {
    caption = stays.length
      ? "Confirmed"
      : blockedUnits[0]
        ? unitReasonShort[blockOn(blockedUnits[0], night)?.reason ?? "closure"]
        : holds
          ? "On hold"
          : "Available";
  } else if (available === units.length) {
    caption = "Available";
  } else {
    caption = [
      stays.length ? `${stays.length} booked` : "",
      holds ? `${holds} ${holds === 1 ? "hold" : "holds"}` : "",
      blockedUnits.length ? `${blockedUnits.length} blocked` : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return { ...base, kind: "future", available, caption };
}

const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const fullDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function dayLabel(key: string) {
  return dayMonth.format(parseDateKey(key));
}

export function fullDayLabel(key: string) {
  return fullDay.format(parseDateKey(key));
}

export function spanLabel(from: string, until: string, year = false) {
  const start = parseDateKey(from);
  const end = parseDateKey(until);
  const tail = year ? fullDay.format(end) : dayMonth.format(end);
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()}–${tail}`
    : `${dayMonth.format(start)} – ${tail}`;
}

const numberWords = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
];

export function countWord(count: number) {
  return numberWords[count] ?? String(count);
}

export function nightsBetweenKeys(from: string, until: string) {
  return Math.round(
    (parseDateKey(until).getTime() - parseDateKey(from).getTime()) / 86400000,
  );
}

export function parseIdentifiers(text: string) {
  return text
    .split(/[\n,]+/)
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);
}

export function nextIdentifiers(existing: string[], count: number) {
  const prefixed = existing
    .map((id) => /^([A-Z-]*?)(\d+)$/.exec(id))
    .filter((match): match is RegExpExecArray => Boolean(match));
  const last = prefixed.at(-1);
  const prefix = last?.[1] ?? "U-";
  const width = last?.[2].length ?? 2;
  let next = Math.max(0, ...prefixed.map((match) => Number(match[2]))) + 1;
  return Array.from({ length: count }, () => {
    const id = `${prefix}${String(next).padStart(width, "0")}`;
    next += 1;
    return id;
  });
}
