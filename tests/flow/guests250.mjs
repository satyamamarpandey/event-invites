// 250 isolated browser sessions on one universal link: 150 accept, 50 decline, 50 only open.
import { start } from "./harness.mjs";

const h = await start({ name: "guests250", port: 8795 });
const { call, check, base, sql, rows } = h;
// headless browsers are treated as link-preview crawlers, so guests use a normal desktop browser signature
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const BATCH = 6;
const POOL = ["Raj", "Satyam Pandey", "Piyusha Sayal", "The Sharma Family", "Mr. and Mrs. Kapoor", "Satyam & Roshini", "Satyam Adharchandra Pandey and Family", "प्रियंका शर्मा", "ਹਰਪ੍ਰੀਤ ਸਿੰਘ", "Zoë O'Brien-D'Souza"];
// every name is used 25 times, so duplicates are the normal case
const nameOf = (i) => POOL[i % POOL.length];
const planOf = (i) => (i < 150 ? "accept" : i < 200 ? "decline" : "open");

try {
  const make = async (n1) => (await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data: { occasion: "wedding", name1: n1, name2: "Ananya", events: [{ id: "e1", name: "Haldi" }, { id: "e2", name: "Wedding" }] } } })).json.invite;
  const main = await make("Kabir"), second = await make("Dev");
  sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id IN ('${main.id}','${second.id}')`);
  const original = JSON.stringify((await call(`/api/invites/${main.id}`, { uid: "host1" })).json.invite.data);
  const browser = await h.launch();
  const wrong = { greeting: [], prefill: [], blank: [], leak: [], return: [], change: [], isolation: [] };
  let opened = 0;

  const one = async (i) => {
    const name = nameOf(i), plan = planOf(i);
    // every guest has their own address, as separate phones would
    const page = await h.newPage(browser, { reducedMotion: "reduce", userAgent: UA, extraHTTPHeaders: { "cf-connecting-ip": `10.${i % 250}.1.1` } });
    try {
      await page.goto(`${base}/i/${main.slug}`);
      const field = page.getByPlaceholder("Enter your name");
      await field.waitFor({ timeout: 30000 });
      if (await field.inputValue()) wrong.blank.push(i);
      await field.fill(name);
      await page.getByRole("button", { name: "Accept Invitation" }).click();
      const opener = page.locator(".opener");
      if ((await opener.locator(".og-name").textContent({ timeout: 8000 })) !== name) wrong.greeting.push(i);
      await opener.click({ position: { x: 6, y: 6 }, timeout: 3000 }).catch(() => {});
      await opener.waitFor({ state: "detached", timeout: 20000 });
      opened++;
      if ((await page.locator(".guest-greeting strong").textContent()) !== name) wrong.greeting.push(i);
      if ((await page.locator(".rsvp-form input").first().inputValue()) !== name) wrong.prefill.push(i);
      if (page.url().includes("?") || page.url() !== `${base}/i/${main.slug}`) wrong.leak.push(i);
      if (plan !== "open") {
        if (plan === "decline") await page.locator(".seg button").nth(1).click();
        await page.locator(".rsvp-form > button.pill-strong").click();
        await page.locator(".rsvp-done").waitFor({ timeout: 15000 });
      }
      if (i % 10 === 0) {
        await page.reload();
        if ((await page.locator(".opener .og-name").textContent({ timeout: 15000 })) !== name) wrong.return.push(i);
        await page.goto(`${base}/i/${second.slug}`);
        await page.locator(".welcome-card").waitFor({ timeout: 15000 }).catch(() => wrong.isolation.push(i));
      }
      if (i % 25 === 3) {
        await page.goto(`${base}/i/${main.slug}`);
        await page.locator(".opener").click({ position: { x: 6, y: 6 }, timeout: 3000 }).catch(() => {});
        await page.getByRole("button", { name: "Edit my name" }).click({ timeout: 20000 });
        await page.getByPlaceholder("Enter your name").fill(`Changed ${i}`);
        await page.getByRole("button", { name: "Accept Invitation" }).click();
        if ((await page.locator(".guest-greeting strong").textContent()) !== `Changed ${i}`) wrong.change.push(i);
      }
    } finally {
      await page.context().close();
    }
  };

  // fail fast: one guest must get through before the other 249 are started
  await one(0);
  sql(`DELETE FROM rsvps; DELETE FROM guests; UPDATE invites SET views = 0`);
  opened = 0;
  for (const k of Object.keys(wrong)) wrong[k].length = 0;
  const broken = [];
  const t0 = Date.now();
  for (let i = 0; i < 250; i += BATCH) {
    await Promise.all(Array.from({ length: Math.min(BATCH, 250 - i) }, (_, k) => one(i + k).catch((e) => broken.push(`${i + k}: ${e.message.split("\n")[0]}`))));
    if (i % 30 === 0) console.log("progress", i + BATCH, Math.round((Date.now() - t0) / 1000) + "s");
    if (Date.now() - t0 > 2_400_000) { broken.push(`stopped for time at ${i + BATCH}`); break; }
  }

  const res = (await call(`/api/invites/${main.id}/responses`, { uid: "host1" })).json;
  const yes = res.rsvps.filter((r) => r.attending), no = res.rsvps.filter((r) => !r.attending);
  // a guest who corrects their name also corrects their reply
  const finalName = (i) => (i % 25 === 3 ? `Changed ${i}` : nameOf(i));
  const expected = (plan) => POOL.map((n) => Array.from({ length: 250 }, (_, i) => i).filter((i) => planOf(i) === plan && finalName(i) === n).length).join();
  check("250 guests", "250 sessions opened the invitation", opened === 250, `${opened}; ${broken.slice(0, 4).join(" | ")}`);
  check("250 guests", "no session failed", !broken.length, broken.slice(0, 5).join(" | "));
  check("250 guests", "200 replies stored", res.rsvps.length === 200, res.rsvps.length);
  check("250 guests", "150 accepting, 50 declining", yes.length === 150 && no.length === 50, `${yes.length}/${no.length}`);
  check("250 guests", "attendee total is 150", yes.reduce((n, r) => n + r.guests, 0) === 150);
  check("250 guests", "replies per name match exactly (duplicates kept apart)", POOL.map((n) => yes.filter((r) => r.name === n).length).join() === expected("accept") && POOL.map((n) => no.filter((r) => r.name === n).length).join() === expected("decline"));
  for (const [k, v] of Object.entries(wrong)) check("250 guests", { greeting: "every guest saw their own name", prefill: "RSVP prefilled with own name", blank: "no session started with someone else's name", leak: "no name in the link", return: "returning guests remembered (25)", change: "guests who changed their name (10)", isolation: "name not carried to another invitation (25)" }[k], !v.length, v.join());
  check("250 guests", "host invitation unchanged", JSON.stringify((await call(`/api/invites/${main.id}`, { uid: "host1" })).json.invite.data) === original);
  check("250 guests", "page views counted once per session (not replies)", res.views >= 250, res.views);
  check("250 guests", "no page errors", !h.errors.length, h.errors.slice(0, 3).join(" | "));
  console.log("seconds", Math.round((Date.now() - t0) / 1000), "replies", res.rsvps.length, "views", res.views);

  // guest records: database and the host's dashboard must agree with the plan
  const expect = { guests: 250, responses: 200, attending: 150, declined: 50, awaiting: 50, attendees: 150 };
  const tally = (inviteId) => rows(`SELECT COUNT(*) guests, COUNT(r.id) responses, SUM(r.attending = 1) attending, SUM(r.attending = 0) declined, SUM(r.id IS NULL) awaiting, COALESCE(SUM(CASE WHEN r.attending = 1 THEN r.guests END), 0) attendees FROM guests g LEFT JOIN rsvps r ON r.id = g.rsvp_id WHERE g.invite_id = '${inviteId}'`)[0];
  const same = (a, b) => Object.keys(b).every((k) => Number(a[k]) === b[k]);
  const db = tally(main.id);
  const dash = (await call(`/api/invites/${main.id}/guests`, { uid: "host1" })).json.summary;
  check("250 guests", "database: 250 guest records, 200 responses, 150/50/50, 150 attendees", same(db, expect), JSON.stringify(db));
  check("250 guests", "dashboard summary matches the database", same(dash, expect), JSON.stringify(dash));
  check("250 guests", "every reply is linked to exactly one guest record", rows(`SELECT COUNT(*) n FROM rsvps r WHERE r.invite_id = '${main.id}' AND (SELECT COUNT(*) FROM guests g WHERE g.rsvp_id = r.id) != 1`)[0].n === 0);
  check("250 guests", "renamed guests' replies carry the corrected name (8 replied)", res.rsvps.filter((r) => r.name.startsWith("Changed ")).length === 8);

  // the same 250 guests again with families: accepting guests bring 1-4 people (session + reply API, as the page sends them)
  const fam = await make("Family");
  sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${fam.id}'`);
  const people = (i) => 1 + (i % 4);
  const famOne = async (i) => {
    const key = (0xf000 + i).toString(16).padStart(32, "0"), ip = `10.${i % 250}.2.2`;
    const g = await call(`/api/public/${fam.slug}/guest`, { method: "POST", ip, headers: { "user-agent": UA }, body: { key, name: nameOf(i) } });
    if (!g.json.recorded) throw new Error(`guest ${i}: ${g.status}`);
    if (planOf(i) !== "open") await call(`/api/public/${fam.slug}/rsvp`, { method: "POST", ip, body: { name: nameOf(i), attending: planOf(i) === "accept", guests: people(i), guestKey: key } });
  };
  const famBroken = [];
  for (let i = 0; i < 250; i += 10) await Promise.all(Array.from({ length: 10 }, (_, k) => famOne(i + k).catch((e) => famBroken.push(e.message))));
  const famAttendees = Array.from({ length: 150 }, (_, i) => people(i)).reduce((a, b) => a + b, 0);
  const famExpect = { ...expect, attendees: famAttendees };
  const famDb = tally(fam.id), famDash = (await call(`/api/invites/${fam.id}/guests`, { uid: "host1" })).json.summary;
  check("250 families", "all 250 sessions recorded", !famBroken.length, famBroken.slice(0, 3).join(" | "));
  check("250 families", `database: 250 records, 200 responses, 150/50/50, ${famAttendees} attendees`, same(famDb, famExpect), JSON.stringify(famDb));
  check("250 families", "dashboard summary matches the database", same(famDash, famExpect), JSON.stringify(famDash));
  console.log("families", JSON.stringify(famDb));

  // private browsing / blocked storage still opens
  const blocked = await h.newPage(browser);
  await blocked.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }));
  await blocked.goto(`${base}/i/${main.slug}`);
  await blocked.getByPlaceholder("Enter your name").fill("Private Guest");
  await blocked.getByRole("button", { name: "Accept Invitation" }).click();
  check("Universal link", "blocked storage still opens the invitation", await blocked.locator(".guest-greeting strong").waitFor({ timeout: 15000 }).then(() => true, () => false), h.errors.join(" | "));
} catch (e) {
  check("Run", "suite completed", false, e.message);
}
await h.finish();
