export type ToastTone = "success" | "danger" | "info";

export type Toast = {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
};

const duration = 5000;
const empty: Toast[] = [];

let toasts: Toast[] = empty;
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function dismissToast(id: number) {
  toasts = toasts.filter((item) => item.id !== id);
  emit();
}

export function toast({
  title,
  description,
  tone = "success",
}: Omit<Toast, "id" | "tone"> & { tone?: ToastTone }) {
  const id = nextId++;
  toasts = [...toasts, { id, title, description, tone }].slice(-3);
  emit();
  setTimeout(() => dismissToast(id), duration);
}

export function subscribeToasts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToasts() {
  return toasts;
}

export function getServerToasts() {
  return empty;
}
