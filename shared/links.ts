// One place for invitation addresses: how a link is built and what a custom ending may be.

/** Addresses the website itself uses, which an invitation may not take. */
export const RESERVED_SLUGS = new Set(["custom-design", "my-designs", "admin", "api", "new", "edit", "dashboard", "templates", "demo", "signin", "pricing", "media", "i", "legal", "contact", "assets", "brand", "www", "help", "support"]);

/** A link on this address only opens on the computer that made it. */
export const isLocalUrl = (base: string) => /^https?:\/\/(localhost|127\.|0\.0\.0\.0|192\.168\.|10\.|\[::1\])/i.test(base);

export const inviteUrl = (base: string, slug: string) => `${base.replace(/\/+$/, "")}/i/${slug}`;

/** What is wrong with a link ending, in words for the customer. Empty when it is fine. */
export function slugProblem(slug: string): string {
  if (slug.length < 3 || slug.length > 60) return "Links need 3 to 60 characters.";
  if (!/^[a-z0-9-]+$/.test(slug)) return "Use only lowercase letters, numbers and dashes.";
  if (slug.startsWith("-") || slug.endsWith("-")) return "A link can't start or end with a dash.";
  if (RESERVED_SLUGS.has(slug) || /^g-[0-9a-f]{20}$/.test(slug)) return "That link is reserved. Please choose another.";
  return "";
}

/** Turns what was typed into the characters a link allows. */
export const typedSlug = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "and").replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").slice(0, 60);
