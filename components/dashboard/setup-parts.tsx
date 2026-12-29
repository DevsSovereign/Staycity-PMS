import {
  BedDouble,
  CalendarDays,
  CircleCheck,
  Landmark,
  ShieldCheck,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { requiredPermissions } from "@/lib/navigation/route-access";

export type Tone = "success" | "warning" | "danger" | "neutral";

export const toneClasses: Record<Tone, string> = {
  success: "bg-success-50 text-success",
  warning: "bg-[#fef3e6] text-[#b25e09]",
  danger: "bg-[#fdecec] text-danger",
  neutral: "bg-line/70 text-ink-muted",
};

export function requirementTone(status: string): Tone {
  if (status === "COMPLETE") return "success";
  if (status.includes("FAIL")) return "danger";
  if (status === "NOT_STARTED") return "neutral";
  return "warning";
}

const areaIcons: Record<string, LucideIcon> = {
  ROOMS_AND_INVENTORY: BedDouble,
  OPENING_CALENDAR: CalendarDays,
  RATES_AND_GUEST_TERMS: Tag,
  OPERATIONAL_COVERAGE: Users,
  PAYOUT_VERIFICATION: Landmark,
  LISTING_AND_FINAL_CHECKS: ShieldCheck,
};

export function areaIcon(code: string) {
  return areaIcons[code] ?? CircleCheck;
}

const destinations: Record<string, { path: string; action: string }> = {
  ROOMS_AND_INVENTORY: { path: "rooms", action: "Open Rooms & Inventory" },
  HOUSEKEEPING: { path: "housekeeping/assessment", action: "Assess rooms" },
  AVAILABILITY: { path: "rooms/calendar", action: "Review availability" },
  OPENING_CALENDAR: { path: "rooms/calendar", action: "Review calendar" },
  RATES_AND_GUEST_TERMS: {
    path: "rooms/rates",
    action: "Review rates & terms",
  },
  STAFF_AND_ACCESS: { path: "staff", action: "Manage staff" },
  MAINTENANCE: { path: "maintenance", action: "Open Maintenance" },
};

export function destinationLink(
  destination: string,
  routeKey: string,
  can: (permission: string) => boolean,
) {
  const target = destinations[destination];
  if (!target) return null;
  if (!requiredPermissions(target.path).every(can)) return null;
  return {
    href: `/properties/${routeKey}/${target.path}`,
    action: target.action,
  };
}

export const ownerLabels: Record<string, string> = {
  PMS_STAFF: "Property team",
  HOST: "Managed by Host",
  ADMINISTRATION: "Managed by StayCity",
};
