// "Personalize It for Me": customer requests, private files and the team's management routes.
import type { Context, Hono } from "hono";
import { MAX_AUDIO_BYTES, sniffAudio } from "../shared/audio";
import { newId, now, type Env } from "./env";
import { getUid } from "./session";
import { mailReady, queueMail, retryMail, unsentCount } from "./mail";
import {
  cleanDetails, validateDetails, isStatus, statusLabel,
  DAY_MS, FILE_TYPES, MAX_FILE_BYTES, MAX_FILES, TURNAROUND_DAYS,
  type CustomDetails, type RequestEvent, type RequestFile, type RequestSummary, type StatusId,
} from "../shared/custom";

type C = Context<{ Bindings: Env }>;
type Limited = (c: C, bucket: string, limit: number) => boolean;
type User = { id: string; email: string };
type Row = {
  id: string; code: string; user_id: string; status: StatusId; name: string; email: string; event_type: string; template: string;
  details: string; assignee: string; invite_url: string; created_at: number; updated_at: number; due_at: number; delivered_at: number | null; event_name?: string;
};

const CHUNK = 900_000;
const MAX_OPEN_REQUESTS = 5;
/** Ceiling on what one account can store, so nobody can fill the database. */
const MAX_USER_BYTES = 60 * 1024 * 1024;
/** Previews stay with the team until the design is put up for review. */
const PREVIEW_VISIBLE = ["ready_for_review", "revision_requested", "completed", "delivered"];
const fail = (c: C, message: string, status = 400) => c.json({ error: message }, status as 400);

export const isAdminEmail = (env: Env, email: string): boolean =>
  (env.ADMIN_EMAILS || "").toLowerCase().split(/[,\s]+/).filter(Boolean).includes(email.toLowerCase());

async function currentUser(c: C): Promise<User | null> {
  const uid = await getUid(c);
  return uid ? c.env.DB.prepare("SELECT id, email FROM users WHERE id = ?").bind(uid).first<User>() : null;
}

const summary = (r: Row): RequestSummary => ({
  id: r.id, code: r.code, status: r.status, name: r.name, email: r.email, eventType: r.event_type, template: r.template,
  assignee: r.assignee, createdAt: r.created_at, dueAt: r.due_at, deliveredAt: r.delivered_at,
  eventName: r.event_name ?? (JSON.parse(r.details) as CustomDetails).eventName,
});
/** For anything a customer receives: team-only fields removed. */
const publicSummary = (r: Row): RequestSummary => ({ ...summary(r), assignee: "" });

async function full(env: Env, r: Row, team: boolean) {
  const [files, events] = await env.DB.batch([
    env.DB.prepare("SELECT id, kind, name, mime, size, created_at AS createdAt FROM custom_files WHERE request_id = ? ORDER BY created_at").bind(r.id),
    env.DB.prepare(`SELECT id, actor, kind, body, created_at AS createdAt FROM custom_events WHERE request_id = ? ${team ? "" : "AND kind != 'note'"} ORDER BY created_at, rowid`).bind(r.id),
  ]);
  const base = summary(r);
  return {
    ...base,
    assignee: team ? base.assignee : "",
    updatedAt: r.updated_at,
    details: JSON.parse(r.details) as CustomDetails,
    inviteUrl: r.invite_url,
    files: (files.results as unknown as RequestFile[]).filter((f) => team || f.kind !== "preview" || PREVIEW_VISIBLE.includes(r.status)),
    events: events.results as unknown as RequestEvent[],
  };
}

const eventStmt = (env: Env, requestId: string, actor: RequestEvent["actor"], kind: RequestEvent["kind"], body: string) =>
  env.DB.prepare("INSERT INTO custom_events (id, request_id, actor, kind, body, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(newId(), requestId, actor, kind, body, now());

/** Mail is best-effort: a saved request must never be reported as failed because an email could not be queued. */
function notify(c: C, to: string, subject: string, body: string) {
  c.executionCtx.waitUntil(queueMail(c.env, { to, subject, body }).catch((e) => console.error("Could not queue email", e)));
}
const teamEmail = (env: Env) => env.TEAM_EMAIL || env.SUPPORT_EMAIL;

/** The file's real type, judged by its first bytes rather than what the browser claims. */
function sniff(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  if (String.fromCharCode(...b.slice(0, 5)) === "%PDF-") return "application/pdf";
  return sniffAudio(b);
}

async function readUpload(c: C): Promise<{ bytes: Uint8Array; mime: string; name: string } | Response> {
  const length = Number(c.req.header("content-length"));
  if (!length) return fail(c, "Upload size is missing", 411);
  if (length > MAX_AUDIO_BYTES + 100_000) return fail(c, "Files must be 5 MB or smaller, songs 12 MB", 413);
  const file = (await c.req.formData().catch(() => null))?.get("file") as unknown;
  if (!(file instanceof File)) return fail(c, "No file received");
  if (file.size > MAX_AUDIO_BYTES) return fail(c, "Files must be 5 MB or smaller, songs 12 MB", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniff(bytes);
  const song = !!mime?.startsWith("audio/");
  if (!mime || (!song && !FILE_TYPES.includes(mime))) return fail(c, "Please upload a JPG, PNG, WebP or PDF file, or an MP3 or M4A song");
  if (!song && file.size > MAX_FILE_BYTES) return fail(c, "Each file must be 5 MB or smaller", 413);
  return { bytes, mime, name: (file.name || "file").replace(/[\\/"\r\n]/g, "").slice(-100) || "file" };
}

async function saveFile(env: Env, userId: string, requestId: string | null, kind: RequestFile["kind"], up: { bytes: Uint8Array; mime: string; name: string }): Promise<RequestFile> {
  const file: RequestFile = { id: newId(), kind, name: up.name, mime: up.mime, size: up.bytes.length, createdAt: now() };
  const stmts = [
    env.DB.prepare("INSERT INTO custom_files (id, request_id, user_id, kind, name, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(file.id, requestId, userId, kind, file.name, file.mime, file.size, file.createdAt),
  ];
  for (let i = 0, seq = 0; i < up.bytes.length; i += CHUNK, seq++)
    stmts.push(env.DB.prepare("INSERT INTO custom_file_chunks (file_id, seq, data) VALUES (?, ?, ?)").bind(file.id, seq, up.bytes.slice(i, i + CHUNK).buffer));
  await env.DB.batch(stmts);
  return file;
}

const newCode = () => `EI-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;

export function registerCustom(app: Hono<{ Bindings: Env }>, limited: Limited): void {
  /* ---------------- Files ---------------- */

  app.post("/api/custom/files", async (c) => {
    const user = await currentUser(c);
    if (!user) return fail(c, "Please sign in", 401);
    if (limited(c, "custom-file", 40)) return fail(c, "Too many uploads, try again in a few minutes", 429);
    const requestId = c.req.query("request") || null;
    if (requestId) {
      const own = await c.env.DB.prepare("SELECT id FROM custom_requests WHERE id = ? AND user_id = ?").bind(requestId, user.id).first();
      if (!own) return fail(c, "Not found", 404);
    }
    const where = requestId ? "request_id = ?" : "request_id IS NULL AND user_id = ?";
    const count = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM custom_files WHERE ${where} AND kind = 'reference'`).bind(requestId ?? user.id).first<{ n: number }>();
    if ((count?.n ?? 0) >= (requestId ? MAX_FILES * 2 : MAX_FILES)) return fail(c, `You can attach up to ${MAX_FILES} files`, 429);
    const up = await readUpload(c);
    if (up instanceof Response) return up;
    const used = await c.env.DB.prepare("SELECT COALESCE(SUM(size), 0) AS n FROM custom_files WHERE user_id = ? AND kind = 'reference'").bind(user.id).first<{ n: number }>();
    if ((used?.n ?? 0) + up.bytes.length > MAX_USER_BYTES) return fail(c, "You have reached the upload limit. Please remove a file or write to us.", 429);
    const file = await saveFile(c.env, user.id, requestId, "reference", up);
    if (requestId) await eventStmt(c.env, requestId, "customer", "message", `Added a file: ${file.name}`).run();
    return c.json({ file });
  });

  // Unsubmitted attachments, so a reloaded draft can show them again.
  app.get("/api/custom/files", async (c) => {
    const user = await currentUser(c);
    if (!user) return fail(c, "Please sign in", 401);
    const { results } = await c.env.DB.prepare("SELECT id, kind, name, mime, size, created_at AS createdAt FROM custom_files WHERE user_id = ? AND request_id IS NULL ORDER BY created_at").bind(user.id).all();
    return c.json({ files: results });
  });

  app.delete("/api/custom/files/:id", async (c) => {
    const user = await currentUser(c);
    if (!user) return fail(c, "Please sign in", 401);
    const own = await c.env.DB.prepare("SELECT id FROM custom_files WHERE id = ? AND user_id = ? AND request_id IS NULL").bind(c.req.param("id"), user.id).first();
    if (!own) return fail(c, "Not found", 404);
    await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM custom_file_chunks WHERE file_id = ?").bind(c.req.param("id")),
      c.env.DB.prepare("DELETE FROM custom_files WHERE id = ?").bind(c.req.param("id")),
    ]);
    return c.json({ ok: true });
  });

  app.get("/api/custom/files/:id", async (c) => {
    const user = await currentUser(c);
    if (!user) return fail(c, "Please sign in", 401);
    const f = await c.env.DB.prepare(
      "SELECT f.name, f.mime, f.user_id, f.kind, r.status, r.user_id AS customer FROM custom_files f LEFT JOIN custom_requests r ON r.id = f.request_id WHERE f.id = ?",
    ).bind(c.req.param("id")).first<{ name: string; mime: string; user_id: string; kind: string; status: string | null; customer: string | null }>();
    const team = isAdminEmail(c.env, user.email);
    const mine = !!f && (f.kind === "preview" ? f.customer === user.id && PREVIEW_VISIBLE.includes(f.status ?? "") : f.user_id === user.id || f.customer === user.id);
    if (!f || !(team || mine)) return fail(c, "Not found", 404);
    // one chunk at a time keeps memory flat for larger files
    const fileId = c.req.param("id");
    let seq = 0;
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const row = await c.env.DB.prepare("SELECT data FROM custom_file_chunks WHERE file_id = ? AND seq = ?").bind(fileId, seq++).first<{ data: ArrayBuffer | number[] }>();
        if (row) controller.enqueue(new Uint8Array(row.data));
        else controller.close();
      },
    });
    const disposition = f.mime.startsWith("image/") ? "inline" : "attachment";
    return new Response(body, {
      headers: {
        "Content-Type": f.mime,
        "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });

  /* ---------------- Customer requests ---------------- */

  app.post("/api/custom/requests", async (c) => {
    const user = await currentUser(c);
    if (!user) return fail(c, "Please sign in", 401);
    if (limited(c, "custom-submit", 8)) return fail(c, "Too many requests, try again in a few minutes", 429);
    const body = (await c.req.json().catch(() => ({}))) as { idempotencyKey?: unknown; details?: unknown; fileIds?: unknown; acknowledged?: unknown };
    const key = typeof body.idempotencyKey === "string" ? body.idempotencyKey.slice(0, 64) : "";
    if (!key) return fail(c, "Missing submission key");
    const existing = () => c.env.DB.prepare("SELECT * FROM custom_requests WHERE user_id = ? AND idempotency_key = ?").bind(user.id, key).first<Row>();
    const already = await existing();
    if (already) return c.json({ request: publicSummary(already) });
    if (body.acknowledged !== true) return fail(c, "Please confirm the delivery acknowledgement");
    const details = cleanDetails(body.details);
    const errors = validateDetails(details);
    if (Object.keys(errors).length) return c.json({ error: Object.values(errors)[0], fields: errors }, 400);
    const open = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM custom_requests WHERE user_id = ? AND status NOT IN ('completed','delivered')").bind(user.id).first<{ n: number }>();
    if ((open?.n ?? 0) >= MAX_OPEN_REQUESTS) return fail(c, "You already have several open requests. Please write to us instead.", 429);
    const fileIds = Array.isArray(body.fileIds) ? body.fileIds.slice(0, MAX_FILES).map(String) : [];
    // A design the customer already started is copied only from their own account, and only when they asked.
    const source = typeof (body.details as { sourceInviteId?: unknown })?.sourceInviteId === "string" ? (body.details as { sourceInviteId: string }).sourceInviteId : "";
    const draft = source ? await c.env.DB.prepare("SELECT slug, template, data FROM invites WHERE id = ? AND user_id = ?").bind(source, user.id).first<{ slug: string; template: string; data: string }>() : null;
    const stored = draft ? { ...details, sourceInvite: { id: source, slug: draft.slug, template: draft.template, data: JSON.parse(draft.data) as unknown } } : details;

    const id = newId();
    const t = now();
    const due = t + TURNAROUND_DAYS * DAY_MS;
    const code = newCode();
    try {
      await c.env.DB.batch([
        c.env.DB.prepare(
          "INSERT INTO custom_requests (id, code, user_id, idempotency_key, name, email, event_type, template, details, created_at, updated_at, due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).bind(id, code, user.id, key, details.name, details.email, details.eventType, details.template, JSON.stringify(stored), t, t, due),
        eventStmt(c.env, id, "system", "status", statusLabel("received")),
        ...fileIds.map((f) => c.env.DB.prepare("UPDATE custom_files SET request_id = ? WHERE id = ? AND user_id = ? AND request_id IS NULL").bind(id, f, user.id)),
      ]);
    } catch (e) {
      const raced = await existing();
      if (raced) return c.json({ request: publicSummary(raced) });
      throw e;
    }
    const dueText = new Date(due).toDateString();
    // to the signed-in account only, so the form can never be used to mail a stranger
    notify(c, user.email, `Your design request ${code}`, `Hello ${details.name},\n\nThank you. We have your request ${code} for "${details.eventName}". Expected delivery of your digital invitation: ${dueText}.\n\nWe will confirm the quotation with you before any design charge. Track it here: ${c.env.APP_URL}/my-designs/${id}`);
    notify(c, teamEmail(c.env), `New design request ${code}`, `${details.name} (${details.email}) asked for a design: "${details.eventName}". Due ${dueText}.\n${c.env.APP_URL}/admin/custom-designs/${id}`);
    const row = await existing();
    return c.json({ request: publicSummary(row!) });
  });

  app.get("/api/custom/requests", async (c) => {
    const user = await currentUser(c);
    if (!user) return fail(c, "Please sign in", 401);
    const { results } = await c.env.DB.prepare("SELECT * FROM custom_requests WHERE user_id = ? ORDER BY created_at DESC").bind(user.id).all<Row>();
    return c.json({ requests: results.map(publicSummary) });
  });

  const ownRequest = async (c: C) => {
    const user = await currentUser(c);
    if (!user) return { error: fail(c, "Please sign in", 401) } as const;
    const row = await c.env.DB.prepare("SELECT * FROM custom_requests WHERE id = ? AND user_id = ?").bind(c.req.param("id"), user.id).first<Row>();
    return row ? ({ row } as const) : ({ error: fail(c, "Not found", 404) } as const);
  };

  app.get("/api/custom/requests/:id", async (c) => {
    const o = await ownRequest(c);
    if ("error" in o) return o.error;
    return c.json({ request: await full(c.env, o.row, false) });
  });

  app.post("/api/custom/requests/:id/respond", async (c) => {
    const o = await ownRequest(c);
    if ("error" in o) return o.error;
    if (limited(c, "custom-message", 20)) return fail(c, "Too many messages, try again in a few minutes", 429);
    const body = (await c.req.json().catch(() => ({}))) as { action?: string; message?: string };
    const message = String(body.message ?? "").trim().slice(0, 2000);
    const { row } = o;
    let status: StatusId = row.status;
    if (body.action === "approve" || body.action === "revise") {
      if (row.status !== "ready_for_review") return fail(c, "This design is not waiting for your review", 409);
      if (body.action === "revise" && !message) return fail(c, "Tell us what you would like changed");
      status = body.action === "approve" ? "completed" : "revision_requested";
    } else {
      if (!message) return fail(c, "Write a message first");
      if (row.status === "awaiting_input") status = "under_review";
    }
    const saved = await c.env.DB.prepare("UPDATE custom_requests SET status = ?, updated_at = ? WHERE id = ? AND updated_at = ?").bind(status, now(), row.id, row.updated_at).run();
    if (!saved.meta.changes) return fail(c, "This request just changed. Please reload and try again.", 409);
    const stmts = [];
    if (message) stmts.push(eventStmt(c.env, row.id, "customer", "message", message));
    if (status !== row.status) stmts.push(eventStmt(c.env, row.id, "customer", "status", statusLabel(status)));
    if (stmts.length) await c.env.DB.batch(stmts);
    notify(c, teamEmail(c.env), `${row.code}: customer replied`, `${row.name} updated ${row.code} (${statusLabel(status)}).\n\n${message}\n\n${c.env.APP_URL}/admin/custom-designs/${row.id}`);
    const fresh = await c.env.DB.prepare("SELECT * FROM custom_requests WHERE id = ?").bind(row.id).first<Row>();
    return c.json({ request: await full(c.env, fresh!, false) });
  });

  /* ---------------- Team ---------------- */

  const admin = async (c: C) => {
    const user = await currentUser(c);
    if (!user) return { error: fail(c, "Please sign in", 401) } as const;
    return isAdminEmail(c.env, user.email) ? ({ user } as const) : ({ error: fail(c, "Not found", 404) } as const);
  };
  const byId = (c: C) => c.env.DB.prepare("SELECT * FROM custom_requests WHERE id = ?").bind(c.req.param("id")).first<Row>();

  app.get("/api/admin/custom", async (c) => {
    const a = await admin(c);
    if ("error" in a) return a.error;
    const t = now();
    const open = "status NOT IN ('completed','delivered')";
    const soon = `${open} AND due_at >= ${t} AND due_at <= ${t + 2 * DAY_MS}`;
    const overdue = `${open} AND due_at < ${t}`;
    const q = (c.req.query("q") || "").trim().toLowerCase().slice(0, 80);
    const status = c.req.query("status") || "";
    const due = c.req.query("due") || "";
    const where: string[] = [];
    const binds: string[] = [];
    if (q) { where.push("instr(lower(code || ' ' || name || ' ' || email), ?) > 0"); binds.push(q); }
    if (status) { where.push("status = ?"); binds.push(status); }
    if (due === "soon") where.push(soon);
    if (due === "overdue") where.push(overdue);
    const { results } = await c.env.DB.prepare(
      `SELECT id, code, status, name, email, event_type, template, assignee, created_at, due_at, delivered_at, json_extract(details, '$.eventName') AS event_name
       FROM custom_requests ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY NOT (${open}), due_at LIMIT 200`,
    ).bind(...binds).all<Row>();
    const counts = await c.env.DB.prepare(
      `SELECT COALESCE(SUM(status = 'received'), 0) AS new,
        COALESCE(SUM(status IN ('under_review','in_progress','revision_requested','ready_for_review')), 0) AS inProgress,
        COALESCE(SUM(status = 'awaiting_input'), 0) AS awaiting,
        COALESCE(SUM(${soon}), 0) AS dueSoon, COALESCE(SUM(${overdue}), 0) AS overdue,
        COALESCE(SUM(NOT (${open})), 0) AS completed FROM custom_requests`,
    ).first();
    return c.json({ requests: results.map(summary), counts, mail: { configured: mailReady(c.env), unsent: await unsentCount(c.env) } });
  });

  app.get("/api/admin/custom/:id", async (c) => {
    const a = await admin(c);
    if ("error" in a) return a.error;
    const row = await byId(c);
    return row ? c.json({ request: await full(c.env, row, true) }) : fail(c, "Not found", 404);
  });

  app.patch("/api/admin/custom/:id", async (c) => {
    const a = await admin(c);
    if ("error" in a) return a.error;
    const row = await byId(c);
    if (!row) return fail(c, "Not found", 404);
    const body = (await c.req.json().catch(() => ({}))) as { status?: string; assignee?: string; inviteUrl?: string; message?: string; note?: string; updatedAt?: number };
    const stale = () => fail(c, "This request changed since you opened it. Reload the page, then save again.", 409);
    if (body.updatedAt !== row.updated_at) return stale();
    const message = String(body.message ?? "").trim().slice(0, 2000);
    const note = String(body.note ?? "").trim().slice(0, 2000);
    const assignee = body.assignee === undefined ? row.assignee : String(body.assignee).trim().slice(0, 80);
    const inviteUrl = body.inviteUrl === undefined ? row.invite_url : String(body.inviteUrl).trim().slice(0, 400);
    if (inviteUrl && !/^(\/i\/|https:\/\/)/.test(inviteUrl)) return fail(c, "The invitation link must start with /i/ or https://");
    if (body.status !== undefined && !isStatus(body.status)) return fail(c, "Unknown status");
    const status = (body.status as StatusId | undefined) ?? row.status;
    const changed = status !== row.status;
    if (changed && status === "delivered" && !inviteUrl) return fail(c, "Add the finished invitation link before delivering");
    if (changed && status === "ready_for_review" && !inviteUrl) {
      const preview = await c.env.DB.prepare("SELECT id FROM custom_files WHERE request_id = ? AND kind = 'preview'").bind(row.id).first();
      if (!preview) return fail(c, "Add a preview file or invitation link first");
    }
    const delivered = changed && status === "delivered" ? now() : row.delivered_at;
    const saved = await c.env.DB.prepare("UPDATE custom_requests SET status = ?, assignee = ?, invite_url = ?, delivered_at = ?, updated_at = ? WHERE id = ? AND updated_at = ?")
      .bind(status, assignee, inviteUrl, delivered, now(), row.id, row.updated_at).run();
    if (!saved.meta.changes) return stale();
    const stmts = [];
    if (note) stmts.push(eventStmt(c.env, row.id, "team", "note", note));
    if (message) stmts.push(eventStmt(c.env, row.id, "team", "message", message));
    if (changed) stmts.push(eventStmt(c.env, row.id, "team", "status", statusLabel(status)));
    if (stmts.length) await c.env.DB.batch(stmts);
    const account = await c.env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(row.user_id).first<{ email: string }>();
    if (account && (message || changed))
      notify(c, account.email, `${row.code}: ${statusLabel(status)}`, `Hello ${row.name},\n\nYour design request ${row.code} is now: ${statusLabel(status)}.\n${message ? `\n${message}\n` : ""}\nSee it here: ${c.env.APP_URL}/my-designs/${row.id}`);
    return c.json({ request: await full(c.env, (await byId(c))!, true) });
  });

  app.post("/api/admin/custom/:id/preview", async (c) => {
    const a = await admin(c);
    if ("error" in a) return a.error;
    const row = await byId(c);
    if (!row) return fail(c, "Not found", 404);
    const up = await readUpload(c);
    if (up instanceof Response) return up;
    const file = await saveFile(c.env, a.user.id, row.id, "preview", up);
    return c.json({ file, request: await full(c.env, row, true) });
  });

  app.post("/api/admin/mail/retry", async (c) => {
    const a = await admin(c);
    if ("error" in a) return a.error;
    return c.json({ attempted: await retryMail(c.env), unsent: await unsentCount(c.env) });
  });
}
