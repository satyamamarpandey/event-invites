// Access rules, ownership, payments confirmation, validation, dashboard totals and the custom design service.
import { createHmac } from "node:crypto";
import { start } from "./harness.mjs";

const HOOK = "whsec_test", KEY = "rzp_secret_test";
const h = await start({ name: "api", port: 8798, extra: { DEV_BYPASS_PAYMENT: "false", RAZORPAY_KEY_ID: "rzp_test_dummy", RAZORPAY_KEY_SECRET: KEY, RAZORPAY_WEBHOOK_SECRET: HOOK, ADMIN_EMAILS: "admin@test.local", SUPPORT_EMAIL: "support@test.local" } });
const { call, check, sql } = h;
const sign = (key, text) => createHmac("sha256", key).update(text).digest("hex");

try {
  const data = { occasion: "wedding", name1: "Kabir", name2: "Ananya", events: [{ id: "e1", name: "Haldi" }, { id: "e2", name: "Mehendi" }, { id: "e3", name: "Sangeet" }, { id: "e4", name: "Wedding" }, { id: "e5", name: "Reception" }] };
  const made = await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data } });
  const { id, slug } = made.json.invite;
  const get = async () => (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite;
  const paidNow = async () => (await get()).paid;

  /* ---- sessions and ownership ---- */
  for (const [m, u] of [["GET", "/api/invites"], ["POST", "/api/invites"], ["GET", `/api/invites/${id}`], ["PATCH", `/api/invites/${id}`], ["DELETE", `/api/invites/${id}`], ["GET", `/api/invites/${id}/responses`], ["GET", `/api/invites/${id}/rsvps.csv`], ["POST", "/api/checkout"], ["GET", "/api/custom/requests"], ["GET", "/api/admin/custom"]]) {
    const r = await call(u, { method: m, body: m === "GET" ? undefined : {} });
    check("Auth", `signed out refused: ${m} ${u.replace(id, ":id")}`, [401, 403, 404].includes(r.status), r.status);
  }
  check("Auth", "expired session refused", (await call("/api/invites", { cookie: h.session("host1", -60) })).status === 401);
  check("Auth", "forged session refused", (await call("/api/invites", { cookie: h.session("host1", 3600, "wrong") })).status === 401);
  check("Auth", "logout clears the cookie", /sid=;/.test((await call("/api/auth/logout", { method: "POST", uid: "host1" })).headers.get("set-cookie") || ""));
  check("Auth", "cross-site write refused", (await call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body: {}, headers: { origin: "https://evil.example" } })).status === 403);
  check("Auth", "Clerk endpoint closed when not configured", (await call("/api/auth/clerk", { method: "POST" })).status === 503);
  const oauth = await call("/api/auth/google?next=//evil.example");
  check("Auth", "Google sign-in redirect is built and ignores an outside return address", oauth.status === 302 && oauth.location.startsWith("https://accounts.google.com") && !decodeURIComponent(oauth.headers.get("set-cookie") || "").includes("evil.example"), oauth.status);
  for (const [m, u, body] of [["GET", `/api/invites/${id}`], ["PATCH", `/api/invites/${id}`, { data: { ...data, name1: "Stolen" } }], ["DELETE", `/api/invites/${id}`], ["GET", `/api/invites/${id}/responses`], ["GET", `/api/invites/${id}/rsvps.csv`], ["POST", "/api/checkout", { inviteId: id }], ["GET", `/api/invites/${id}/slug?value=abc`], ["GET", `/api/invites/${id}/groups`]]) {
    const r = await call(u, { method: m, body, uid: "host2" });
    check("Isolation", `another host refused: ${m} ${u.replace(id, ":id")}`, r.status === 404, r.status);
  }
  check("Isolation", "another host's list is empty", (await call("/api/invites", { uid: "host2" })).json.invites.length === 0);
  check("Isolation", "draft data is not sent to other signed-in users", !(await call(`/api/public/${slug}`, { uid: "host2" })).text.includes("Kabir"));

  /* ---- payment confirmation ---- */
  check("Payment", "nothing is published without a verified payment", !(await paidNow()));
  const pay = (order) => sql(`INSERT INTO payments (id,invite_id,user_id,order_id,amount,currency,created_at) VALUES ('p_${order}','${id}','host1','${order}',19900,'INR',0)`);
  pay("order_a");
  const verify = (order, payment, signature) => call("/api/checkout/verify", { method: "POST", uid: "host1", body: { razorpay_order_id: order, razorpay_payment_id: payment, razorpay_signature: signature } });
  check("Payment", "wrong signature refused", (await verify("order_a", "pay_1", "bad")).status === 400 && !(await paidNow()));
  check("Payment", "unknown order refused", (await verify("order_zz", "pay_1", sign(KEY, "order_zz|pay_1"))).status === 404);
  const hook = (event, order, signature) => {
    const raw = JSON.stringify({ event, payload: { payment: { entity: { order_id: order, id: "pay_h" } } } });
    return call("/api/webhooks/razorpay", { method: "POST", raw, headers: { "x-razorpay-signature": signature ?? sign(HOOK, raw), "Content-Type": "application/json" } });
  };
  check("Payment", "unsigned provider notice refused", (await hook("payment.captured", "order_a", "bad")).status === 400 && !(await paidNow()));
  await hook("payment.failed", "order_a");
  check("Payment", "failed payment keeps the draft and its content", !(await paidNow()) && (await get()).data.name1 === "Kabir");
  pay("order_b");
  check("Payment", "signed confirmation publishes", (await verify("order_b", "pay_2", sign(KEY, "order_b|pay_2"))).status === 200 && (await paidNow()));
  const twice = await Promise.all([verify("order_b", "pay_2", sign(KEY, "order_b|pay_2")), hook("payment.captured", "order_b"), hook("order.paid", "order_b")]);
  check("Payment", "repeated confirmations are harmless", twice.every((r) => r.status === 200) && (await paidNow()), twice.map((r) => r.status));
  check("Payment", "a paid invitation is never charged again", (await call("/api/checkout", { method: "POST", uid: "host1", body: { inviteId: id, currency: "INR" } })).json.alreadyPaid === true);
  check("Payment", "paid invitation stays editable", (await call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body: { data: { ...(await get()).data, name1: "Kabir" } } })).status === 200);
  const csp = await call("/api/me", { headers: { "cf-ipcountry": "IN" } });
  check("Payment", "currency follows the visitor country", csp.json.currency === (csp.json.country === "IN" ? "INR" : "USD"), JSON.stringify([csp.json.country, csp.json.currency]));

  /* ---- uploads ---- */
  const upload = (url, file, name, type, uid) => { const form = new FormData(); form.set("file", new Blob([file], { type }), name); return call(url, { method: "POST", form, uid }); };
  const song = `/api/invites/${id}/upload?kind=music`, photo = `/api/invites/${id}/upload?kind=gallery`;
  check("Uploads", "text renamed to .mp3 refused", (await upload(song, "hello there, not a song", "a.mp3", "audio/mpeg", "host1")).status === 400);
  check("Uploads", "song over 12 MB refused", (await upload(song, new Uint8Array(12 * 1024 * 1024 + 1), "a.mp3", "audio/mpeg", "host1")).status === 413);
  const atLimit = new Uint8Array(12 * 1024 * 1024); atLimit.set([0x49, 0x44, 0x33]);
  check("Uploads", "song of exactly 12 MB passes the size rule (then asks for Drive)", (await upload(song, atLimit, "a.mp3", "audio/mpeg", "host1")).json.code === "DRIVE_NOT_CONNECTED");
  const m4a = new Uint8Array(64); m4a.set([0, 0, 0, 32, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);
  check("Uploads", "M4A accepted by type check (then asks for Drive)", (await upload(song, m4a, "a.m4a", "audio/mp4", "host1")).json.code === "DRIVE_NOT_CONNECTED");
  check("Uploads", "non-image photo refused", (await upload(photo, "<svg/>", "a.svg", "image/svg+xml", "host1")).status === 400);
  check("Uploads", "photo over 10 MB refused", (await upload(photo, new Uint8Array(10 * 1024 * 1024 + 1), "a.jpg", "image/jpeg", "host1")).status === 413);
  check("Uploads", "guest album refuses non-images", (await upload(`/api/public/${slug}/album`, "x", "a.exe", "application/octet-stream")).status === 400);
  const noDrive = await upload(`/api/public/${slug}/album`, new Uint8Array(20), "a.jpg", "image/jpeg");
  check("Uploads", "guest album explains a missing Drive connection", noDrive.status === 409 && !/stack|at /.test(noDrive.text), noDrive.text);
  check("Uploads", "unknown media is not found", (await call("/media/nope")).status === 404);

  /* ---- guests: wishes, moderation, replies and totals ---- */
  const guest = (path, body, ip) => call(`/api/public/${slug}/${path}`, { method: "POST", body, ip });
  const long = "बहुत बधाई! 🎉 ".repeat(120);
  const wish = await guest("wishes", { name: "Zoë प्रियंका", message: long }, "2.2.2.2");
  check("Wishes", "long international wish stored and trimmed to the limit", wish.status === 200 && wish.json.wish.message.length === Math.min(long.trim().length, 1000), wish.status);
  check("Wishes", "empty wish refused", (await guest("wishes", { name: " ", message: "" }, "2.2.2.3")).status === 400);
  const moderate = (action) => call(`/api/invites/${id}/moderate`, { method: "POST", uid: "host1", body: { type: "wish", itemId: wish.json.wish.id, action } });
  const visible = async () => (await call(`/api/public/${slug}?seen=1`)).json.wishes.some((w) => w.id === wish.json.wish.id);
  await moderate("hide");
  check("Wishes", "host can hide a wish", !(await visible()));
  await moderate("show");
  check("Wishes", "host can show it again", await visible());
  check("RSVP", "reply without a name refused", (await guest("rsvp", { name: "  " }, "3.3.3.3")).status === 400);
  const limit = [];
  for (let i = 0; i < 62; i++) limit.push((await guest("rsvp", { name: "" }, "9.9.9.9")).status);
  check("RSVP", "one network is limited after 60 tries in 10 minutes", limit[59] === 400 && limit[60] === 429, limit.slice(58).join());

  await guest("rsvp", { name: "Family A", attending: true, guests: 4, events: ["Haldi", "Wedding"], dietary: "vegan", note: "=HYPERLINK(1)", guestKey: "fam" }, "4.4.4.4");
  await guest("rsvp", { name: "Family A", attending: true, guests: 6, events: ["Wedding", "Reception"], guestKey: "fam" }, "4.4.4.4");
  await guest("rsvp", { name: "Friend B", attending: false, guests: 3, guestKey: "b" }, "4.4.4.5");
  await guest("rsvp", { name: "Friend C", attending: true, guests: 999, events: ["Sangeet"], note: "=1+1", guestKey: "c" }, "4.4.4.6");
  const res = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json;
  const yes = res.rsvps.filter((r) => r.attending);
  check("RSVP", "a changed reply replaces the earlier one", res.rsvps.length === 3, res.rsvps.length);
  check("RSVP", "guest count capped at 50, events kept", yes.find((r) => r.name === "Friend C").guests === 50 && yes.find((r) => r.name === "Family A").events.join() === "Wedding,Reception");
  const csv = await call(`/api/invites/${id}/rsvps.csv`, { uid: "host1" });
  check("Export", "CSV has every reply and neutralises formulas", csv.text.trim().split("\r\n").length === 4 && csv.text.includes("\"'=1+1\"") && /attachment/.test(csv.headers.get("content-disposition")), csv.text.slice(0, 120));
  const list = (await call("/api/invites", { uid: "host1" })).json.invites[0];
  check("Dashboard", "card totals match stored rows", list.rsvpCount === 3 && list.wishCount === 1 && list.photoCount === 0, JSON.stringify([list.rsvpCount, list.wishCount, list.photoCount]));
  const views = list.views;
  await call(`/api/public/${slug}`);
  await call(`/api/public/${slug}?seen=1`);
  await call(`/api/public/${slug}`, { uid: "host1" });
  await call(`/i/${slug}`, { headers: { "user-agent": "facebookexternalhit/1.1" } });
  await new Promise((r) => setTimeout(r, 800));
  check("Dashboard", "views: refreshes, the owner and link crawlers are not counted", (await call("/api/invites", { uid: "host1" })).json.invites[0].views === views + 1);
  check("Dashboard", "crawlers create no replies", (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps.length === 3);

  /* ---- selected-event groups ---- */
  for (const [name, events] of [["Haldi only", ["e1"]], ["Ring and dinner", ["e2", "e3"]], ["Wedding", ["e4", "e5"]], ["All", ["e1", "e2", "e3", "e4", "e5"]]]) {
    const g = (await call(`/api/invites/${id}/groups`, { method: "POST", uid: "host1", body: { name, events } })).json.groups.at(-1);
    const sent = (await call(`/api/public/${g.token}`)).json.invite.data.events.map((e) => e.id);
    check("Groups", `${name}: exactly its functions are sent`, sent.join() === events.join(), sent.join());
  }
  const groups = (await call(`/api/invites/${id}/groups`, { uid: "host1" })).json.groups;
  await call(`/api/invites/${id}/groups/${groups[0].token}`, { method: "DELETE", uid: "host1" });
  check("Groups", "a deleted group link stops working", (await call(`/api/public/${groups[0].token}`)).status === 404);

  /* ---- missing, unpublished, deleted ---- */
  check("Failure", "unknown invitation is a clean 404", (await call("/api/public/does-not-exist")).status === 404);
  const bad = await call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", raw: "{not json" });
  check("Failure", "a broken request gives a plain message, no stack", bad.status >= 400 && !/at |Error:|SyntaxError/.test(bad.text), bad.text);
  check("Failure", "oversized invitation refused", (await call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body: { data: { name1: "a".repeat(500_000) } } })).status === 413);
  const spare = (await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data } })).json.invite;
  check("Links", "same names get different links", spare.slug !== slug, spare.slug);
  check("Links", "names longer than a link are shortened", (await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data: { ...data, name1: "Satyam Adharchandra Pandey ".repeat(4) } } })).json.invite.slug.length <= 60);
  check("Dashboard", "delete removes the invitation", (await call(`/api/invites/${spare.id}`, { method: "DELETE", uid: "host1" })).status === 200 && (await call(`/api/public/${spare.slug}`)).status === 404);

  /* ---- website routes ---- */
  for (const u of ["/", "/templates", "/templates/wedding", "/demo/rajwada", "/custom-design", "/legal/terms", "/legal/privacy", "/legal/refunds", "/contact", "/robots.txt", "/sitemap.xml", "/llms.txt", "/humans.txt", "/.well-known/security.txt", "/site.webmanifest", "/favicon.ico", "/apple-touch-icon.png"]) {
    const r = await call(u);
    check("SEO/routes", `${u} answers 200`, r.status === 200, r.status);
  }
  const home = (await call("/")).text;
  for (const [what, re] of [["title", /<title>[^<]{10,}<\/title>/], ["description", /name="description" content="[^"]{40,}/], ["canonical", /rel="canonical" href="http:\/\/localhost:8798\/?"/], ["og:title", /property="og:title"/], ["og:image", /property="og:image" content="http/], ["favicon", /rel="(shortcut )?icon"/]]) check("SEO/routes", `homepage ${what}`, re.test(home));
  const robots = (await call("/robots.txt")).text, map = (await call("/sitemap.xml")).text;
  check("SEO/routes", "private pages are not offered to search engines", /Disallow: \/i\//.test(robots) && /Disallow: \/(dashboard|edit)/.test(robots) && !/\/(dashboard|edit|i)\//.test(map), robots.slice(0, 200));
  const page = (await call(`/i/${slug}`)).text;
  check("SEO/routes", "invitation is not indexed and its preview names no guest", /name="robots" content="noindex"/.test(page) && !page.includes("Family A"));
  check("SEO/routes", "draft invitation exposes nothing in page source", !(await call(`/i/${(await call("/api/invites", { method: "POST", uid: "host2", body: { template: "rajwada", data: { ...data, name1: "Hidden" } } })).json.invite.slug}`)).text.includes("Hidden"));

  /* ---- custom design service ---- */
  const details = { name: "Asha Rao", email: "asha@test.local", phone: "+91 98765 43210", country: "India", contactMethod: "Email", eventType: "wedding", eventName: "Asha & Dev", names: "Asha & Dev", date: "", unconfirmed: true, language: "English", style: "Royal" };
  const submit = (body, uid = "host1") => call("/api/custom/requests", { method: "POST", uid, body });
  const missing = await submit({ idempotencyKey: "k0", details: {}, acknowledged: true });
  check("Custom design", "missing fields refused", missing.status === 400, missing.status);
  check("Custom design", "bad email refused", (await submit({ idempotencyKey: "k1", details: { ...details, email: "nope" }, acknowledged: true })).status === 400);
  const form = new FormData(); form.set("file", new Blob(["%PDF-1.4 test"], { type: "application/pdf" }), "ref.pdf");
  const file = await call("/api/custom/files", { method: "POST", uid: "host1", form });
  const fileId = file.json.file?.id ?? file.json.id;
  check("Custom design", "reference file accepted", !!fileId, file.text);
  const exe = new FormData(); exe.set("file", new Blob(["MZ"], { type: "application/x-msdownload" }), "a.exe");
  check("Custom design", "disallowed file type refused", (await call("/api/custom/files", { method: "POST", uid: "host1", form: exe })).status === 400);
  const sent = await submit({ idempotencyKey: "k2", details, fileIds: [fileId], acknowledged: true });
  const req = sent.json.request ?? sent.json;
  check("Custom design", "request accepted with a reference number", sent.status === 200 && /EI-/.test(sent.text), sent.text.slice(0, 200));
  const again = await submit({ idempotencyKey: "k2", details, acknowledged: true });
  const mine = (await call("/api/custom/requests", { uid: "host1" })).json.requests;
  check("Custom design", "double submit creates one request", again.status === 200 && mine.length === 1, mine.length);
  check("Custom design", "due date is seven calendar days after submission", mine[0].dueAt - mine[0].createdAt === 7 * 86_400_000, mine[0].dueAt - mine[0].createdAt);
  const rid = mine[0].id;
  check("Custom design", "another customer cannot read it", (await call(`/api/custom/requests/${rid}`, { uid: "host2" })).status === 404);
  check("Custom design", "another customer cannot open the attachment", [403, 404].includes((await call(`/api/custom/files/${fileId}`, { uid: "host2" })).status));
  check("Custom design", "signed-out cannot open the attachment", [401, 403, 404].includes((await call(`/api/custom/files/${fileId}`)).status));
  check("Custom design", "owner and admin can open the attachment", (await call(`/api/custom/files/${fileId}`, { uid: "host1" })).status === 200 && (await call(`/api/custom/files/${fileId}`, { uid: "admin1" })).status === 200);
  check("Custom design", "non-admin refused the admin list", [401, 403, 404].includes((await call("/api/admin/custom", { uid: "host1" })).status));
  const admin = await call("/api/admin/custom", { uid: "admin1" });
  check("Custom design", "admin sees the request", admin.status === 200 && admin.text.includes(mine[0].code ?? "EI-"), admin.status);
  const change = async (body) => call(`/api/admin/custom/${rid}`, { method: "PATCH", uid: "admin1", body: { ...body, updatedAt: (await call(`/api/admin/custom/${rid}`, { uid: "admin1" })).json.request.updatedAt } });
  const assigned = await change({ assignee: "Designer One", note: "internal-only-note" });
  check("Custom design", "admin assigns a designer and adds a note", assigned.status === 200, assigned.text.slice(0, 160));
  check("Custom design", "internal notes are hidden from the customer", !(await call(`/api/custom/requests/${rid}`, { uid: "host1" })).text.includes("internal-only-note"));

  /* ---- the rest of the admin and customer journey ---- */
  check("Custom design", "a stale admin save is refused, not overwritten", (await call(`/api/admin/custom/${rid}`, { method: "PATCH", uid: "admin1", body: { assignee: "X", updatedAt: 1 } })).status === 409);
  const state = async () => (await call(`/api/custom/requests/${rid}`, { uid: "host1" })).json.request.status;
  const statuses = (await import("node:fs")).readFileSync("shared/custom.ts", "utf8").match(/STATUSES = \[[\s\S]*?\]/)[0].match(/id: "[a-z_]+"/g).map((x) => x.slice(5, -1));
  for (const status of ["under_review", "awaiting_input", "in_progress", "ready_for_review"].filter((x) => statuses.includes(x))) {
    const r = await change({ status, message: "Update: " + status, inviteUrl: "/i/" + slug });
    check("Custom design", `admin moves the request to ${status}`, r.status === 200 && (await state()) === status, r.text.slice(0, 160));
  }
  const respond = (body) => call(`/api/custom/requests/${rid}/respond`, { method: "POST", uid: "host1", body });
  if ((await state()) === "ready_for_review") {
    check("Custom design", "revision needs a description", (await respond({ action: "revise" })).status === 400);
    check("Custom design", "customer asks for a revision", (await respond({ action: "revise", message: "Bigger names" })).status === 200 && (await state()) === "revision_requested");
    await change({ status: "ready_for_review", inviteUrl: "/i/" + slug });
    check("Custom design", "customer approves", (await respond({ action: "approve" })).status === 200 && (await state()) === "completed");
  } else check("Custom design", "preview, revision and approval", null);
  check("Custom design", "email stays in the outbox (nothing is sent without a mail provider)", /pending/.test(sql("SELECT status, COUNT(*) FROM email_outbox GROUP BY status")));
} catch (e) {
  check("Run", "suite completed", false, e.stack.split("\n").slice(0, 3).join(" "));
}
await h.finish();
