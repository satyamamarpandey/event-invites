import type { ReactNode } from "react";
import type { DrawnLogoStyle } from "@shared/logo";
import type { EffectKind, InviteData, OccasionId, Opener, Palette, SectionKey } from "@shared/model";

/**
 * TEMPLATE CONTRACT
 * Each template is one file: src/templates/<occasion>/<id>.tsx (+ optional <id>.css imported by it).
 * The default export is a TemplateDef. Files are discovered automatically (import.meta.glob),
 * so adding a template never requires editing a shared file.
 *
 * All template CSS MUST be scoped under `.${className}` (e.g. `.tpl-rajwada .card { ... }`)
 * and should read colours/fonts from CSS variables so users can recolour any template:
 *   --c-primary --c-accent --c-bg --c-surface --c-text --c-petal
 *   --f-heading --f-body --f-script
 */
export type DecorSlot =
  | "page" // fixed full-page background layer behind all cards
  | "card" // absolutely positioned inside every card (behind content)
  | "hero" // extra art inside the hero card only (e.g. a deity illustration, arch, frame)
  | "divider" // replaces the default ornamental divider; return null to keep the default
  | "opener"; // art inside the opening animation (monogram area)

export type DecorProps = { slot: DecorSlot; section?: SectionKey; index: number; data: InviteData };

export type TemplateLook = {
  palette: Palette;
  headingFont: string;
  bodyFont: string;
  scriptFont: string;
  opener: Opener;
  effect: EffectKind;
  locale: string;
  blessingSymbol?: string;
  logoStyle?: DrawnLogoStyle; // preferred personalised-logo frame (shared/logo.ts); users can change it
  logoFont?: string; // font for the logo letters, from FONTS
};

export type TemplateDef = {
  id: string; // unique kebab-case
  name: string;
  occasion: OccasionId;
  description: string;
  tags: string[]; // filters: tradition ("Hindu","Sikh","Muslim","Christian","South Indian","Bengali","Jewish","Civil"), style ("Royal","Floral","Minimal","Modern","Boho","Dark","Pastel","Vintage","Playful","Photo","Luxury")
  look: TemplateLook;
  className: string; // `tpl-<id>`
  heroVariant?: "classic" | "framed" | "arch" | "photo" | "split" | "stacked";
  Decor?: (p: DecorProps) => ReactNode;
  order?: number; // sort order inside its occasion (lower first)
  badge?: string; // e.g. "New", "Bestseller"
  popularity?: number; // optional: drives "Most Popular" (falls back to the Bestseller badge)
  addedAt?: string; // optional ISO date: drives "Newest First" (falls back to the New badge)
  updatedAt?: string; // optional ISO date: drives "Recently Updated"
};
