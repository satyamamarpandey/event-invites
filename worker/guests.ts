// Guest sessions: who opened a shared invitation, and what they replied. Only the invitation's owner sees the list.
import { Hono, type Context } from "hono";
import { cleanGuestName } from "../shared/fields";
import { GUEST_PAGE_SIZE, isGuestStatus, isSessionKey, type GuestPage, type GuestRow, type GuestStatus } from "../shared/guests";
import { newId, now, type Env } from "./env";
import { resolveAddress, type LinkedInvite } from "./links";
import { getUid } from "./session";

type C = Context<{ Bindings: Env }>;
export const guestRoutes = new Hono<{ Bindings: Env }>();

/** A repeat visit within this time is the same visit (refreshes, double taps, retries). */
const VISIT_MS = 30 * 60_000;
/** Link previews and search engines never become guests. */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|slack|discord|linkedin|embedly|headless/i;

export async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The one reply a guest session can have: the same id every time, so repeats and retries update it. */
export const replyIdFor = async (inviteId: string, sessionHash: string) => `rg_${(await sha256Hex(`${inviteId}:${sessionHash}`)).slice(0, 32)}`;

const hits = new Map<string, number[]>();
function limited(c: C, limit: number) {
  const key = c.req.header("cf-connecting-ip") || "local";
  const t = now();
  const list = (hits.get(key) || []).filter((x) => t - x < 10 * 60_000);
  list.push(t);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

/** Records (or refreshes) a guest session. Safe to repeat: one row per session, visits counted once per half hour. */
export function upsertGuest(env: Env, inviteId: string, sessionHash: string, name: string, groupToken: string | null, t = now(), rename = true) {
  return env.DB.prepare(
    `INSERT INTO guests (id, invite_id, session_hash, name, group_token, first_opened_at, last_opened_at, open_count, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, 1, ?6, ?6)
     ON CONFLICT (invite_id, session_hash) DO UPDATE SET
       name = CASE WHEN ?7 THEN excluded.name ELSE guests.name END,
       group_token = COALESCE(guests.group_token, excluded.group_token),
       open_count = guests.open_count + (CASE WHEN excluded.last_opened_at - guests.last_opened_at > ${VISIT_MS} THEN 1 ELSE 0 END),
       last_opened_at = excluded.last_opened_at,
       updated_at = excluded.updated_at
     RETURNING id, rsvp_id`,
  ).bind(newId(), inviteId, sessionHash, name, groupToken, t, rename ? 1 : 0);
}

guestRoutes.post("/api/public/:slug/guest", async (c) => {
  if (BOT.test(c.req.header("user-agent") || "")) return c.json({ recorded: false });
  if (limited(c, 120)) return c.json({ error: "Too many requests, try again in a few minutes" }, 429);
  const found = await resolveAddress(c.env, c.req.param("slug"));
  if (!found?.inv.paid) return c.json({ error: "This invitation is not live" }, 404);
  // the host looking at their own invitation is not a guest
  if ((await getUid(c)) === found.inv.user_id) return c.json({ recorded: false });
  const b = (await c.req.json().catch(() => ({}))) as { key?: unknown; name?: unknown };
  const name = cleanGuestName(typeof b.name === "string" ? b.name : "");
  if (!isSessionKey(b.key) || !name) return c.json({ error: "Please enter your name." }, 400);
  const hash = await sha256Hex(b.key);
  const row = await upsertGuest(c.env, found.inv.id, hash, name, found.events ? found.address : null).first<{ id: string; rsvp_id: string | null }>();
  // a corrected spelling also corrects the guest's reply
  if (row?.rsvp_id) await c.env.DB.prepare("UPDATE rsvps SET name = ? WHERE id = ? AND invite_id = ? AND name <> ?").bind(name, row.rsvp_id, found.inv.id, name).run();
  return c.json({ recorded: true });
});

/* ---------------- Owner ---------------- */

async function owned(c: C) {
  const uid = await getUid(c);
  if (!uid) return null;
  return c.env.DB.prepare("SELECT * FROM invites WHERE id = ? AND user_id = ?").bind(c.req.param("id"), uid).first<LinkedInvite & { data: string }>();
}

type Joined = {
  id: string; name: string; first_opened_at: number; last_opened_at: number; open_count: number; group_token: string | null;
  attending: number | null; guests: number | null; events: string | null; contact: string | null; note: string | null;
};

const STATUS_SQL: Record<GuestStatus, string> = { awaiting: "r.id IS NULL", attending: "r.attending = 1", declined: "r.attending = 0" };
const like = (s: string) => `%${s.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

function inviteEvents(inv: { data: string }) {
  try {
    const d = JSON.parse(inv.data) as { events?: { id?: string; name?: string }[]; timezone?: string };
    return { events: (d.events ?? []).filter((e) => e.id).map((e) => ({ id: String(e.id), name: String(e.name || e.id) })), timezone: d.timezone || "UTC" };
  } catch {
    return { events: [], timezone: "UTC" };
  }
}

function toRow(r: Joined, names: Map<string, string>, groups: Map<string, string>): GuestRow {
  const status: GuestStatus = r.attending === null ? "awaiting" : r.attending ? "attending" : "declined";
  const picked = (() => { try { return JSON.parse(r.events || "[]") as string[]; } catch { return []; } })();
  return {
    id: r.id, name: r.name, firstOpenedAt: r.first_opened_at, lastOpenedAt: r.last_opened_at, openCount: r.open_count, status,
    attendees: status === "attending" ? r.guests ?? 1 : 0, events: picked.map((e) => names.get(e) ?? e),
    group: r.group_token ? groups.get(r.group_token) ?? "Group link" : null, contact: r.contact, note: r.note,
  };
}

type Filters = { search?: string; status?: string; event?: string; sort?: string; page?: string };
const filtersOf = (c: C): Filters => ({ search: c.req.query("search"), status: c.req.query("status"), event: c.req.query("event"), sort: c.req.query("sort"), page: c.req.query("page") });

async function query(env: Env, inv: LinkedInvite & { data: string }, f: Filters, all: boolean): Promise<GuestPage> {
  const { events, timezone } = inviteEvents(inv);
  const search = String(f.search || "").trim().slice(0, 80);
  const status = f.status;
  // a function is chosen by its name as the host sees it, or by its id
  const event = events.find((e) => e.id === f.event || e.name === f.event);
  const where = ["g.invite_id = ?"];
  const args: unknown[] = [inv.id];
  if (search) { where.push("g.name LIKE ? ESCAPE '\\'"); args.push(like(search)); }
  if (isGuestStatus(status)) where.push(STATUS_SQL[status]);
  if (event) { where.push("(r.events LIKE ? OR r.events LIKE ?)"); args.push(like(JSON.stringify(event.id)), like(JSON.stringify(event.name))); }
  const order = { name: "g.name COLLATE NOCASE ASC", first: "g.first_opened_at ASC" }[String(f.sort)] ?? "MAX(g.last_opened_at, COALESCE(r.created_at, 0)) DESC";
  const pageSize = all ? 100_000 : GUEST_PAGE_SIZE;
  const page = Math.max(1, Math.floor(Number(f.page) || 1));
  const from = `FROM guests g LEFT JOIN rsvps r ON r.id = g.rsvp_id AND r.invite_id = g.invite_id WHERE ${where.join(" AND ")}`;
  const [rows, count, totals, sessions, groups] = await env.DB.batch([
    env.DB.prepare(`SELECT g.id, g.name, g.first_opened_at, g.last_opened_at, g.open_count, g.group_token, r.attending, r.guests, r.events, r.contact, r.note ${from} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...args, pageSize, (page - 1) * pageSize),
    env.DB.prepare(`SELECT COUNT(*) AS n ${from}`).bind(...args),
    // replies are counted from the replies themselves, so ones sent before guest sessions existed still count
    env.DB.prepare("SELECT COUNT(*) AS responses, COALESCE(SUM(attending), 0) AS attending, COALESCE(SUM(CASE WHEN attending = 1 THEN guests ELSE 0 END), 0) AS attendees FROM rsvps WHERE invite_id = ?").bind(inv.id),
    env.DB.prepare("SELECT COUNT(*) AS guests, COALESCE(SUM(CASE WHEN r.id IS NULL THEN 1 ELSE 0 END), 0) AS awaiting FROM guests g LEFT JOIN rsvps r ON r.id = g.rsvp_id WHERE g.invite_id = ?").bind(inv.id),
    env.DB.prepare("SELECT token, name FROM invite_groups WHERE invite_id = ?").bind(inv.id),
  ]);
  const t = totals.results[0] as { responses: number; attending: number; attendees: number };
  const s = sessions.results[0] as { guests: number; awaiting: number };
  const names = new Map(events.flatMap((e) => [[e.id, e.name], [e.name, e.name]] as [string, string][]));
  const groupNames = new Map((groups.results as { token: string; name: string }[]).map((g) => [g.token, g.name]));
  return {
    summary: { guests: s.guests, responses: t.responses, awaiting: s.awaiting, attending: t.attending, declined: t.responses - t.attending, attendees: t.attendees },
    rows: (rows.results as Joined[]).map((r) => toRow(r, names, groupNames)),
    total: (count.results[0] as { n: number }).n,
    page,
    pageSize,
    events: events.map((e) => e.name),
    timezone,
  };
}

guestRoutes.get("/api/invites/:id/guests", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  return c.json(await query(c.env, inv, filtersOf(c), false));
});

const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

guestRoutes.get("/api/invites/:id/guests.csv", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  const { rows, timezone } = await query(c.env, inv, filtersOf(c), true);
  const when = (ms: number) => new Date(ms).toLocaleString("en-GB", { timeZone: timezone, dateStyle: "medium", timeStyle: "short" });
  const header = ["Guest name", "First opened", "Last opened", "Visits", "RSVP status", "Confirmed guests", "Functions", "Group link", "Contact", "Note"];
  const status = { awaiting: "Opened, awaiting response", attending: "Attending", declined: "Declined" };
  const lines = rows.map((r) => [r.name, when(r.firstOpenedAt), when(r.lastOpenedAt), r.openCount, status[r.status], r.attendees, r.events.join("; "), r.group, r.contact, r.note].map(csvCell).join(","));
  return new Response("﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="guests-${inv.slug}.csv"`, "Cache-Control": "no-store" },
  });
});

guestRoutes.delete("/api/invites/:id/guests/:guestId", async (c) => {
  const inv = await owned(c);
  if (!inv) return c.json({ error: "Not found" }, 404);
  await c.env.DB.prepare("DELETE FROM guests WHERE id = ? AND invite_id = ?").bind(c.req.param("guestId"), inv.id).run();
  return c.json({ ok: true });
});
