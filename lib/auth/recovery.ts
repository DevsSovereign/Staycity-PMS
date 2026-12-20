const KEY = "staycity:recovery";

export type Recovery = { email: string; code?: string };

export function saveRecovery(recovery: Recovery) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(recovery));
  } catch {
    return;
  }
}

export function readRecovery(): Recovery | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Recovery) : null;
  } catch {
    return null;
  }
}

export function clearRecovery() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    return;
  }
}
