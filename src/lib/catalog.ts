import { useSyncExternalStore } from "react";

/** Marquee entries. `to` is a gallery URL; `q` is the free-text search the gallery understands. */
export const MARQUEE: { label: string; to: string }[] = [
  { label: "Weddings", to: "/templates/wedding" },
  { label: "Haldi", to: "/templates/wedding?q=haldi" },
  { label: "Mehendi", to: "/templates/wedding?q=mehendi" },
  { label: "Sangeet", to: "/templates/wedding?q=sangeet" },
  { label: "Roka", to: "/templates/engagement?q=roka" },
  { label: "Anand Karaj", to: "/templates/wedding?tradition=Sikh" },
  { label: "Nikah", to: "/templates/wedding?tradition=Muslim" },
  { label: "Walima", to: "/templates/wedding?q=walima" },
  { label: "Church Weddings", to: "/templates/wedding?tradition=Christian" },
  { label: "Engagements", to: "/templates/engagement" },
  { label: "Quinceañera", to: "/templates/birthday?q=quincea" },
  { label: "Sweet Sixteen", to: "/templates/birthday?q=sixteen" },
  { label: "First Birthdays", to: "/templates/birthday" },
  { label: "Baby Showers", to: "/templates/babyshower" },
  { label: "Godh Bharai", to: "/templates/babyshower?q=godh" },
  { label: "Anniversaries", to: "/templates/anniversary" },
  { label: "Griha Pravesh", to: "/templates/housewarming" },
  { label: "Diwali", to: "/templates/festive?q=diwali" },
  { label: "Eid", to: "/templates/festive?q=eid" },
  { label: "Christmas", to: "/templates/festive?q=christmas" },
  { label: "Thanksgiving", to: "/templates/festive?q=thanksgiving" },
  { label: "Lunar New Year", to: "/templates/festive?q=lunar" },
  { label: "Graduations", to: "/templates/graduation" },
  { label: "Corporate Events", to: "/templates/office" },
  { label: "Retirements", to: "/templates/farewell" },
];

/** Occasion dropdown grouping (ids come from shared/model.ts OCCASIONS). */
export const OCCASION_GROUPS: { title: string; ids: string[] }[] = [
  { title: "Weddings and romance", ids: ["wedding", "engagement", "anniversary"] },
  { title: "Celebrations", ids: ["birthday", "babyshower", "housewarming"] },
  { title: "Festivals", ids: ["festive"] },
  { title: "Milestones and work", ids: ["graduation", "farewell", "office"] },
];

export const SORTS = [
  { id: "recommended", label: "Recommended" },
  { id: "popular", label: "Most Popular" },
  { id: "newest", label: "Newest First" },
  { id: "updated", label: "Recently Updated" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

/* ---- suggest-an-occasion modal: one store, one modal, opened from either page ---- */
let open = false;
const subs = new Set<() => void>();
export const openSuggest = () => { open = true; subs.forEach((f) => f()); };
export const closeSuggest = () => { open = false; subs.forEach((f) => f()); };
export const useSuggestOpen = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => open, () => false);

/** Backend is out of scope. Replace the body with a POST when an endpoint exists. */
export async function submitSuggestion(_s: { name: string; description: string }): Promise<void> {
  await new Promise((r) => setTimeout(r, 450));
}
