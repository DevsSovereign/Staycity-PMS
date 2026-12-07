export type HousekeepingCondition = "Dirty" | "Clean" | "Ready";
export type RoomAssessmentCondition =
  | "Not assessed"
  | HousekeepingCondition;

export type HousekeepingRoom = {
  number: string;
  roomType: string;
  floor: number;
  condition: HousekeepingCondition;
  cleaner: string | null;
  blocker: string | null;
  occupancy: "Vacant" | "Occupied";
};

export const housekeepingMockRooms: HousekeepingRoom[] = [
  {
    number: "201",
    roomType: "Deluxe King Room",
    floor: 2,
    condition: "Dirty",
    cleaner: "Shade",
    blocker: null,
    occupancy: "Vacant",
  },
  {
    number: "205",
    roomType: "Standard Room",
    floor: 2,
    condition: "Dirty",
    cleaner: null,
    blocker: null,
    occupancy: "Vacant",
  },
  {
    number: "301",
    roomType: "Deluxe King Room",
    floor: 3,
    condition: "Dirty",
    cleaner: "Tinuke",
    blocker: null,
    occupancy: "Vacant",
  },
  {
    number: "302",
    roomType: "Executive Suite",
    floor: 3,
    condition: "Clean",
    cleaner: "Titi",
    blocker: null,
    occupancy: "Vacant",
  },
  {
    number: "405",
    roomType: "Standard Room",
    floor: 4,
    condition: "Clean",
    cleaner: "Shade",
    blocker: "Air conditioning repair",
    occupancy: "Vacant",
  },
  {
    number: "410",
    roomType: "Family Room",
    floor: 4,
    condition: "Ready",
    cleaner: "Tinuke",
    blocker: null,
    occupancy: "Vacant",
  },
  {
    number: "412",
    roomType: "Deluxe Twin Room",
    floor: 1,
    condition: "Dirty",
    cleaner: null,
    blocker: "Maintenance repair",
    occupancy: "Occupied",
  },
];

export const housekeepingMockActivities = [
  {
    id: "activity-1",
    date: "3 Dec, 10:55 am",
    roomNumber: "201",
    roomType: "Deluxe King Room",
    activity: "Issue reported",
    cleaner: "Shade",
    updatedBy: "Jane Williams",
    note: "Air conditioning is not cooling.",
  },
  {
    id: "activity-2",
    date: "3 Dec, 10:50 am",
    roomNumber: "201",
    roomType: "Deluxe King Room",
    activity: "Sent back for cleaning",
    cleaner: "Shade",
    updatedBy: "Jane Williams",
    note: "Bathroom floor needs to be cleaned again.",
  },
  {
    id: "activity-3",
    date: "3 Dec, 10:45 am",
    roomNumber: "201",
    roomType: "Deluxe King Room",
    activity: "Marked Clean",
    cleaner: "Shade",
    updatedBy: "Jane Williams",
  },
  {
    id: "activity-4",
    date: "3 Dec, 10:15 am",
    roomNumber: "201",
    roomType: "Deluxe King Room",
    activity: "Cleaner assigned",
    cleaner: "Shade",
    updatedBy: "Jane Williams",
  },
  {
    id: "activity-5",
    date: "3 Dec, 10:12 am",
    roomNumber: "201",
    roomType: "Deluxe King Room",
    activity: "Marked Dirty",
    cleaner: "—",
    updatedBy: "System · Guest checkout",
  },
  {
    id: "activity-6",
    date: "3 Dec, 9:55 am",
    roomNumber: "205",
    roomType: "Standard Room",
    activity: "Cleaner assigned",
    cleaner: "Shade",
    updatedBy: "Jane Williams",
  },
];

export function getHousekeepingRoom(number: string) {
  return housekeepingMockRooms.find((room) => room.number === number);
}
