// What a guest's own browser remembers about them, kept per invitation. Nothing here leaves the device,
// except the random reply id that lets a second RSVP correct the first.
import { cleanGuestName } from "@shared/fields";

// private browsing and blocked storage must never stop an invitation from opening
const read = (store: () => Storage, key: string) => { try { return store().getItem(key); } catch { return null; } };
const write = (store: () => Storage, key: string, value: string | null) => {
  try {
    if (value === null) store().removeItem(key);
    else store().setItem(key, value);
  } catch { /* remembered for this visit only */ }
};

const nameKey = (inviteId: string) => `ei:guest:${inviteId}`;
export const savedGuest = (inviteId: string) => cleanGuestName(read(() => localStorage, nameKey(inviteId)));
export const saveGuest = (inviteId: string, name: string | null) => write(() => localStorage, nameKey(inviteId), name);

export function replyKey() {
  let key = read(() => localStorage, "ei:reply-key");
  if (!key) {
    key = crypto.randomUUID?.().replace(/-/g, "") ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    write(() => localStorage, "ei:reply-key", key);
  }
  return key;
}

/** True once this tab has been counted as a page view, so refreshing doesn't count again. */
export function alreadySeen(address: string) {
  const key = `ei:seen:${address}`;
  const seen = read(() => sessionStorage, key) === "1";
  write(() => sessionStorage, key, "1");
  return seen;
}

/* ---------- guest sessions ---------- */

// kept for this visit when the browser refuses storage, so one visit is still one guest
const memory = new Map<string, string>();
const sessionKeyName = (inviteId: string) => `ei:guest-session:${inviteId}`;
const freshKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");

/** This browser's random id for one invitation. It never appears in a link; the server only keeps its hash. */
export function guestSession(inviteId: string): string {
  const name = sessionKeyName(inviteId);
  const stored = read(() => localStorage, name) ?? memory.get(name);
  if (stored && /^[a-f0-9]{32,64}$/.test(stored)) return stored;
  return newGuestSession(inviteId);
}

/** A different person on the same device: a new guest, so the previous one's reply is left alone. */
export function newGuestSession(inviteId: string): string {
  const key = freshKey();
  memory.set(sessionKeyName(inviteId), key);
  write(() => localStorage, sessionKeyName(inviteId), key);
  return key;
}

const RETRY_MS = [1500, 4000, 10000];

/**
 * Tells the host this guest opened the invitation. Repeating it is harmless (one record per session), so it retries
 * a failed network call a few times. Resolves true only once the server has confirmed it.
 */
export async function recordGuest(address: string, key: string, name: string): Promise<boolean> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(address)}/guest`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, name }) });
      if (res.ok) return !!(await res.json().catch(() => ({}))).recorded;
      if (res.status < 500 && res.status !== 429) return false; // refused: retrying cannot help
    } catch { /* offline or interrupted: try again */ }
    if (attempt >= RETRY_MS.length) return false;
    await new Promise((r) => setTimeout(r, RETRY_MS[attempt]));
  }
}
