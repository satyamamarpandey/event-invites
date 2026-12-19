// Which invitation an address belongs to, custom link endings, and group links.
import { Hono, type Context } from "hono";
import { RESERVED_SLUGS, slugProblem } from "../shared/links";
import { newId, now, type Env } from "./env";
import { getUid } from "./session";

export type LinkedInvite = {
  id: string; user_id: string; slug: string; occasion: string; template: string; data: string; paid: number; paid_at: number | null;
  views: number; drive_folders: string | null; created_at: number; updated_at: number;
};

export type Resolved = {
  inv: LinkedInvite;
  /** The address the guest should keep using: the current link, or the group link. */
  address: string;
  /** Set for group links: the only functions this address may show. */
  events?: string[];
};

const byId = (env: Env, id: string) => env.DB.prepare("SELECT * FROM invites WHERE id = ?").bind(id).first<LinkedInvite>();

export async function resolveAddress(env: Env, address: string): Promise<Resolved | null> {
  const direct = await env.DB.prepare("SELECT * FROM invites WHERE slug = ?").bind(address).first<LinkedInvite>();
  if (direct) return { inv: direct, address: direct.slug };
  const group = await env.DB.prepare("SELECT invite_id, events FROM invite_groups WHERE token = ?").bind(address).first<{ invite_id: string; events: string }>();
  if (group) {
    const inv = await byId(env, group.invite_id);
    return inv ? { inv, address, events: JSON.parse(group.events) as string[] } : null;
  }
  const old = await env.DB.prepare("SELECT invite_id FROM invite_aliases WHERE slug = ?").bind(address).first<{ invite_id: string }>();
  const inv = old ? await byId(env, old.invite_id) : null;
  return inv ? { inv, address: inv.slug } : null;
}

/** Why `slug` can't be used by `inviteId` (or by a new invitation). Empty when it is free. */
export async function slugClash(env: Env, slug: string, inviteId?: string): Promise<string> {
  const bad = slugProblem(slug);
  if (bad) return bad;
  const hit = await env.DB.prepare(
    "SELECT id AS owner FROM invites WHERE slug = ?1 UNION ALL SELECT invite_id FROM invite_aliases WHERE slug = ?1 UNION ALL SELECT invite_id FROM invite_groups WHERE token = ?1",
  ).bind(slug).all<{ owner: string }>();
  return hit.results.some((r) => r.owner !== inviteId) ? "That link is already taken." : "";
}

/** Remembers an address that guests may already hold. */
export const keepAddress = (env: Env, slug: string, inviteId: string) =>
  env.DB.prepare("INSERT OR IGNORE INTO invite_aliases (slug, invite_id, created_at) VALUES (?, ?, ?)").bind(slug, inviteId, now());

export async function uniqueSlug(env: Env, root: string, excludeId?: string) {
  const base = root || "our-celebration";
  for (let i = 0; i < 8; i++) {
    const candidate = i === 0 && !RESERVED_SLUGS.has(base) && base.length >= 3 ? base : `${base}-${crypto.randomUUID().slice(0, 4)}`;
    if (!(await slugClash(env, candidate, excludeId))) return candidate;
  }
  return `${base.slice(0, 50)}-${newId().slice(0, 8)}`;
}

/* ---------------- Owner routes ---------------- */

export const linkRoutes = new Hono<{ Bindings: Env }>();

async function owned(c: Context<{ Bindings: Env }>) {
  const uid = await getUid(c);
  if (!uid) return null;
  return c.env.DB.prepare("SELECT * FROM invites WHERE id = ? AND user_id = ?").bind(c.req.param("id"), uid).first<LinkedInvite>();
}

type GroupRow = { token: string; name: string; events: string };
const listGroups = async (env: Env, inviteId: string) =>
  (await env.DB.prepare("SELECT token, name, events FROM invite_groups WHERE invite_id = ? ORDER BY created_at").bind(inviteId).all<GroupRow>())
    .results.map((g) => ({ ...g, events: JSON.parse(g.events) as string[] }));

linkRoutes.get("/api/invites/:id/slug", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  const slug = String(c.req.query("value") || "");
  const problem = await slugClash(c.env, slug, inv.id);
  return c.json({ available: !problem, problem });
});

linkRoutes.get("/api/invites/:id/groups", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  return c.json({ groups: await listGroups(c.env, inv.id) });
});

linkRoutes.post("/api/invites/:id/groups", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  if (!inv.paid) return c.json({ error: "Publish your invitation before creating group links." }, 402);
  const b = (await c.req.json().catch(() => ({}))) as { name?: string; events?: unknown };
  const name = String(b.name || "").trim().slice(0, 60);
  const events = Array.isArray(b.events) ? b.events.map(String).slice(0, 20) : [];
  if (!name || !events.length) return c.json({ error: "Give the group a name and pick at least one function." }, 400);
  if ((await listGroups(c.env, inv.id)).length >= 20) return c.json({ error: "Group limit reached." }, 429);
  await c.env.DB.prepare("INSERT INTO invite_groups (token, invite_id, name, events, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(`g-${newId()}`, inv.id, name, JSON.stringify(events), now()).run();
  return c.json({ groups: await listGroups(c.env, inv.id) });
});

linkRoutes.delete("/api/invites/:id/groups/:token", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  await c.env.DB.prepare("DELETE FROM invite_groups WHERE token = ? AND invite_id = ?").bind(c.req.param("token"), inv.id).run();
  return c.json({ groups: await listGroups(c.env, inv.id) });
});
