import {
  BedDouble,
  BrushCleaning,
  CalendarCheck,
  ChartColumn,
  ChartNoAxesCombined,
  CircleHelp,
  ConciergeBell,
  LayoutGrid,
  Settings,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  slug: string;
  icon: LucideIcon;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", slug: "dashboard", icon: LayoutGrid }],
  },
  {
    title: "Operations",
    items: [
      { label: "Front Desk", slug: "front-desk", icon: ConciergeBell },
      { label: "Reservations", slug: "reservations", icon: CalendarCheck },
      { label: "Rooms & Inventory", slug: "rooms", icon: BedDouble },
      { label: "Housekeeping", slug: "housekeeping", icon: BrushCleaning },
      { label: "Maintenance", slug: "maintenance", icon: Wrench },
    ],
  },
  {
    title: "Guests & Revenue",
    items: [
      { label: "Guest Services", slug: "guest-services", icon: User },
      { label: "Finance", slug: "finance", icon: ChartNoAxesCombined },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Staff", slug: "staff", icon: Users },
      { label: "Reports", slug: "reports", icon: ChartColumn },
    ],
  },
];

export const navFooterItems: NavItem[] = [
  { label: "Help & Support", slug: "help", icon: CircleHelp },
  { label: "Settings", slug: "settings", icon: Settings },
];

export const allNavItems = [
  ...navSections.flatMap((section) => section.items),
  ...navFooterItems,
];

export function getNavItem(slug: string) {
  return allNavItems.find((item) => item.slug === slug);
}
