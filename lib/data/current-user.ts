export const currentUser = {
  name: "Adeyemi John",
  role: "Front Desk",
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
