export const currentUser = {
  name: "Adeyemi John",
  role: "Front Desk",
  email: "adeyemi.john@staycity.com",
  phone: "+2348034567890",
  memberSince: "Aug 2026",
  unreadNotifications: 0,
};

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}
