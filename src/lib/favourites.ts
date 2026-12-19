import { useEffect, useSyncExternalStore } from "react";

const KEY = "ei:favourites";
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { cache = []; }
  return cache!;
}
function write(next: string[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  listeners.forEach((l) => l());
}

/** Shortlist of template ids, stored on the device. No login needed. */
export function useFavourites() {
  const ids = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => []);
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === KEY) { cache = null; listeners.forEach((l) => l()); } };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  const toggle = (id: string) => write(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return { ids, count: ids.length, has: (id: string) => ids.includes(id), toggle };
}
