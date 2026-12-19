import type { TemplateDef } from "@/templates/types";

export type Family = { id: string; label: string; dot: string };

/** Listed in colour-wheel order, clockwise from the top, with the two neutral families last. */
export const FAMILIES: Family[] = [
  { id: "ruby", label: "Ruby & Maroon", dot: "#9B1C31" },
  { id: "gold", label: "Gold & Saffron", dot: "#D99A2B" },
  { id: "emerald", label: "Emerald & Sage", dot: "#3F7A5A" },
  { id: "sapphire", label: "Sapphire & Teal", dot: "#2F5F9E" },
  { id: "amethyst", label: "Amethyst", dot: "#7A55B0" },
  { id: "blush", label: "Blush & Rose", dot: "#E79AAE" },
  { id: "ivory", label: "Ivory & Ink", dot: "#D9D2C4" },
  { id: "midnight", label: "Midnight", dot: "#141828" },
];

function hsl(hex: string) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16) || 0;
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (hue * 60 + 360) % 360, s, l };
}

function hueFamily(hex: string): string | null {
  const { h, s, l } = hsl(hex);
  if (s < 0.16 || l < 0.08 || l > 0.94) return null;
  if (h < 14 || h >= 338) return l > 0.62 ? "blush" : "ruby";
  if (h < 62) return "gold";
  if (h < 168) return "emerald";
  if (h < 256) return "sapphire";
  if (h < 300) return "amethyst";
  return "blush";
}

/** Colour families a template belongs to, derived from its palette. */
export function familiesOf(t: TemplateDef): string[] {
  const p = t.look.palette;
  const out = new Set<string>();
  if (hsl(p.surface).l < 0.3 || hsl(p.background).l < 0.25) out.add("midnight");
  const main = hueFamily(p.primary) ?? hueFamily(p.accent);
  if (main) out.add(main);
  const second = hueFamily(p.accent);
  if (second && out.size < 2) out.add(second);
  if (!main && !out.has("midnight")) out.add("ivory");
  return [...out];
}

// links made with the earlier shade palette look like "red.deep" or "neutral.ink,blue.soft"
const SHADE_FAMILY: Record<string, string> = { red: "ruby", pink: "blush", gold: "gold", green: "emerald", blue: "sapphire", purple: "amethyst", neutral: "ivory" };

/** The family named by a `colour` query value, or null when it names none. */
export function familyFromParam(value: string | null): Family | null {
  const first = (value ?? "").split(",")[0];
  const id = first === "neutral.ink" ? "midnight" : first.includes(".") ? SHADE_FAMILY[first.split(".")[0]] : first;
  return FAMILIES.find((f) => f.id === id) ?? null;
}
