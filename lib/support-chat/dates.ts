const isSameDay = (first: Date, second: Date) =>
  first.toDateString() === second.toDateString();

const dayBefore = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatDay = (iso: string) => {
  const date = new Date(iso);
  const now = new Date();
  if (isSameDay(date, now)) return "Today";
  if (isSameDay(date, dayBefore(now))) return "Yesterday";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
};

export const formatListDate = (iso: string) =>
  isSameDay(new Date(iso), new Date()) ? formatTime(iso) : formatDay(iso);
