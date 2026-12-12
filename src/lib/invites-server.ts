import { customAlphabet } from "nanoid";
import { prisma } from "./db";
import { slugify } from "./invite";

const suffix = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 4);

export async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "our-wedding";
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? root : `${root}-${suffix()}`;
    const hit = await prisma.invite.findUnique({ where: { slug: candidate } });
    if (!hit || hit.id === excludeId) return candidate;
  }
  return `${root}-${suffix()}${suffix()}`;
}

export const RESERVED_SLUGS = new Set(["admin", "api", "new", "edit", "dashboard", "templates", "demo", "signin", "pricing"]);

export async function getOwnedInvite(id: string, userId: string) {
  const invite = await prisma.invite.findUnique({ where: { id } });
  if (!invite || invite.userId !== userId) return null;
  return invite;
}
