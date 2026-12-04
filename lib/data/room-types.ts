export type RoomTypeAvailability = {
  id: string;
  name: string;
  bed: string;
  maxGuests: number;
  totalRooms: number;
  available: number;
  nightlyRate: number;
};

const roomTypesByProperty: Record<string, RoomTypeAvailability[]> = {
  "oceanview-apartments": [
    {
      id: "standard-queen",
      name: "Standard Queen",
      bed: "1 queen bed",
      maxGuests: 2,
      totalRooms: 6,
      available: 3,
      nightlyRate: 58000,
    },
    {
      id: "deluxe-king",
      name: "Deluxe King",
      bed: "1 king bed",
      maxGuests: 2,
      totalRooms: 5,
      available: 2,
      nightlyRate: 72000,
    },
    {
      id: "executive-suite",
      name: "Executive Suite",
      bed: "1 king bed",
      maxGuests: 3,
      totalRooms: 3,
      available: 0,
      nightlyRate: 110000,
    },
  ],
  "grand-palace-hotel": [
    {
      id: "classic-double",
      name: "Classic Double",
      bed: "1 double bed",
      maxGuests: 2,
      totalRooms: 10,
      available: 6,
      nightlyRate: 45000,
    },
    {
      id: "deluxe-twin",
      name: "Deluxe Twin",
      bed: "2 single beds",
      maxGuests: 2,
      totalRooms: 8,
      available: 4,
      nightlyRate: 62000,
    },
    {
      id: "royal-suite",
      name: "Royal Suite",
      bed: "1 king bed",
      maxGuests: 4,
      totalRooms: 2,
      available: 1,
      nightlyRate: 150000,
    },
  ],
};

export function getRoomTypes(propertyId: string) {
  return roomTypesByProperty[propertyId] ?? [];
}

export const nairaFormat = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});
