import type { StaticImageData } from "next/image";
import balconyPool from "@/assets/rooms/balcony-pool.jpg";
import bathroomBasin from "@/assets/rooms/bathroom-basin.jpg";
import bathroomShower from "@/assets/rooms/bathroom-shower.jpg";
import bathroomTub from "@/assets/rooms/bathroom-tub.jpg";
import bedroomBench from "@/assets/rooms/bedroom-bench.jpg";
import bedroomBright from "@/assets/rooms/bedroom-bright.jpg";
import bedroomClassic from "@/assets/rooms/bedroom-classic.jpg";
import bedroomDark from "@/assets/rooms/bedroom-dark.jpg";
import bedroomGrey from "@/assets/rooms/bedroom-grey.jpg";
import bedroomLamp from "@/assets/rooms/bedroom-lamp.jpg";
import bedroomVelvet from "@/assets/rooms/bedroom-velvet.jpg";
import bedroomWindow from "@/assets/rooms/bedroom-window.jpg";
import diningArea from "@/assets/rooms/dining-area.jpg";
import livingArea from "@/assets/rooms/living-area.jpg";
import loungeView from "@/assets/rooms/lounge-view.jpg";
import suiteGarden from "@/assets/rooms/suite-garden.jpg";
import suiteGlass from "@/assets/rooms/suite-glass.jpg";
import terraceView from "@/assets/rooms/terrace-view.jpg";
import workDesk from "@/assets/rooms/work-desk.jpg";

export type RoomTypePhoto = {
  id: string;
  label: string;
  src: StaticImageData | string;
};

export type RoomTypeStatus = "active" | "inactive" | "draft";

export type RoomTypeDetails = {
  name: string;
  internalLabel: string;
  reference: string;
  description: string;
  accommodationType: string;
  maxAdults: number;
  maxChildren: number;
  bedType: string;
  bedCount: number;
  extraBedType: string;
  extraBedCount: number;
  nightlyRate: number;
  amenities: string[];
  services: string[];
  rules: string[];
  photos: RoomTypePhoto[];
  status: RoomTypeStatus;
};

export type ActivityKind = "photos" | "details" | "rooms" | "registered";

export type ActivityChange = {
  field: string;
  before: string;
  after: string;
};

export type RoomTypeActivity = {
  id: string;
  kind: ActivityKind;
  title: string;
  summary: string;
  at: string;
  by: string;
  changes: ActivityChange[];
};

export type Commitment = {
  reference: string;
  adults: number;
  children: number;
};

export const bedTypes = [
  "King bed",
  "Queen bed",
  "Double bed",
  "Twin bed",
  "Single bed",
];

export const additionalBedTypes = [
  "None",
  "Sofa bed",
  "Single bed",
  "Rollaway bed",
  "Baby cot",
];

export const amenityOptions = [
  "Air conditioning",
  "Wi-Fi",
  "Private bathroom",
  "Work desk",
  "Television",
  "Mini fridge",
  "Wardrobe",
  "Balcony",
  "Bathtub",
  "In-room safe",
  "Kettle",
  "Hair dryer",
  "Iron",
  "Coffee machine",
  "City view",
  "Sofa",
];

export const serviceOptions = [
  "Daily housekeeping",
  "Housekeeping on request",
  "Breakfast included",
  "Room service",
  "Laundry service",
  "Airport pickup",
];

export const ruleOptions = [
  "No smoking",
  "No parties or events in the room",
  "No pets",
  "Quiet hours from 10:00 pm",
  "No visitors after 10:00 pm",
];

export const photoLabels = [
  "Bedroom",
  "Second bedroom",
  "Bathroom",
  "Work area",
  "Balcony",
  "Seating area",
  "Living area",
  "Dining area",
  "Wardrobe",
  "View",
  "Entrance",
];

export const minPhotos = 7;
export const maxPhotos = 15;

const photo = (
  id: string,
  label: string,
  src: StaticImageData,
): RoomTypePhoto => ({ id, label, src });

const seeds: Record<string, RoomTypeDetails> = {
  "standard-room": {
    name: "Standard Queen",
    internalLabel: "Standard Queen",
    reference: "RT-001",
    description:
      "Comfortable queen room with a work desk and private bathroom.",
    accommodationType: "Hotel room type",
    maxAdults: 2,
    maxChildren: 0,
    bedType: "Queen bed",
    bedCount: 1,
    extraBedType: "",
    extraBedCount: 0,
    nightlyRate: 65000,
    amenities: [
      "Air conditioning",
      "Wi-Fi",
      "Private bathroom",
      "Work desk",
      "Television",
      "Wardrobe",
    ],
    services: ["Daily housekeeping"],
    rules: ["No smoking", "No parties or events in the room"],
    photos: [
      photo("sq-bedroom", "Bedroom", bedroomClassic),
      photo("sq-bathroom", "Bathroom", bathroomBasin),
      photo("sq-work", "Work area", workDesk),
      photo("sq-seating", "Seating area", bedroomBench),
      photo("sq-bed", "Bed", bedroomBright),
      photo("sq-lighting", "Evening lighting", bedroomDark),
      photo("sq-shower", "Shower", bathroomShower),
      photo("sq-window", "Window view", bedroomWindow),
    ],
    status: "active",
  },
  "deluxe-room": {
    name: "Deluxe King",
    internalLabel: "Deluxe King",
    reference: "RT-002",
    description:
      "Spacious king room with a work desk, private bathroom and balcony.",
    accommodationType: "Hotel room type",
    maxAdults: 2,
    maxChildren: 1,
    bedType: "King bed",
    bedCount: 1,
    extraBedType: "",
    extraBedCount: 0,
    nightlyRate: 85000,
    amenities: [
      "Air conditioning",
      "Wi-Fi",
      "Private bathroom",
      "Work desk",
      "Television",
      "Mini fridge",
      "Wardrobe",
      "Balcony",
    ],
    services: ["Daily housekeeping"],
    rules: ["No smoking", "No parties or events in the room"],
    photos: [
      photo("dk-bedroom", "Bedroom", bedroomGrey),
      photo("dk-bathroom", "Bathroom", bathroomShower),
      photo("dk-work", "Work area", workDesk),
      photo("dk-balcony", "Balcony", balconyPool),
      photo("dk-seating", "Seating area", bedroomWindow),
      photo("dk-bedside", "Bedside", bedroomLamp),
      photo("dk-bathtub", "Bathtub", bathroomTub),
      photo("dk-lounge", "Lounge", loungeView),
    ],
    status: "active",
  },
  "executive-suite": {
    name: "Executive Suite",
    internalLabel: "Executive Suite",
    reference: "RT-003",
    description:
      "Spacious suite with a separate living area, king bed and sofa bed.",
    accommodationType: "Hotel room type",
    maxAdults: 3,
    maxChildren: 0,
    bedType: "King bed",
    bedCount: 1,
    extraBedType: "Sofa bed",
    extraBedCount: 1,
    nightlyRate: 130000,
    amenities: [
      "Air conditioning",
      "Wi-Fi",
      "Private bathroom",
      "Work desk",
      "Television",
      "Mini fridge",
      "Wardrobe",
      "Balcony",
      "Bathtub",
      "Coffee machine",
    ],
    services: ["Daily housekeeping", "Room service"],
    rules: ["No smoking", "No parties or events in the room"],
    photos: [
      photo("es-bedroom", "Bedroom", suiteGlass),
      photo("es-bathroom", "Bathroom", bathroomTub),
      photo("es-living", "Living area", livingArea),
      photo("es-terrace", "Terrace", terraceView),
      photo("es-bed", "Bed area", suiteGarden),
      photo("es-dining", "Dining area", diningArea),
      photo("es-work", "Work area", workDesk),
      photo("es-lounge", "Lounge", bedroomVelvet),
    ],
    status: "active",
  },
};

export const spareRoomPhotos: RoomTypePhoto[] = [
  photo("spare-second-bedroom", "Second bedroom", bedroomLamp),
  photo("spare-lounge", "Lounge", loungeView),
];

const commitments: Record<string, Commitment> = {
  "standard-room": { reference: "RES-1079", adults: 2, children: 0 },
  "deluxe-room": { reference: "RES-1082", adults: 2, children: 1 },
  "executive-suite": { reference: "RES-1085", adults: 3, children: 0 },
};

export function getRoomTypeSeed(
  roomTypeId: string,
  fallbackName: string,
): RoomTypeDetails {
  return (
    seeds[roomTypeId] ?? {
      ...seeds["standard-room"],
      name: fallbackName,
      internalLabel: fallbackName,
      reference: roomTypeId.toUpperCase(),
    }
  );
}

export function getCommitment(roomTypeId: string): Commitment | null {
  return commitments[roomTypeId] ?? null;
}

export function getSeedActivity(
  roomTypeId: string,
  details: RoomTypeDetails,
): RoomTypeActivity[] {
  const lastPhoto = details.photos[3]?.label ?? "Balcony";
  return [
    {
      id: `${roomTypeId}-seed-photos`,
      kind: "photos",
      title: "Photos updated",
      summary: "New gallery photo added.",
      at: "2026-12-12T10:24:00",
      by: "Adeyemi John",
      changes: [
        {
          field: "Listing photos",
          before: `${details.photos.length - 1} photos`,
          after: `${details.photos.length} photos · ${lastPhoto} added`,
        },
      ],
    },
    {
      id: `${roomTypeId}-seed-details`,
      kind: "details",
      title: "Listing details updated",
      summary: "Room description updated.",
      at: "2026-12-10T15:42:00",
      by: "Adeyemi John",
      changes: [
        {
          field: "Public description",
          before: `${details.bedType.replace(" bed", "")} room with a private bathroom.`,
          after: details.description,
        },
      ],
    },
    {
      id: `${roomTypeId}-seed-registered`,
      kind: "registered",
      title: "Accommodation registered",
      summary: "Initial public details imported from onboarding.",
      at: "2026-12-04T09:12:00",
      by: "Adeyemi John",
      changes: [],
    },
  ];
}

export function plural(count: number, word: string, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`;
}

export function guestCapacity(details: RoomTypeDetails) {
  return `${plural(details.maxAdults, "adult")} · ${plural(details.maxChildren, "child", "children")}`;
}

function bedLabel(count: number, type: string) {
  const bed = type.toLowerCase();
  return `${count} ${count === 1 ? bed : `${bed}s`}`;
}

export function bedConfiguration(details: RoomTypeDetails) {
  const main = bedLabel(details.bedCount, details.bedType);
  return details.extraBedType && details.extraBedCount > 0
    ? `${main} · ${bedLabel(details.extraBedCount, details.extraBedType)}`
    : main;
}

function joinWords(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function listChange(
  before: string[],
  after: string[],
  word: string,
  many?: string,
) {
  const added = after.filter((item) => !before.includes(item));
  const removed = before.filter((item) => !after.includes(item));
  const parts = [
    added.length ? `${joinWords(added)} added` : "",
    removed.length ? `${joinWords(removed)} removed` : "",
  ].filter(Boolean);
  return {
    changed: parts.length > 0,
    before: plural(before.length, word, many),
    after: [plural(after.length, word, many), ...parts].join(" · "),
  };
}

export function photoChange(before: RoomTypePhoto[], after: RoomTypePhoto[]) {
  const beforeIds = before.map((item) => item.id);
  const afterIds = after.map((item) => item.id);
  const added = afterIds.filter((id) => !beforeIds.includes(id)).length;
  const removed = beforeIds.filter((id) => !afterIds.includes(id)).length;
  const replaced = Math.min(added, removed);
  const parts = [
    replaced ? `${plural(replaced, "photo")} replaced` : "",
    added - replaced ? `${plural(added - replaced, "photo")} added` : "",
    removed - replaced ? `${plural(removed - replaced, "photo")} removed` : "",
  ].filter(Boolean);
  return {
    changed: parts.length > 0,
    added,
    removed,
    before: plural(before.length, "photo"),
    after: [plural(after.length, "photo"), ...parts].join(" · "),
  };
}

export type ChangeArea =
  "details" | "capacity" | "amenities" | "services" | "rules" | "gallery";

export type FieldChange = ActivityChange & { area: ChangeArea };

export function diffRoomType(
  current: RoomTypeDetails,
  next: RoomTypeDetails,
): FieldChange[] {
  const changes: FieldChange[] = [];
  const text = (
    field: string,
    area: ChangeArea,
    before: string,
    after: string,
  ) => {
    if (before !== after) changes.push({ field, area, before, after });
  };
  text("Public name", "details", current.name, next.name);
  text(
    "Internal reference label",
    "details",
    current.internalLabel,
    next.internalLabel,
  );
  text("Public description", "details", current.description, next.description);
  text(
    "Maximum adults",
    "capacity",
    String(current.maxAdults),
    String(next.maxAdults),
  );
  text(
    "Maximum children",
    "capacity",
    String(current.maxChildren),
    String(next.maxChildren),
  );
  text(
    "Bed configuration",
    "capacity",
    bedConfiguration(current),
    bedConfiguration(next),
  );
  const lists: [string, ChangeArea, string[], string[], string, string?][] = [
    [
      "Included amenities",
      "amenities",
      current.amenities,
      next.amenities,
      "amenity",
      "amenities",
    ],
    [
      "Included services",
      "services",
      current.services,
      next.services,
      "service",
    ],
    ["Accommodation rules", "rules", current.rules, next.rules, "rule"],
  ];
  for (const [field, area, before, after, word, many] of lists) {
    const change = listChange(before, after, word, many);
    if (change.changed)
      changes.push({
        field,
        area,
        before: change.before,
        after: change.after,
      });
  }
  const photos = photoChange(current.photos, next.photos);
  if (photos.changed)
    changes.push({
      field: "Listing photos",
      area: "gallery",
      before: photos.before,
      after: photos.after,
    });
  return changes;
}

const areaWords: Record<ChangeArea, string> = {
  details: "details",
  capacity: "capacity",
  amenities: "amenities",
  services: "services",
  rules: "rules",
  gallery: "gallery",
};

export function describeAreas(areas: ChangeArea[]) {
  return joinWords([...new Set(areas)].map((area) => areaWords[area]));
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const clockFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function activityStamp(at: string) {
  const date = new Date(at);
  return `${dayFormat.format(date)} at ${clockFormat.format(date).toLowerCase()}`;
}

export function floorLabel(name: string) {
  const digits = name.match(/^(\d)\d{2}$/);
  if (!digits) return "—";
  const floor = Number(digits[1]);
  const suffix =
    floor === 1 ? "st" : floor === 2 ? "nd" : floor === 3 ? "rd" : "th";
  return `${floor}${suffix} floor`;
}

export function placePhoto(
  draft: RoomTypePhoto[],
  current: RoomTypePhoto[],
  photo: RoomTypePhoto,
) {
  const ids = current.map((item) => item.id);
  const draftIds = new Set(draft.map((item) => item.id));
  const original = ids.indexOf(photo.id);
  const slot =
    original >= 0 ? original : ids.findIndex((id) => !draftIds.has(id));
  if (slot < 0) return [...draft, photo];
  const before = new Set(ids.slice(0, slot));
  const position = draft.filter((item) => before.has(item.id)).length;
  return [...draft.slice(0, position), photo, ...draft.slice(position)];
}

export function emptyRoomType(): RoomTypeDetails {
  return {
    name: "",
    internalLabel: "",
    reference: "",
    description: "",
    accommodationType: "Hotel room type",
    maxAdults: 2,
    maxChildren: 0,
    bedType: "King bed",
    bedCount: 1,
    extraBedType: "",
    extraBedCount: 0,
    nightlyRate: 0,
    amenities: [],
    services: [],
    rules: [],
    photos: [],
    status: "draft",
  };
}

export type DetailErrors = Partial<
  Record<
    | "name"
    | "description"
    | "adults"
    | "children"
    | "beds"
    | "extraBeds"
    | "rate",
    string
  >
>;

export function validateDetails(
  details: RoomTypeDetails,
  options: { rate?: boolean } = {},
): DetailErrors {
  const errors: DetailErrors = {};
  if (!details.name.trim()) errors.name = "Enter a public name.";
  if (!details.description.trim())
    errors.description = "Enter a public description.";
  if (!Number.isInteger(details.maxAdults) || details.maxAdults < 1)
    errors.adults = "Enter at least 1 adult.";
  if (!Number.isInteger(details.maxChildren) || details.maxChildren < 0)
    errors.children = "Enter 0 or more children.";
  if (!Number.isInteger(details.bedCount) || details.bedCount < 1)
    errors.beds = "Enter at least 1 bed.";
  if (
    details.extraBedType &&
    (!Number.isInteger(details.extraBedCount) || details.extraBedCount < 1)
  )
    errors.extraBeds = "Enter at least 1 additional bed.";
  if (
    options.rate &&
    (!Number.isFinite(details.nightlyRate) || details.nightlyRate <= 0)
  )
    errors.rate = "Enter a nightly rate.";
  return errors;
}
