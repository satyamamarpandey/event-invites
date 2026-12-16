import { useSyncExternalStore } from "react";
import type { InviteData, OccasionId } from "@shared/model";

/** Details a visitor types to see their own names on a template. Kept on this device only. Never sent, saved to an invite, or put in links. */
export type Personal = { name1?: string; name2?: string; title?: string; age?: string; date?: string };
export type PField = { key: keyof Personal; label: string; type?: "text" | "date" | "number"; optional?: boolean };

const date = (label: string): PField => ({ key: "date", label, type: "date" });
const FIELDS: Partial<Record<OccasionId, PField[]>> = {
  wedding: [{ key: "name1", label: "Partner 1 name" }, { key: "name2", label: "Partner 2 name" }, date("Wedding date")],
  engagement: [{ key: "name1", label: "Partner 1 name" }, { key: "name2", label: "Partner 2 name" }, date("Engagement date")],
  anniversary: [{ key: "name1", label: "Partner 1 name" }, { key: "name2", label: "Partner 2 name" }, date("Anniversary date")],
  birthday: [{ key: "name1", label: "Celebrant's name" }, { key: "age", label: "Age", type: "number", optional: true }, date("Event date")],
  office: [{ key: "name1", label: "Company name" }, { key: "title", label: "Event name" }, date("Event date")],
  babyshower: [{ key: "name1", label: "Parent 1 name" }, { key: "name2", label: "Parent 2 name" }, date("Shower date")],
  housewarming: [{ key: "name1", label: "Family name" }, { key: "title", label: "Event title", optional: true }, date("Event date")],
  festive: [{ key: "name1", label: "Host or family name" }, { key: "title", label: "Event title" }, date("Event date")],
  graduation: [{ key: "name1", label: "Graduate's name" }, { key: "title", label: "Event title", optional: true }, date("Event date")],
  farewell: [{ key: "name1", label: "Guest of honour" }, { key: "title", label: "Event title", optional: true }, date("Event date")],
};
export const fieldsFor = (o: OccasionId): PField[] => FIELDS[o] ?? FIELDS.wedding!;

const KEY = "ei:personal";
const subs = new Set<() => void>();
let cache: Personal | null = null;
const read = (): Personal => { if (cache) return cache; try { cache = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { cache = {}; } return cache!; };
const write = (v: Personal) => { cache = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } subs.forEach((f) => f()); };

/** Shared across templates, so compatible details carry over while browsing. */
export function usePersonal() {
  const values = useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, read, () => ({}));
  return { values, set: (v: Personal) => write({ ...read(), ...v }), reset: () => write({}), active: Object.values(values).some(Boolean) };
}

/** Returns a copy of the invite data with the visitor's details. The original template data is never modified. */
export function applyPersonal(d: InviteData, v: Personal): InviteData {
  const next: InviteData = { ...d };
  if (v.name1?.trim()) next.name1 = v.name1.trim();
  if (v.name2?.trim() && d.nameMode === "couple") next.name2 = v.name2.trim();
  if (v.date) next.date = v.date;
  if (v.title?.trim() || v.age?.trim()) next.hero = { ...d.hero, ...(v.title?.trim() ? { tagline: v.title.trim() } : {}), ...(v.age?.trim() ? { subtitle: `Turning ${v.age.trim()}` } : {}) };
  if (v.name1 || v.name2) next.monogram = "";
  return next;
}
