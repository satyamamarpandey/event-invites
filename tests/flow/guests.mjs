// Guest sessions: one database record per browser session on a live invitation, linked to its RSVP; host-only view.
import { start } from "./harness.mjs";

const h = await start({ name: "guests", port: 8796 });
const { call, check, base, sql, rows } = h;
const KEY = (n) => n.toString(16).padStart(32, "0");
// headless browsers are treated as link-preview crawlers, so guests use a normal desktop browser signature
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const make = async (n1) => (await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data: { occasion: "wedding", name1: n1, name2: "Ananya", timezone: "Asia/Kolkata", events: [{ id: "e1", name: "Haldi" }, { id: "e2", name: "Wedding" }] } } })).json.invite;
  const inv = await make("Kabir"), draft = await make("Draft");
  sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${inv.id}'`);
  const list = async (q = "") => (await call(`/api/invites/${inv.id}/guests${q}`, { uid: "host1" })).json;
  const until = async (fn, ms = 20000) => { const t = Date.now(); for (;;) { const v = await fn(); if (v || Date.now() - t > ms) return v; await wait(400); } };
  const browser = await h.launch();
  let ip = 1;
  const guestPage = async () => h.newPage(browser, { reducedMotion: "reduce", userAgent: UA, extraHTTPHeaders: { "cf-connecting-ip": `10.9.0.${ip++}` } });
  const closeOpener = async (page) => {
    const opener = page.locator(".opener");
    await opener.waitFor({ timeout: 15000 }).catch(() => {});
    await opener.click({ position: { x: 6, y: 6 }, timeout: 3000 }).catch(() => {});
    await opener.waitFor({ state: "detached", timeout: 20000 });
  };
  const acceptAs = async (page, name, { dbl = false } = {}) => {
    const field = page.getByPlaceholder("Enter your name");
    await field.waitFor({ timeout: 30000 });
    await field.fill(name);
    const btn = page.getByRole("button", { name: "Accept Invitation" });
    if (dbl) await btn.dblclick(); else await btn.click();
    await closeOpener(page);
    await page.locator(".guest-greeting strong").waitFor({ timeout: 15000 });
  };
  const keyOf = (page) => page.evaluate((id) => localStorage.getItem(`ei:guest-session:${id}`), inv.id);

  // 1-4: Roshini accepts, one record, visible to the host as awaiting
  const a = await guestPage();
  await a.goto(`${base}/i/${inv.slug}`);
  const note = await a.locator(".welcome-card").textContent({ timeout: 20000 });
  check("Accept", "name screen explains the name is shared and attendance is separate", note.includes("Your name will be shared with the host to personalize your invitation. You can confirm your attendance separately."), note);
  check("Accept", "nothing recorded before the guest submits", (await list()).total === 0);
  await acceptAs(a, "Roshini");
  let g = await until(async () => { const v = await list(); return v.total === 1 && v; });
  check("Accept", "1 guest record after Accept", !!g, JSON.stringify(g));
  check("Accept", "record carries the name and status awaiting", g && g.rows[0].name === "Roshini" && g.rows[0].status === "awaiting");
  check("Accept", "first and last opened times set", g && g.rows[0].firstOpenedAt > 0 && g.rows[0].lastOpenedAt >= g.rows[0].firstOpenedAt);
  check("Dashboard", "summary: 1 guest, 0 responses, 1 awaiting", g && g.summary.guests === 1 && g.summary.responses === 0 && g.summary.awaiting === 1, JSON.stringify(g?.summary));
  const keyA = await keyOf(a);
  check("Privacy", "session key is random 32 hex and not in the URL", /^[a-f0-9]{32}$/.test(keyA || "") && !a.url().includes(keyA), keyA);
  const raw = rows(`SELECT session_hash, open_count FROM guests WHERE invite_id = '${inv.id}'`);
  check("Privacy", "database stores a hash, never the raw session key", raw.length === 1 && raw[0].session_hash !== keyA && raw[0].session_hash.length === 64, JSON.stringify(raw));

  // 5: five refreshes stay one record and one visit
  for (let i = 0; i < 5; i++) { await a.reload(); await a.locator(".opener").waitFor({ timeout: 15000 }); }
  await wait(1500);
  g = await list();
  const visits = rows(`SELECT open_count FROM guests WHERE invite_id = '${inv.id}'`)[0]?.open_count;
  check("Refresh", "5 refreshes keep 1 record", g.total === 1, g.total);
  check("Refresh", "refreshes within 30 minutes are not new visits", visits === 1, visits);

  // 6-7: RSVP from the form, then updated to 3 people
  await closeOpener(a);
  await a.locator(".rsvp-form > button.pill-strong").click();
  await a.locator(".rsvp-done").waitFor({ timeout: 15000 });
  g = await list();
  check("RSVP", "form reply links to the guest: attending", g.total === 1 && g.rows[0].status === "attending" && g.summary.responses === 1, JSON.stringify(g.summary));
  const again = await call(`/api/public/${inv.slug}/rsvp`, { method: "POST", ip: "10.9.1.1", body: { name: "Roshini", attending: true, guests: 3, guestKey: keyA } });
  g = await list();
  check("RSVP", "changing to 3 people updates the same reply", again.status === 200 && g.summary.responses === 1 && g.summary.attending === 1 && g.summary.attendees === 3 && g.rows[0].attendees === 3, JSON.stringify(g.summary));
  check("RSVP", "1 reply row in the database", rows(`SELECT COUNT(*) n FROM rsvps WHERE invite_id = '${inv.id}'`)[0].n === 1);

  // 8: reopening keeps everything
  await a.reload();
  await closeOpener(a);
  g = await list();
  check("Reopen", "reopen keeps 1 record, attending, 3 attendees", g.total === 1 && g.rows[0].status === "attending" && g.summary.attendees === 3 && (await a.locator(".guest-greeting strong").textContent()) === "Roshini");

  // 9: another browser, same name: a different guest
  const b = await guestPage();
  await b.goto(`${base}/i/${inv.slug}`);
  await acceptAs(b, "Roshini");
  g = await until(async () => { const v = await list(); return v.total === 2 && v; });
  check("Same name", "another browser with the same name is an independent record", g && g.rows.filter((r) => r.name === "Roshini").length === 2 && g.summary.awaiting === 1 && g.summary.attending === 1, JSON.stringify(g?.summary));
  check("Same name", "the second Roshini did not inherit the first one's reply", g && g.rows.some((r) => r.name === "Roshini" && r.status === "awaiting"));

  // 10: spelling correction updates the guest and their reply
  await a.getByRole("button", { name: "Edit my name" }).click();
  await acceptAs(a, "Roshni");
  g = await until(async () => { const v = await list(); return v.rows.some((r) => r.name === "Roshni") && v; });
  check("Edit name", "correction renames the same record (no new guest)", g && g.total === 2 && g.rows.find((r) => r.name === "Roshni")?.status === "attending", JSON.stringify(g?.rows?.map((r) => r.name)));
  check("Edit name", "linked reply shows the corrected name", rows(`SELECT name FROM rsvps WHERE invite_id = '${inv.id}'`)[0]?.name === "Roshni");
  check("Edit name", "session key unchanged", (await keyOf(a)) === keyA);

  // 11: open as another guest on the same device
  await a.getByRole("button", { name: "Not you? Open as another guest" }).click();
  await acceptAs(a, "Priya");
  g = await until(async () => { const v = await list(); return v.total === 3 && v; });
  const keyP = await keyOf(a);
  check("Switch guest", "new guest record, previous guest keeps their reply", g && g.rows.find((r) => r.name === "Priya")?.status === "awaiting" && g.rows.find((r) => r.name === "Roshni")?.status === "attending", JSON.stringify(g?.rows?.map((r) => `${r.name}:${r.status}`)));
  check("Switch guest", "new session key", keyP && keyP !== keyA);
  check("Switch guest", "RSVP form starts empty-handed for the new guest", (await a.locator(".rsvp-done").count()) === 0 && (await a.locator(".rsvp-form input").first().inputValue()) === "Priya");

  // 12-13: failed requests are retried without duplicates
  const c = await guestPage();
  let attempts = 0;
  await c.route("**/api/public/*/guest", (r) => { attempts++; return attempts === 1 ? r.abort() : attempts === 2 ? r.fulfill({ status: 503, body: "{}" }) : r.continue(); });
  await c.goto(`${base}/i/${inv.slug}`);
  await acceptAs(c, "Meera");
  g = await until(async () => { const v = await list(); return v.rows.some((r) => r.name === "Meera") && v; }, 30000);
  check("Failures", "network failure then server error: retried and saved once", g && g.rows.filter((r) => r.name === "Meera").length === 1 && attempts === 3, `attempts ${attempts}`);
  const dead = await guestPage();
  await dead.route("**/api/public/*/guest", (r) => r.abort());
  await dead.goto(`${base}/i/${inv.slug}`);
  await acceptAs(dead, "Offline Olu");
  check("Failures", "invitation still opens when the record cannot be saved", (await dead.locator(".guest-greeting strong").textContent()) === "Offline Olu");
  await dead.context().close();

  // 14: double click and concurrent requests
  const d = await guestPage();
  await d.goto(`${base}/i/${inv.slug}`);
  await acceptAs(d, "Kiran", { dbl: true });
  g = await until(async () => { const v = await list(); return v.rows.some((r) => r.name === "Kiran") && v; });
  await wait(1500);
  g = await list();
  check("Duplicates", "double-click Accept gives 1 record", g.rows.filter((r) => r.name === "Kiran").length === 1);
  const k = KEY(0xabc1);
  const burst = await Promise.all(Array.from({ length: 6 }, (_, i) => call(`/api/public/${inv.slug}/guest`, { method: "POST", ip: `10.9.2.${i}`, body: { key: k, name: "Burst" } })));
  const rBurst = await Promise.all(Array.from({ length: 4 }, (_, i) => call(`/api/public/${inv.slug}/rsvp`, { method: "POST", ip: `10.9.3.${i}`, body: { name: "Burst", attending: true, guests: 2, guestKey: k } })));
  g = await list();
  check("Duplicates", "6 concurrent identical requests give 1 record", burst.every((r) => r.json.recorded) && g.rows.filter((r) => r.name === "Burst").length === 1, burst.map((r) => r.status).join());
  check("Duplicates", "4 concurrent RSVP submits give 1 reply", rBurst.every((r) => r.status === 200) && rows(`SELECT COUNT(*) n FROM rsvps WHERE invite_id = '${inv.id}' AND name = 'Burst'`)[0].n === 1);

  // 15: validation and privacy
  const before = (await list()).total;
  const bad = await call(`/api/public/${inv.slug}/guest`, { method: "POST", ip: "10.9.4.1", body: { key: "short", name: "X" } });
  const blank = await call(`/api/public/${inv.slug}/guest`, { method: "POST", ip: "10.9.4.1", body: { key: KEY(9), name: "   " } });
  check("Validation", "invalid session key rejected", bad.status === 400);
  check("Validation", "blank name rejected", blank.status === 400);
  const bot = await call(`/api/public/${inv.slug}/guest`, { method: "POST", ip: "10.9.4.2", headers: { "user-agent": "Googlebot/2.1" }, body: { key: KEY(10), name: "Crawler" } });
  check("Privacy", "crawlers create no record", bot.json.recorded === false);
  const unpaid = await call(`/api/public/${draft.slug}/guest`, { method: "POST", ip: "10.9.4.3", body: { key: KEY(11), name: "Early" } });
  check("Privacy", "unpublished invitation creates no record", unpaid.status === 404 && rows(`SELECT COUNT(*) n FROM guests WHERE invite_id = '${draft.id}'`)[0].n === 0);
  const own = await call(`/api/public/${inv.slug}/guest`, { method: "POST", uid: "host1", body: { key: KEY(12), name: "Host" } });
  const ownReply = await call(`/api/public/${inv.slug}/rsvp`, { method: "POST", uid: "host1", ip: "10.9.4.4", body: { name: "Host Test", attending: true, guestKey: KEY(13) } });
  check("Privacy", "host previewing their own invitation creates no guest record", own.json.recorded === false && ownReply.status === 200 && (await list()).total === before);
  const hostPage = await h.newPage(browser, { uid: "host1", reducedMotion: "reduce", userAgent: UA });
  for (const path of ["/", "/templates", "/demo/rajwada", `/edit/${inv.id}`, `/i/${inv.slug}`]) {
    await hostPage.goto(base + path);
    await hostPage.waitForLoadState("networkidle").catch(() => {});
  }
  const accept = hostPage.getByRole("button", { name: "Accept Invitation" });
  if (await accept.count()) { await hostPage.getByPlaceholder("Enter your name").fill("Owner"); await accept.click(); await wait(1500); }
  check("Privacy", "homepage demo, gallery, editor and owner preview create no records", rows("SELECT COUNT(*) n FROM guests")[0].n === before);
  check("Privacy", "another host cannot read the guest list", (await call(`/api/invites/${inv.id}/guests`, { uid: "host2" })).status === 404 && (await call(`/api/invites/${inv.id}/guests.csv`, { uid: "host2" })).status === 404);
  check("Privacy", "signed-out visitors cannot read the guest list", [401, 403, 404].includes((await call(`/api/invites/${inv.id}/guests`)).status));
  check("Privacy", "no public guest list on the invitation", !JSON.stringify((await call(`/api/public/${inv.slug}`)).json).includes("Roshni"));

  // 16: dashboard filters, sort, pagination, CSV, deletion
  for (let i = 0; i < 30; i++) await call(`/api/public/${inv.slug}/guest`, { method: "POST", ip: `10.9.5.${i}`, body: { key: KEY(1000 + i), name: i === 0 ? "=HYPERLINK(\"x\")" : `Bulk Guest ${i}` } });
  const all = await list();
  check("Dashboard", "pagination: 25 per page, total correct", all.rows.length === 25 && all.total === before + 30 && (await list("?page=2")).rows.length === all.total - 25, `${all.rows.length}/${all.total}`);
  check("Dashboard", "search by name", (await list("?search=rosh")).total === 2);
  check("Dashboard", "status filter", (await list("?status=attending")).rows.every((r) => r.status === "attending") && (await list("?status=attending")).total === 2);
  check("Dashboard", "sort by latest activity first", all.rows[0].lastOpenedAt >= all.rows[all.rows.length - 1].lastOpenedAt);
  check("Dashboard", "timezone passed for display", all.timezone === "Asia/Kolkata", all.timezone);
  const csv = await call(`/api/invites/${inv.id}/guests.csv`, { uid: "host1" });
  check("Dashboard", "CSV export lists every guest", csv.status === 200 && csv.text.trim().split("\n").length === all.total + 1 && csv.text.includes("Roshni"));
  check("Dashboard", "CSV neutralizes spreadsheet formulas", !/(^|,)"?=HYPERLINK/m.test(csv.text), csv.text.split("\n").find((l) => l.includes("HYPERLINK")));
  const victim = all.rows.find((r) => r.name === "Bulk Guest 5");
  const del = await call(`/api/invites/${inv.id}/guests/${victim.id}`, { method: "DELETE", uid: "host1" });
  const delOther = await call(`/api/invites/${inv.id}/guests/${all.rows[1].id}`, { method: "DELETE", uid: "host2" });
  check("Retention", "host can delete a guest record", del.status === 200 && (await list()).total === all.total - 1);
  check("Retention", "another host cannot delete it", delOther.status === 404 && (await list()).total === all.total - 1);

  // dashboard UI as the host
  const dash = await h.newPage(browser, { uid: "host1", viewport: { width: 1280, height: 900 } });
  await dash.goto(`${base}/dashboard/${inv.id}`);
  await dash.locator(".ga-table tbody tr").first().waitFor({ timeout: 20000 });
  const cards = await dash.locator(".ga-stats .stat b").allTextContents();
  const sum = (await list()).summary;
  check("Dashboard UI", "summary cards match the database", cards.join() === [sum.guests, sum.responses, sum.awaiting, sum.attending, sum.declined, sum.attendees].join(), cards.join());
  check("Dashboard UI", "explains these are browser sessions, not verified people", /not a verified person/.test(await dash.locator(".guest-activity > .hint").textContent()));
  await dash.screenshot({ path: `${h.out}/dashboard-desktop.png`, fullPage: true });
  await dash.getByLabel("Search guests by name").fill("Rosh");
  await dash.waitForTimeout(900);
  check("Dashboard UI", "search narrows the table", (await dash.locator(".ga-table tbody tr").count()) === 2);
  await dash.setViewportSize({ width: 390, height: 844 });
  await dash.waitForTimeout(300);
  check("Dashboard UI", "phone layout without sideways scroll", await dash.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await dash.screenshot({ path: `${h.out}/dashboard-phone.png`, fullPage: true });

  // deleting the invitation removes its guests
  await call(`/api/invites/${inv.id}`, { method: "DELETE", uid: "host1" });
  check("Retention", "deleting the invitation deletes its guest records", rows(`SELECT COUNT(*) n FROM guests WHERE invite_id = '${inv.id}'`)[0].n === 0);
  check("Run", "no page errors", !h.errors.length, h.errors.slice(0, 3).join(" | "));
} catch (e) {
  check("Run", "suite completed", false, e.stack || e.message);
}
await h.finish();
