import type { TemplateDef } from "./types";
import type { OccasionId } from "@shared/model";

const modules = import.meta.glob<{ default: TemplateDef }>("./*/*.tsx", { eager: true });

export const TEMPLATES: TemplateDef[] = Object.values(modules)
  .map((m) => m.default)
  .filter((t): t is TemplateDef => !!t && typeof t.id === "string")
  .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name));

export const getTemplate = (id: string | undefined): TemplateDef | undefined => TEMPLATES.find((t) => t.id === id);

export const templatesFor = (occasion: OccasionId) => TEMPLATES.filter((t) => t.occasion === occasion);

export function fallbackTemplate(occasion: OccasionId): TemplateDef {
  return templatesFor(occasion)[0] ?? TEMPLATES[0];
}

export function allTags(list: TemplateDef[]) {
  const counts = new Map<string, number>();
  for (const t of list) for (const tag of t.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([tag, n]) => ({ tag, n }));
}
