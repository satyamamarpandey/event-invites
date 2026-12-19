// Publishing, universal link, guest personalisation and music states against a real local Worker.
// Uses its own throwaway database and secrets: your .env, local data and production are never touched.
// Usage: npm run build && npm run test:flow
import { spawn, execFileSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const PORT = 8799, base = `http://localhost:${PORT}`;
const out = "test-results/flow";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ei-flow-"));
const secret = randomBytes(32).toString("hex");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(tmp, "env"), `APP_URL=${base}\nSESSION_SECRET=${secret}\nTOKEN_ENC_KEY=${randomBytes(32).toString("base64")}\nGOOGLE_CLIENT_ID=test\nGOOGLE_CLIENT_SECRET=test\nDEV_BYPASS_PAYMENT=true\n`);

const wrangler = "node_modules/wrangler/bin/wrangler.js";
const d1 = (...args) => execFileSync(process.execPath, [wrangler, "d1", ...args, "--local", "--persist-to", tmp], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" } });
d1("migrations", "apply", "invites-db");
d1("execute", "invites-db", "--command", "INSERT INTO users (id,email,name,created_at) VALUES ('host1','host@test.local','Host',0), ('host2','other@test.local','Other',0)");
const server = spawn(process.execPath, [wrangler, "dev", "--port", String(PORT), "--persist-to", tmp, "--env-file", path.join(tmp, "env"), "--show-interactive-dev-session=false"], { stdio: "ignore" });

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const session = (uid) => { const body = `${b64({ alg: "HS256" })}.${b64({ uid, exp: Math.floor(Date.now() / 1000) + 3600 })}`; return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`; };
const call = async (url, { method = "GET", body, uid, ip } = {}) => {
  const res = await fetch(base + url, { method, redirect: "manual", headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(uid ? { Cookie: `sid=${session(uid)}` } : {}), ...(ip ? { "cf-connecting-ip": ip } : {}) }, body: body && JSON.stringify(body) });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch { /* html */ }
  return { status: res.status, location: res.headers.get("location"), json, text };
};

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, status: ok ? "PASS" : "FAIL", detail: ok ? "" : String(detail) }); if (!ok) console.log("FAIL", name, detail); };
let browser;
try {
  for (let i = 0; ; i++) {
    try { await fetch(base + "/api/me"); break; } catch { if (i > 90) throw new Error("Worker did not start"); await new Promise((r) => setTimeout(r, 1000)); }
  }
  browser = await chromium.launch();
  const errors = [];
  const open = async (uid, viewport = { width: 390, height: 844 }) => {
    const context = await browser.newContext({ viewport });
    if (uid) await context.addCookies([{ name: "sid", value: session(uid), url: base }]);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/maps.google.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<body></body>" }));
    return page;
  };
  const shot = (page, name, opts) => page.screenshot({ path: `${out}/${name}.png`, ...opts });

  /* ---- a draft, made through the real app code ---- */
  const host = await open("host1", { width: 1366, height: 900 });
  await host.goto(`${base}/new/rajwada`);
  await host.waitForURL(/\/edit\//, { timeout: 30000 });
  const id = host.url().split("/edit/")[1].split("?")[0];
  const patch = (body) => call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body });
  const own = async () => (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite;
  const draft = await own();
  const data = { ...draft.data, name1: "Kabir", name2: "Ananya", opener: "scroll" };
  await patch({ data });
  const first = (await own()).slug;

  check("draft: hidden from signed-out guests", (await call(`/api/public/${first}`)).json.live === false);
  check("draft: RSVP refused", (await call(`/api/public/${first}/rsvp`, { method: "POST", body: { name: "A" } })).status === 404);
  check("draft: group links refused", (await call(`/api/invites/${id}/groups`, { method: "POST", uid: "host1", body: { name: "x", events: [data.events[0].id] } })).status === 402);

  await host.reload();
  await host.getByText("Your invitation link will become active").waitFor();
  const panel = host.locator("details.ed-group").first();
  check("draft: no sharing actions", (await panel.getByRole("button", { name: /Copy Link|Download QR|^Share$/ }).count()) === 0 && (await panel.locator('a[href*="wa.me"]').count()) === 0);
  check("draft: header offers preview, not view", await host.getByRole("link", { name: "Preview", exact: true }).isVisible());
  check("draft: local link is labelled", await panel.getByText("cannot be shared").isVisible());
  await panel.screenshot({ path: `${out}/before-payment.png` });

  /* ---- music ---- */
  const music = host.locator("#group-music");
  await music.locator("summary").click();
  check("music disconnected: connect only", (await music.getByRole("button", { name: "Connect Google Drive" }).isVisible()) && (await music.getByText("Upload Your Song").count()) === 0);
  await music.screenshot({ path: `${out}/music-disconnected.png` });
  let google = "";
  await host.route("**/api/auth/google?**", (r) => { google = decodeURIComponent(r.request().url()); return r.fulfill({ contentType: "text/html", body: "google" }); });
  await music.getByRole("button", { name: "Connect Google Drive" }).click();
  await host.waitForTimeout(1500);
  check("music: Google returns to the same section", google.includes(`next=/edit/${id}?section=music`) && google.includes("drive=1"), google);

  d1("execute", "invites-db", "--command", "UPDATE users SET drive_refresh_enc='test' WHERE id='host1'");
  await host.goto(`${base}/edit/${id}?section=music`);
  await music.getByText("Google Drive connected").waitFor();
  check("music connected: upload offered", await music.getByText("Upload Your Song").isVisible());
  await music.screenshot({ path: `${out}/music-connected.png` });
  // Google is not contacted: the upload answer is stubbed
  await host.route("**/upload?kind=music", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ id: "s", url: "/brand/none.mp3" }) }));
  const mp3 = Buffer.concat(Array.from({ length: 60 }, () => { const f = Buffer.alloc(417); f.set([0xff, 0xfb, 0x90, 0x00]); return f; }));
  check("music: upload waits for the rights tick", await music.locator("input[type=file]").isDisabled());
  await music.getByRole("checkbox", { name: /permission to use it/ }).check();
  await music.locator("input[type=file]").setInputFiles({ name: "our-song.mp3", mimeType: "audio/mpeg", buffer: mp3 });
  await music.getByText("Upload complete").waitFor({ timeout: 8000 }).catch(() => {});
  check("music uploaded: name, preview, replace, remove, on/off", (await music.getByText("our-song.mp3").count()) === 1 && (await music.getByRole("button", { name: "Play preview" }).count()) === 1 && (await music.getByText("Replace Song").count()) === 1 && (await music.getByRole("button", { name: "Remove Song" }).count()) === 1 && (await music.getByRole("checkbox", { name: "Play as background music" }).count()) === 1);
  await music.screenshot({ path: `${out}/music-uploaded.png` });
  await music.locator("input[type=file]").setInputFiles({ name: "notes.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("not a song at all, just text") });
  await music.locator(".mp-error").first().waitFor({ timeout: 5000 }).catch(() => {});
  check("music: damaged file explained", (await music.getByText("We couldn't read that song").count()) === 1);
  await music.getByRole("button", { name: "Remove Song" }).click();
  check("music: removed", (await music.getByText("our-song.mp3").count()) === 0);
  await host.waitForTimeout(1500);

  /* ---- custom link while still a draft ---- */
  check("link: reserved refused", (await patch({ slug: "dashboard" })).status === 400);
  check("link: bad characters refused", (await patch({ slug: "a b!" })).status === 400);
  const other = await call("/api/invites", { method: "POST", uid: "host2", body: { template: "rajwada", data: { ...data, name1: "Zed", name2: "Yan" } } });
  check("link: duplicate refused", (await patch({ slug: other.json.invite.slug })).status === 409);
  check("link: availability check", (await call(`/api/invites/${id}/slug?value=kabir-and-ananya`, { uid: "host1" })).json.available === true);
  check("link: custom ending saved", (await patch({ slug: "kabir-and-ananya" })).status === 200);

  /* ---- publish (local bypass stands in for the payment provider) ---- */
  await host.goto(`${base}/edit/${id}`);
  await host.getByRole("button", { name: /Pay .* publish/ }).click();
  await host.getByText("Your invitation is live!").waitFor({ timeout: 20000 });
  check("published: live for signed-out guests", (await call("/api/public/kabir-and-ananya")).json.live === true);
  check("published: share actions", (await panel.getByRole("button", { name: "Copy Link" }).count()) >= 1 && (await panel.getByRole("button", { name: "Download QR Code" }).count()) >= 1);
  const [download] = await Promise.all([host.waitForEvent("download"), panel.getByRole("button", { name: "Download QR Code" }).first().click()]);
  check("published: QR downloads", download.suggestedFilename() === "kabir-and-ananya-qr.png" && fs.statSync(await download.path()).size > 1000);
  await panel.screenshot({ path: `${out}/after-payment.png` });

  check("link change after publishing", (await patch({ slug: "kabir-weds-ananya-2027" })).status === 200);
  const moved = await call("/i/kabir-and-ananya?to=Meera");
  check("old link redirects with its details", moved.status === 302 && moved.location.endsWith("/i/kabir-weds-ananya-2027?to=Meera"), `${moved.status} ${moved.location}`);
  check("old link still opens", (await call("/api/public/kabir-and-ananya")).json.invite?.slug === "kabir-weds-ananya-2027");
  check("old link can't be taken by another host", (await call(`/api/invites/${other.json.invite.id}`, { method: "PATCH", uid: "host2", body: { slug: "kabir-and-ananya" } })).status === 409);
  await patch({ slug: "kabir-and-ananya" });
  const slug = "kabir-and-ananya";
  const meta = (await call(`/i/${slug}`)).text;
  check("preview card: title and public address, no guest", meta.includes("Kabir &amp; Ananya") && meta.includes(`property="og:url" content="${base}/i/${slug}"`));

  /* ---- one link, several guests ---- */
  const names = ["Satyam Pandey", "Piyusha Sayal", "The Sharma Family", "Satyam Pandey"];
  const guests = [];
  for (const [n, name] of names.entries()) {
    const page = await open();
    await page.goto(`${base}/i/${slug}`);
    await page.locator(".welcome-card").waitFor();
    if (!n) {
      await shot(page, "welcome");
      await page.getByRole("button", { name: "Accept Invitation" }).click();
      check("welcome: empty name asked for", await page.getByText("Please enter your name or family name.").isVisible());
      check("welcome: wording", (await page.locator(".welcome-title").textContent()) === "Kabir & Ananya’s Wedding");
    }
    check(`guest ${n + 1}: starts blank`, (await page.getByPlaceholder("Enter your name").inputValue()) === "");
    await page.getByPlaceholder("Enter your name").fill(`  ${name}  `);
    await page.getByRole("button", { name: "Accept Invitation" }).click();
    // new invitations greet the guest on the welcome screen, then open by themselves
    await page.locator(".ws-open-name").waitFor();
    check(`guest ${n + 1}: welcomed by name`, (await page.locator(".ws-open-name").textContent()) === name);
    if (!n) { await page.waitForTimeout(2200); await shot(page, "greeting"); }
    await page.locator(".opener").waitFor({ state: "detached", timeout: 15000 });
    check(`guest ${n + 1}: opens with own name`, (await page.locator(".guest-greeting strong").textContent()) === name);
    check(`guest ${n + 1}: RSVP prefilled`, (await page.locator(".rsvp-form input").first().inputValue()) === name);
    guests.push(page);
  }
  await guests[0].waitForTimeout(800);
  await shot(guests[0], "personalized");
  let replies = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps;
  check("opening confirms nothing", replies.length === 0, replies.length);
  check("host's invitation unchanged", JSON.stringify((await own()).data).includes("Satyam") === false);

  for (const page of [guests[0], guests[3]]) {
    await page.locator(".rsvp-form > button.pill-strong").click();
    await page.locator(".rsvp-done").waitFor();
  }
  replies = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps;
  check("identical names stay two replies", replies.length === 2 && replies.every((r) => r.name === "Satyam Pandey"), replies.length);
  await guests[0].reload();
  await guests[0].locator(".ws-open-name").waitFor();
  check("return visit: name remembered, not asked", (await guests[0].locator(".welcome-card").count()) === 0 && (await guests[0].locator(".ws-open-name").textContent()) === names[0]);
  await guests[0].locator(".welcome-splash").waitFor({ state: "detached", timeout: 8000 });
  await guests[0].locator(".opener").click({ position: { x: 8, y: 8 } });
  await guests[0].locator(".rsvp-form > button.pill-strong").click();
  await guests[0].locator(".rsvp-done").waitFor();
  replies = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps;
  check("replying again corrects, not duplicates", replies.length === 2, replies.length);
  await guests[0].getByRole("button", { name: "Edit my name" }).click();
  await guests[0].getByPlaceholder("Enter your name").fill("Mr. and Mrs. Kapoor");
  await guests[0].getByRole("button", { name: "Accept Invitation" }).click();
  check("change name", (await guests[0].locator(".guest-greeting strong").textContent()) === "Mr. and Mrs. Kapoor" && (await guests[0].locator(".rsvp-form input, .rsvp-done").first().isVisible()));
  await guests[0].getByRole("button", { name: "Edit my name" }).click();
  await guests[0].getByRole("button", { name: "I'm someone else" }).click();
  await guests[0].reload();
  check("cleared name is asked again", await guests[0].locator(".welcome-card").waitFor().then(() => true, () => false));

  const addressed = await open();
  await addressed.goto(`${base}/i/${slug}?to=Meera%20Iyer`);
  await addressed.locator(".ws-open-name").waitFor();
  check("addressed link skips the question", (await addressed.locator(".welcome-card").count()) === 0 && (await addressed.locator(".ws-open-name").textContent()) === "Meera Iyer");
  const hostile = await open();
  await hostile.goto(`${base}/i/${slug}`);
  await hostile.getByPlaceholder("Enter your name").fill("<img src=x onerror=alert(1)>");
  await hostile.getByRole("button", { name: "Accept Invitation" }).click();
  check("markup in a name stays text", (await hostile.locator(".invite img[src=x]").count()) === 0);
  const small = await open(null, { width: 320, height: 480 });
  await small.goto(`${base}/i/${slug}`);
  await small.locator(".welcome-card").waitFor();
  await small.getByRole("button", { name: "Accept Invitation" }).scrollIntoViewIfNeeded();
  check("320px: no sideways scroll, button reachable", await small.evaluate(() => document.querySelector(".welcome").scrollWidth <= 320) && (await small.getByRole("button", { name: "Accept Invitation" }).isVisible()));
  await shot(small, "welcome-320");

  /* ---- group link: the server sends only its functions ---- */
  const chosen = data.events[0];
  const made = await call(`/api/invites/${id}/groups`, { method: "POST", uid: "host1", body: { name: "Family", events: [chosen.id] } });
  const token = made.json.groups?.[0]?.token;
  const group = (await call(`/api/public/${token}`)).json.invite;
  check("group link: only its functions are sent", group?.data.events.length === 1 && group.data.events[0].id === chosen.id);
  check("group link: main address not revealed", group?.slug === token);
  check("group link: other host can't manage it", (await call(`/api/invites/${id}/groups`, { uid: "host2" })).status === 404);
  const groupGuest = await open();
  await groupGuest.goto(`${base}/i/${token}?ev=${data.events[1]?.id}`);
  await groupGuest.getByPlaceholder("Enter your name").fill("Group Guest");
  await groupGuest.getByRole("button", { name: "Accept Invitation" }).click();
  await groupGuest.locator(".opener").waitFor({ state: "detached", timeout: 15000 });
  check("group link: query can't add functions", (await groupGuest.locator(".card-events .event").count()) === 0);
  await call(`/api/public/${token}/rsvp`, { method: "POST", body: { name: "Sneaky", attending: true, events: data.events.map((e) => e.name) } });
  const sneaky = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps.find((r) => r.name === "Sneaky");
  check("group link: RSVP limited to its functions", sneaky?.events.length === 1 && sneaky.events[0] === chosen.name, sneaky?.events);
  await host.reload();
  await panel.getByText("Share selected events").click();
  await panel.getByText(`/i/${token}`).waitFor();
  await panel.screenshot({ path: `${out}/group-links.png` });

  /* ---- 250 guests, one link ---- */
  const before = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps.length;
  let failed = 0;
  for (let i = 0; i < 250; i += 25) {
    const batch = await Promise.all(Array.from({ length: 25 }, (_, k) => call(`/api/public/${slug}/rsvp`, { method: "POST", ip: `10.0.${(i + k) % 8}.1`, body: { name: `Guest ${i + k}`, attending: true, guestKey: `key${i + k}` } })));
    failed += batch.filter((r) => r.status !== 200).length;
  }
  const after = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps.length;
  check("250 guests reply through one link", failed === 0 && after - before === 250, `failed ${failed}, stored ${after - before}`);
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
} catch (e) {
  check("run completed", false, e.message.split("\n")[0]);
} finally {
  await browser?.close();
  server.kill();
  if (process.platform === "win32") try { execFileSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* already gone */ }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* still releasing */ }
}
fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
const bad = results.filter((r) => r.status === "FAIL").length;
console.log(`${results.length - bad}/${results.length} PASS`);
process.exit(bad ? 1 : 0);
