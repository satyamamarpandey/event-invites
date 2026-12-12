import { logoParts, logoSvg } from "../shared/logo";
import { Hono, type Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "./env";
import { newId, now } from "./env";
import { encrypt } from "./crypto";
import { endSession, getUid, startSession } from "./session";
import { accessToken, authUrl, createFolder, deleteFile, downloadFile, DriveNotConnected, exchangeCode, folderUrl, uploadFile } from "./google";
import { createOrder, razorpayReady, verifyPayment, verifyWebhook } from "./razorpay";
import {
  createInviteData,
  currencyForCountry,
  displayTitle,
  getOccasion,
  isCurrency,
  normalizeInviteData,
  PRICES,
  slugify,
  suggestedSlug,
  type InviteData,
} from "../shared/model";

type C = Context<{ Bindings: Env }>;
const app = new Hono<{ Bindings: Env }>();

type UserRow = { id: string; email: string; name: string | null; image: string | null; drive_refresh_enc: string | null; drive_connected_at: number | null };
type InviteRow = {
  id: string; user_id: string; slug: string; occasion: string; template: string; data: string; paid: number; paid_at: number | null;
  views: number; drive_folders: string | null; created_at: number; updated_at: number;
};
type Folders = { root: string; photos: string; album: string; music: string; preview: string };

const RESERVED = new Set(["admin", "api", "new", "edit", "dashboard", "templates", "demo", "signin", "pricing", "media", "i"]);
const isLocal = (env: Env) => /localhost|127\.0\.0\.1/.test(env.APP_URL);
const json = (c: C, body: unknown, status = 200) => c.json(body as object, status as 200);
const err = (c: C, message: string, status = 400) => c.json({ error: message }, status as 400);

/* ---------------- Middleware ---------------- */

// Basic CSRF defence: state-changing requests must come from our own origin.
app.use("/api/*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.method !== "HEAD" && !c.req.path.startsWith("/api/webhooks/")) {
    const origin = c.req.header("origin");
    if (origin) {
      const ok = origin === new URL(c.env.APP_URL).origin || (isLocal(c.env) && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
      if (!ok) return err(c, "Bad origin", 403);
    }
  }
  await next();
});

app.onError((e, c) => {
  if (e instanceof DriveNotConnected) return c.json({ error: e.message, code: "DRIVE_NOT_CONNECTED" }, 409);
  console.error(e);
  return c.json({ error: "Something went wrong. Please try again." }, 500);
});

const hits = new Map<string, number[]>();
function limited(c: C, bucket: string, limit: number, windowMs = 10 * 60_000) {
  const ip = c.req.header("cf-connecting-ip") || "local";
  const key = `${bucket}:${ip}`;
  const t = now();
  const arr = (hits.get(key) || []).filter((x) => t - x < windowMs);
  arr.push(t);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}

/* ---------------- DB helpers ---------------- */

const getUser = (env: Env, id: string) => env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
const getInviteBySlug = (env: Env, slug: string) => env.DB.prepare("SELECT * FROM invites WHERE slug = ?").bind(slug).first<InviteRow>();

async function ownedInvite(c: C) {
  const uid = await getUid(c);
  if (!uid) return { error: err(c, "Please sign in", 401) } as const;
  const inv = await c.env.DB.prepare("SELECT * FROM invites WHERE id = ? AND user_id = ?").bind(c.req.param("id"), uid).first<InviteRow>();
  if (!inv) return { error: err(c, "Not found", 404) } as const;
  return { uid, inv } as const;
}

function parseData(inv: InviteRow): InviteData {
  const raw = JSON.parse(inv.data);
  return normalizeInviteData(raw, createInviteData(getOccasion(raw?.occasion || inv.occasion).id, raw));
}

async function uniqueSlug(env: Env, base: string, excludeId?: string) {
  const root = slugify(base) || "our-celebration";
  for (let i = 0; i < 8; i++) {
    const candidate = i === 0 && !RESERVED.has(root) ? root : `${root}-${crypto.randomUUID().slice(0, 4)}`;
    const hit = await env.DB.prepare("SELECT id FROM invites WHERE slug = ?").bind(candidate).first<{ id: string }>();
    if (!hit || hit.id === excludeId) return candidate;
  }
  return `${root}-${newId().slice(0, 8)}`;
}

function publicInvite(inv: InviteRow, data: InviteData) {
  return { id: inv.id, slug: inv.slug, template: inv.template, occasion: inv.occasion, paid: !!inv.paid, data };
}

/* ---------------- Auth ---------------- */

app.get("/api/auth/google", async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) return err(c, "Google sign-in is not configured", 503);
  const next = c.req.query("next") || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const withDrive = c.req.query("drive") === "1";
  const state = newId();
  setCookie(c, "oauth_state", JSON.stringify({ state, next: safeNext }), { httpOnly: true, secure: c.env.APP_URL.startsWith("https://"), sameSite: "Lax", path: "/", maxAge: 600 });
  let hint: string | undefined;
  const uid = await getUid(c);
  if (uid) hint = (await getUser(c.env, uid))?.email;
  return c.redirect(authUrl(c.env, state, withDrive, hint));
});

app.get("/api/auth/google/callback", async (c) => {
  const saved = JSON.parse(getCookie(c, "oauth_state") || "{}") as { state?: string; next?: string };
  deleteCookie(c, "oauth_state", { path: "/" });
  if (c.req.query("error")) return c.redirect(`${saved.next || "/"}${(saved.next || "/").includes("?") ? "&" : "?"}auth_error=${encodeURIComponent(c.req.query("error")!)}`);
  if (!saved.state || saved.state !== c.req.query("state")) return c.text("Sign-in expired, please try again.", 400);
  const g = await exchangeCode(c.env, c.req.query("code") || "");
  let user = await c.env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(g.email).first<UserRow>();
  if (!user) {
    const id = newId();
    await c.env.DB.prepare("INSERT INTO users (id, email, name, image, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, g.email, g.name, g.picture, now()).run();
    user = (await getUser(c.env, id))!;
  } else {
    await c.env.DB.prepare("UPDATE users SET name = ?, image = ? WHERE id = ?").bind(g.name, g.picture, user.id).run();
  }
  if (g.hasDrive && g.refreshToken) {
    await c.env.DB.prepare("UPDATE users SET drive_refresh_enc = ?, drive_connected_at = ? WHERE id = ?").bind(await encrypt(c.env.TOKEN_ENC_KEY, g.refreshToken), now(), user.id).run();
  }
  await startSession(c, user.id);
  return c.redirect(saved.next || "/dashboard");
});

app.post("/api/auth/logout", (c) => {
  endSession(c);
  return json(c, { ok: true });
});

app.get("/api/me", async (c) => {
  const country = (c.req.raw as { cf?: { country?: string } }).cf?.country || c.req.header("cf-ipcountry") || null;
  const base = { country, currency: currencyForCountry(country), appName: c.env.APP_NAME, supportEmail: c.env.SUPPORT_EMAIL, razorpay: razorpayReady(c.env) };
  const uid = await getUid(c);
  const user = uid ? await getUser(c.env, uid) : null;
  if (!user) return json(c, { ...base, user: null });
  return json(c, { ...base, user: { id: user.id, email: user.email, name: user.name, image: user.image, driveConnected: !!user.drive_refresh_enc } });
});

app.post("/api/drive/disconnect", async (c) => {
  const uid = await getUid(c);
  if (!uid) return err(c, "Please sign in", 401);
  await c.env.DB.prepare("UPDATE users SET drive_refresh_enc = NULL, drive_connected_at = NULL WHERE id = ?").bind(uid).run();
  return json(c, { ok: true });
});

/* ---------------- Invites (owner) ---------------- */

app.get("/api/invites", async (c) => {
  const uid = await getUid(c);
  if (!uid) return err(c, "Please sign in", 401);
  const { results } = await c.env.DB.prepare(
    `SELECT i.*, (SELECT COUNT(*) FROM rsvps r WHERE r.invite_id = i.id) AS rsvp_count,
            (SELECT COUNT(*) FROM wishes w WHERE w.invite_id = i.id) AS wish_count,
            (SELECT COUNT(*) FROM media m WHERE m.invite_id = i.id AND m.kind = 'album') AS photo_count
     FROM invites i WHERE i.user_id = ? ORDER BY i.updated_at DESC`,
  ).bind(uid).all<InviteRow & { rsvp_count: number; wish_count: number; photo_count: number }>();
  return json(c, {
    invites: results.map((r) => ({ ...publicInvite(r, parseData(r)), views: r.views, rsvpCount: r.rsvp_count, wishCount: r.wish_count, photoCount: r.photo_count, updatedAt: r.updated_at })),
  });
});

app.post("/api/invites", async (c) => {
  const uid = await getUid(c);
  if (!uid) return err(c, "Please sign in", 401);
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM invites WHERE user_id = ?").bind(uid).first<{ n: number }>();
  if ((n?.n || 0) >= 30) return err(c, "Invite limit reached", 429);
  const body = (await c.req.json().catch(() => ({}))) as { template?: string; data?: InviteData };
  if (!body.data || !body.template) return err(c, "Missing template");
  const base = createInviteData(getOccasion(body.data.occasion).id, body.data);
  const data = normalizeInviteData(body.data, base);
  const id = newId();
  const slug = await uniqueSlug(c.env, suggestedSlug(data));
  await c.env.DB.prepare("INSERT INTO invites (id, user_id, slug, occasion, template, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, uid, slug, data.occasion, String(body.template).slice(0, 60), JSON.stringify(data), now(), now())
    .run();
  return json(c, { invite: { id, slug } });
});

app.get("/api/invites/:id", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  const folders = o.inv.drive_folders ? (JSON.parse(o.inv.drive_folders) as Folders) : null;
  return json(c, { invite: publicInvite(o.inv, parseData(o.inv)), driveFolderUrl: folders ? folderUrl(folders.root) : null });
});

app.patch("/api/invites/:id", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  const raw = await c.req.text();
  if (raw.length > 400_000) return err(c, "Invite is too large", 413);
  const body = JSON.parse(raw || "{}") as { data?: InviteData; template?: string; slug?: string };
  const prev = parseData(o.inv);
  let slug = o.inv.slug;
  let template = o.inv.template;
  let data = prev;

  if (body.template) template = String(body.template).slice(0, 60);
  if (body.slug !== undefined && body.slug !== o.inv.slug) {
    const s = String(body.slug).toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(s) || RESERVED.has(s)) return err(c, "Links can use 3–60 lowercase letters, numbers and dashes");
    if (await getInviteBySlug(c.env, s)) return err(c, "That link is already taken", 409);
    slug = s;
  }
  if (body.data) {
    data = normalizeInviteData(body.data, prev);
    data.occasion = prev.occasion;
    if (data.shareImage && !data.shareImage.startsWith("/media/")) data.shareImage = prev.shareImage;
    // Until the invite is published or the link was picked by hand, keep the link in step with the names.
    const autoPrev = suggestedSlug(prev);
    const autoNext = suggestedSlug(data);
    if (!o.inv.paid && slug === o.inv.slug && autoPrev !== autoNext && o.inv.slug.startsWith(autoPrev)) slug = await uniqueSlug(c.env, autoNext, o.inv.id);
  }
  await c.env.DB.prepare("UPDATE invites SET data = ?, template = ?, slug = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(data), template, slug, now(), o.inv.id).run();
  return json(c, { invite: { id: o.inv.id, slug, template } });
});

app.delete("/api/invites/:id", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  // Photos stay in the owner's Google Drive folder; only our records are removed.
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM media WHERE invite_id = ?").bind(o.inv.id),
    c.env.DB.prepare("DELETE FROM rsvps WHERE invite_id = ?").bind(o.inv.id),
    c.env.DB.prepare("DELETE FROM wishes WHERE invite_id = ?").bind(o.inv.id),
    c.env.DB.prepare("DELETE FROM payments WHERE invite_id = ?").bind(o.inv.id),
    c.env.DB.prepare("DELETE FROM invites WHERE id = ?").bind(o.inv.id),
  ]);
  return json(c, { ok: true });
});

/* ---------------- Google Drive media ---------------- */

const IMAGE = ["image/jpeg", "image/png", "image/webp"];
const AUDIO = ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac"];

async function ensureFolders(env: Env, inv: InviteRow, token: string): Promise<Folders> {
  if (inv.drive_folders) return JSON.parse(inv.drive_folders);
  const data = parseData(inv);
  const root = await createFolder(token, `${env.APP_NAME} · ${displayTitle(data)} (${getOccasion(data.occasion).label})`);
  const [photos, album, music, preview] = await Promise.all([
    createFolder(token, "Our photos", root),
    createFolder(token, "Guest album", root),
    createFolder(token, "Music", root),
    createFolder(token, "Link preview", root),
  ]);
  const f = { root, photos, album, music, preview };
  await env.DB.prepare("UPDATE invites SET drive_folders = ? WHERE id = ?").bind(JSON.stringify(f), inv.id).run();
  inv.drive_folders = JSON.stringify(f);
  return f;
}

async function storeInDrive(env: Env, inv: InviteRow, kind: "gallery" | "album" | "music" | "preview", file: File, uploaderName: string | null) {
  const owner = await getUser(env, inv.user_id);
  const token = await accessToken(env, inv.user_id, owner?.drive_refresh_enc ?? null);
  const folders = await ensureFolders(env, inv, token);
  const parent = { gallery: folders.photos, album: folders.album, music: folders.music, preview: folders.preview }[kind];
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const ext = file.type.split("/")[1]?.replace("mpeg", "mp3").replace("jpeg", "jpg") || "bin";
  const name = kind === "album" ? `${stamp}${uploaderName ? ` - ${uploaderName.replace(/[\\/]/g, "")}` : ""}.${ext}` : file.name && file.name !== "blob" ? file.name : `${kind}-${stamp}.${ext}`;
  const driveId = await uploadFile(token, parent, name, file.type, await file.arrayBuffer());
  const id = newId();
  await env.DB.prepare("INSERT INTO media (id, invite_id, kind, drive_file_id, mime, name, uploader_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, inv.id, kind, driveId, file.type, name, uploaderName, now())
    .run();
  return { id, url: `/media/${id}` };
}

app.post("/api/invites/:id/upload", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  const kind = (c.req.query("kind") || "gallery") as "gallery" | "music" | "preview";
  if (!["gallery", "music", "preview"].includes(kind)) return err(c, "Bad kind");
  const form = await c.req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return err(c, "No file");
  const okType = kind === "music" ? AUDIO.includes(file.type) : IMAGE.includes(file.type);
  if (!okType) return err(c, kind === "music" ? "Use an MP3 or M4A file" : "Use a JPG, PNG or WebP image");
  if (file.size > (kind === "music" ? 12 : 10) * 1024 * 1024) return err(c, "File is too large", 413);
  return json(c, await storeInDrive(c.env, o.inv, kind, file, null));
});

app.get("/api/invites/:id/responses", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  const [r, w, m] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT * FROM rsvps WHERE invite_id = ? ORDER BY created_at DESC").bind(o.inv.id),
    c.env.DB.prepare("SELECT * FROM wishes WHERE invite_id = ? ORDER BY created_at DESC").bind(o.inv.id),
    c.env.DB.prepare("SELECT id, kind, name, uploader_name, created_at FROM media WHERE invite_id = ? AND kind IN ('album','gallery') ORDER BY created_at DESC").bind(o.inv.id),
  ]);
  const folders = o.inv.drive_folders ? (JSON.parse(o.inv.drive_folders) as Folders) : null;
  return json(c, {
    invite: publicInvite(o.inv, parseData(o.inv)),
    views: o.inv.views,
    driveFolderUrl: folders ? folderUrl(folders.root) : null,
    rsvps: (r.results as Record<string, unknown>[]).map((x) => ({ ...x, attending: !!x.attending, events: JSON.parse(String(x.events || "[]")) })),
    wishes: (w.results as Record<string, unknown>[]).map((x) => ({ ...x, hidden: !!x.hidden })),
    photos: (m.results as Record<string, unknown>[]).map((x) => ({ ...x, url: `/media/${x.id}` })),
  });
});

app.post("/api/invites/:id/moderate", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  const { type, itemId, action } = (await c.req.json()) as { type: string; itemId: string; action: string };
  const id = String(itemId);
  if (type === "wish" && (action === "hide" || action === "show"))
    await c.env.DB.prepare("UPDATE wishes SET hidden = ? WHERE id = ? AND invite_id = ?").bind(action === "hide" ? 1 : 0, id, o.inv.id).run();
  else if (type === "wish" && action === "delete") await c.env.DB.prepare("DELETE FROM wishes WHERE id = ? AND invite_id = ?").bind(id, o.inv.id).run();
  else if (type === "rsvp" && action === "delete") await c.env.DB.prepare("DELETE FROM rsvps WHERE id = ? AND invite_id = ?").bind(id, o.inv.id).run();
  else if (type === "photo" && action === "delete") {
    const m = await c.env.DB.prepare("SELECT * FROM media WHERE id = ? AND invite_id = ?").bind(id, o.inv.id).first<{ drive_file_id: string }>();
    if (m) {
      const owner = await getUser(c.env, o.uid);
      const token = await accessToken(c.env, o.uid, owner?.drive_refresh_enc ?? null).catch(() => null);
      if (token) await deleteFile(token, m.drive_file_id);
      await c.env.DB.prepare("DELETE FROM media WHERE id = ?").bind(id).run();
    }
  } else return err(c, "Unknown action");
  return json(c, { ok: true });
});

const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

app.get("/api/invites/:id/rsvps.csv", async (c) => {
  const o = await ownedInvite(c);
  if ("error" in o) return o.error;
  const { results } = await c.env.DB.prepare("SELECT * FROM rsvps WHERE invite_id = ? ORDER BY created_at ASC").bind(o.inv.id).all<Record<string, unknown>>();
  const evTitle = new Map(parseData(o.inv).events.map((e) => [e.id, e.name] as const));
  const header = ["Name", "Contact", "Attending", "Guests", "Events", "Dietary", "Answer", "Note", "Received"];
  const lines = results.map((r) =>
    [r.name, r.contact, r.attending ? "Yes" : "No", r.attending ? r.guests : 0, (JSON.parse(String(r.events || "[]")) as string[]).map((id) => evTitle.get(id) ?? id).join("; "), r.dietary, r.answer, r.note, new Date(Number(r.created_at)).toISOString()]
      .map(csvCell)
      .join(","),
  );
  return new Response("﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="rsvps-${o.inv.slug}.csv"` },
  });
});

/* ---------------- Payments ---------------- */

async function markPaid(env: Env, orderId: string, paymentId: string | null) {
  const p = await env.DB.prepare("SELECT * FROM payments WHERE order_id = ?").bind(orderId).first<{ invite_id: string; status: string }>();
  if (!p) return false;
  if (p.status !== "paid")
    await env.DB.batch([
      env.DB.prepare("UPDATE payments SET status = 'paid', payment_id = COALESCE(?, payment_id) WHERE order_id = ?").bind(paymentId, orderId),
      env.DB.prepare("UPDATE invites SET paid = 1, paid_at = ? WHERE id = ?").bind(now(), p.invite_id),
    ]);
  return true;
}

app.post("/api/checkout", async (c) => {
  const uid = await getUid(c);
  if (!uid) return err(c, "Please sign in", 401);
  const { inviteId, currency } = (await c.req.json()) as { inviteId: string; currency: string };
  const inv = await c.env.DB.prepare("SELECT * FROM invites WHERE id = ? AND user_id = ?").bind(String(inviteId), uid).first<InviteRow>();
  if (!inv) return err(c, "Not found", 404);
  if (inv.paid) return json(c, { alreadyPaid: true });
  if (c.env.DEV_BYPASS_PAYMENT === "true" && isLocal(c.env)) {
    await c.env.DB.prepare("UPDATE invites SET paid = 1, paid_at = ? WHERE id = ?").bind(now(), inv.id).run();
    return json(c, { alreadyPaid: true });
  }
  if (!razorpayReady(c.env)) return err(c, "Payments are not configured yet", 503);
  const cur = isCurrency(currency) ? currency : "USD";
  const order = await createOrder(c.env, { amount: PRICES[cur].amount, currency: cur, receipt: `inv_${inv.id}`.slice(0, 40), notes: { inviteId: inv.id, userId: uid } });
  await c.env.DB.prepare("INSERT INTO payments (id, invite_id, user_id, order_id, amount, currency, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(newId(), inv.id, uid, order.id, PRICES[cur].amount, cur, now())
    .run();
  const user = await getUser(c.env, uid);
  return json(c, { keyId: c.env.RAZORPAY_KEY_ID, orderId: order.id, amount: order.amount, currency: order.currency, prefill: { name: user?.name || "", email: user?.email || "" } });
});

app.post("/api/checkout/verify", async (c) => {
  const uid = await getUid(c);
  if (!uid) return err(c, "Please sign in", 401);
  const b = (await c.req.json()) as Record<string, string>;
  const p = await c.env.DB.prepare("SELECT * FROM payments WHERE order_id = ? AND user_id = ?").bind(String(b.razorpay_order_id), uid).first();
  if (!p) return err(c, "Order not found", 404);
  if (!(await verifyPayment(c.env, String(b.razorpay_order_id), String(b.razorpay_payment_id), String(b.razorpay_signature)))) return err(c, "Payment could not be verified");
  await markPaid(c.env, String(b.razorpay_order_id), String(b.razorpay_payment_id));
  return json(c, { ok: true });
});

app.post("/api/webhooks/razorpay", async (c) => {
  const raw = await c.req.text();
  if (!(await verifyWebhook(c.env, raw, c.req.header("x-razorpay-signature") || ""))) return err(c, "Bad signature");
  const evt = JSON.parse(raw);
  const pay = evt?.payload?.payment?.entity;
  const orderId: string | undefined = pay?.order_id || evt?.payload?.order?.entity?.id;
  if (orderId && (evt.event === "payment.captured" || evt.event === "order.paid")) await markPaid(c.env, orderId, pay?.id ?? null);
  else if (orderId && evt.event === "payment.failed") await c.env.DB.prepare("UPDATE payments SET status = 'failed' WHERE order_id = ? AND status = 'created'").bind(orderId).run();
  return json(c, { ok: true });
});

/* ---------------- Public (guests) ---------------- */

app.get("/api/public/:slug", async (c) => {
  const inv = await getInviteBySlug(c.env, c.req.param("slug"));
  if (!inv) return err(c, "Not found", 404);
  const uid = await getUid(c);
  const isOwner = uid === inv.user_id;
  if (!inv.paid && !isOwner) return json(c, { live: false });
  if (inv.paid && !isOwner) c.executionCtx.waitUntil(c.env.DB.prepare("UPDATE invites SET views = views + 1 WHERE id = ?").bind(inv.id).run());
  const [w, m] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT id, name, message FROM wishes WHERE invite_id = ? AND hidden = 0 ORDER BY created_at DESC LIMIT 100").bind(inv.id),
    c.env.DB.prepare("SELECT id, uploader_name AS uploaderName FROM media WHERE invite_id = ? AND kind = 'album' ORDER BY created_at DESC LIMIT 60").bind(inv.id),
  ]);
  return json(c, {
    live: !!inv.paid,
    isOwner,
    invite: publicInvite(inv, parseData(inv)),
    wishes: w.results,
    photos: (m.results as { id: string; uploaderName: string | null }[]).map((p) => ({ ...p, url: `/media/${p.id}` })),
  });
});

async function liveInvite(c: C) {
  const inv = await getInviteBySlug(c.env, c.req.param("slug") || "");
  if (!inv || !inv.paid) return null;
  return inv;
}

app.post("/api/public/:slug/wishes", async (c) => {
  if (limited(c, "wish", 8)) return err(c, "Too many messages, try again in a few minutes", 429);
  const inv = await liveInvite(c);
  if (!inv) return err(c, "This invitation is not live", 404);
  const b = (await c.req.json().catch(() => ({}))) as { name?: string; message?: string };
  const name = String(b.name || "").trim().slice(0, 80);
  const message = String(b.message || "").trim().slice(0, 1000);
  if (!name || !message) return err(c, "Name and message are required");
  const id = newId();
  await c.env.DB.prepare("INSERT INTO wishes (id, invite_id, name, message, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, inv.id, name, message, now()).run();
  return json(c, { wish: { id, name, message } });
});

app.post("/api/public/:slug/rsvp", async (c) => {
  if (limited(c, "rsvp", 10)) return err(c, "Too many requests, try again in a few minutes", 429);
  const inv = await liveInvite(c);
  if (!inv) return err(c, "This invitation is not live", 404);
  const b = (await c.req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(b.name || "").trim().slice(0, 120);
  if (!name) return err(c, "Name is required");
  const s = (v: unknown, n: number) => (v ? String(v).trim().slice(0, n) : null);
  const events = Array.isArray(b.events) ? (b.events as unknown[]).slice(0, 20).map((e) => String(e).slice(0, 80)) : [];
  await c.env.DB.prepare("INSERT INTO rsvps (id, invite_id, name, contact, attending, guests, events, dietary, answer, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(newId(), inv.id, name, s(b.contact, 120), b.attending ? 1 : 0, Math.min(50, Math.max(1, Number(b.guests) || 1)), JSON.stringify(events), s(b.dietary, 200), s(b.answer, 300), s(b.note, 500), now())
    .run();
  return json(c, { ok: true });
});

app.post("/api/public/:slug/album", async (c) => {
  if (limited(c, "album", 40)) return err(c, "Too many uploads, try again in a few minutes", 429);
  const inv = await liveInvite(c);
  if (!inv) return err(c, "This invitation is not live", 404);
  const count = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM media WHERE invite_id = ? AND kind = 'album'").bind(inv.id).first<{ n: number }>();
  if ((count?.n || 0) >= 3000) return err(c, "The album is full", 429);
  const form = await c.req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !IMAGE.includes(file.type)) return err(c, "Please upload a photo");
  if (file.size > 10 * 1024 * 1024) return err(c, "Photo is too large", 413);
  const name = String(form.get("name") || "").trim().slice(0, 80) || null;
  try {
    return json(c, await storeInDrive(c.env, inv, "album", file, name));
  } catch (e) {
    if (e instanceof DriveNotConnected) return err(c, "The hosts haven't switched on the photo album yet", 409);
    throw e;
  }
});

/* ---------------- Media proxy (files stay private in the owner's Drive) ---------------- */

app.get("/media/:id", async (c) => {
  const cache = (caches as unknown as { default: Cache }).default;
  const hit = await cache.match(c.req.raw);
  if (hit) return hit;
  const m = await c.env.DB.prepare(
    "SELECT m.drive_file_id, m.mime, i.paid, i.user_id, u.drive_refresh_enc FROM media m JOIN invites i ON i.id = m.invite_id JOIN users u ON u.id = i.user_id WHERE m.id = ?",
  ).bind(c.req.param("id")).first<{ drive_file_id: string; mime: string; paid: number; user_id: string; drive_refresh_enc: string | null }>();
  if (!m) return c.notFound();
  if (!m.paid && (await getUid(c)) !== m.user_id) return c.notFound();
  const token = await accessToken(c.env, m.user_id, m.drive_refresh_enc);
  const res = await downloadFile(token, m.drive_file_id);
  if (res.status === 404) {
    // The owner deleted it from Drive: forget it here too.
    await c.env.DB.prepare("DELETE FROM media WHERE id = ?").bind(c.req.param("id")).run();
    return c.notFound();
  }
  if (!res.ok) return c.text("Unavailable", 502);
  const out = new Response(res.body, {
    headers: {
      "Content-Type": m.mime,
      "Cache-Control": m.paid ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
  if (m.paid) c.executionCtx.waitUntil(cache.put(c.req.raw, out.clone()));
  return out;
});

/* ---------------- Invite page with link-preview tags ---------------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

app.get("/i/:slug", async (c) => {
  const page = await c.env.ASSETS.fetch(new Request(new URL("/index.html", c.req.url)));
  const inv = await getInviteBySlug(c.env, c.req.param("slug"));
  if (!inv || !inv.paid) return new Response(page.body, page);
  const d = parseData(inv);
  const occ = getOccasion(d.occasion);
  const title = `${displayTitle(d)} · ${occ.label}`;
  const when = d.date ? new Intl.DateTimeFormat(d.locale, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${d.date}T12:00:00Z`)) : "";
  const desc = [when, d.venueName].filter(Boolean).join(" · ") + ". You're invited! Tap to open.";
  const image = d.shareImage || d.gallery.photos[0];
  const url = `${c.env.APP_URL}/i/${inv.slug}`;
  const tags = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(c.env.APP_NAME)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="noindex">`,
    `<meta name="theme-color" content="${esc(d.palette.background)}">`,
    image ? `<meta property="og:image" content="${esc(c.env.APP_URL + image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(c.env.APP_URL + image)}">` : `<meta name="twitter:card" content="summary">`,
  ].join("");
  return new HTMLRewriter()
    .on("title", { element: (e) => void e.setInnerContent(title) })
    .on('link[rel="icon"]', { element: (e) => void e.setAttribute("href", `/i/${inv.slug}/logo.svg`).setAttribute("type", "image/svg+xml") })
    .on("head", { element: (e) => void e.append(tags, { html: true }) })
    .transform(new Response(page.body, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }));
});

/** The invite's personalised logo as its browser-tab icon (paid invites only; others get the site icon). */
app.get("/i/:slug/logo.svg", async (c) => {
  const inv = await c.env.DB.prepare("SELECT * FROM invites WHERE slug = ?").bind(c.req.param("slug")).first<InviteRow>();
  if (!inv || !inv.paid) return c.redirect("/favicon.svg", 302);
  const d = parseData(inv);
  const style = d.logo?.style && d.logo.style !== "auto" && d.logo.style !== "text" ? d.logo.style : "botanical";
  const svg = logoSvg({ ...logoParts(d), style, ink: d.palette.primary, accent: d.palette.accent, bg: d.palette.surface, heading: `"${d.headingFont}", Georgia, serif`, script: "cursive", font: `"${d.logo?.font || "Playfair Display"}", Didot, Georgia, serif`, background: true, uid: "fav" });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
});

app.all("/api/*", (c) => err(c, "Not found", 404));

export default app;
