import { useSyncExternalStore } from "react";

const KEY = "ei:recent";
const subs = new Set<() => void>();
let cache: string[] | null = null;
const read = (): string[] => { if (cache) return cache; try { cache = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { cache = []; } return cache!; };
const write = (v: string[]) => { cache = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } subs.forEach((f) => f()); };

/** Call when a visitor opens a template preview. Newest first, max 12. */
export const pushRecent = (id: string) => write([id, ...read().filter((x) => x !== id)].slice(0, 12));
export const clearRecent = () => write([]);
export const useRecent = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, read, () => []);
