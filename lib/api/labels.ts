export function humanize(value: string | null | undefined) {
  if (!value) return "";
  const words = value.toLowerCase().replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function firstName(name: string | null | undefined) {
  return name?.trim().split(/\s+/)[0] ?? null;
}
