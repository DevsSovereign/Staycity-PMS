const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function clockLabel(date: Date) {
  const hours = date.getHours();
  const hour = hours % 12 === 0 ? 12 : hours % 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hour}:${minutes} ${hours >= 12 ? "PM" : "AM"}`;
}

export function dayLabel(value: string, withYear = true) {
  const date = new Date(value);
  const day = `${date.getDate()} ${months[date.getMonth()]}`;
  return withYear ? `${day} ${date.getFullYear()}` : day;
}

export function dateTimeLabel(value: string, withYear = true) {
  return `${dayLabel(value, withYear)}, ${clockLabel(new Date(value))}`;
}

export function localStamp(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}
