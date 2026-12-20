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
  permission?: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        slug: "dashboard",
        icon: LayoutGrid,
        permission: "property.read",
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Front Desk",
        slug: "front-desk",
        icon: ConciergeBell,
        permission: "frontdesk.read",
      },
      {
        label: "Reservations",
        slug: "reservations",
        icon: CalendarCheck,
        permission: "reservations.read",
      },
      {
        label: "Rooms & Inventory",
        slug: "rooms",
        icon: BedDouble,
        permission: "inventory.read",
      },
      {
        label: "Housekeeping",
        slug: "housekeeping",
        icon: BrushCleaning,
        permission: "housekeeping.read",
      },
      {
        label: "Maintenance",
        slug: "maintenance",
        icon: Wrench,
        permission: "maintenance.read",
      },
    ],
  },
  {
    title: "Guests & Revenue",
    items: [
      {
        label: "Guest Services",
        slug: "guest-services",
        icon: User,
        permission: "guestservice.read",
      },
      {
        label: "Finance",
        slug: "finance",
        icon: ChartNoAxesCombined,
        permission: "finance.read",
      },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Staff", slug: "staff", icon: Users, permission: "staff.read" },
      { label: "Reports", slug: "reports", icon: ChartColumn },
    ],
  },
];

export const navFooterItems: NavItem[] = [
  {
    label: "Help & Support",
    slug: "help",
    icon: CircleHelp,
    permission: "property.read",
  },
  {
    label: "Settings",
    slug: "settings",
    icon: Settings,
    permission: "property.read",
  },
];

export const allNavItems = [
  ...navSections.flatMap((section) => section.items),
  ...navFooterItems,
];

export function getNavItem(slug: string) {
  return allNavItems.find((item) => item.slug === slug);
}
