import { getNavItem } from "./pms-nav";

const writeRoutes: { pattern: RegExp; permission: string }[] = [
  { pattern: /^reservations\/new(\/|$)/, permission: "reservations.write" },
  { pattern: /^rooms\/register(\/|$)/, permission: "inventory.write" },
  {
    pattern: /^rooms\/promotions\/(new|review|preview)(\/|$)/,
    permission: "inventory.write",
  },
  {
    pattern: /^rooms\/promotions\/[^/]+\/edit(\/|$)/,
    permission: "inventory.write",
  },
  {
    pattern: /^rooms\/physical\/[^/]+\/(change-type|retire|conflict)(\/|$)/,
    permission: "inventory.write",
  },
  { pattern: /^rooms\/blocks\/review(\/|$)/, permission: "maintenance.write" },
  {
    pattern: /^maintenance\/issues\/new(\/|$)/,
    permission: "maintenance.report",
  },
  { pattern: /^staff\/invite(\/|$)/, permission: "staff.write" },
];

export function requiredPermissions(path: string) {
  const section = path.split("/")[0] ?? "";
  const navPermission = getNavItem(section)?.permission;
  return [
    ...(navPermission ? [navPermission] : []),
    ...writeRoutes
      .filter((route) => route.pattern.test(path))
      .map((route) => route.permission),
  ];
}
