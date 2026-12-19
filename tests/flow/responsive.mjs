// Every published template at 13 real screen sizes: layout checks and full-page screenshots.
// Usage: node tests/flow/responsive.mjs [--shard=1/6] [--templates=rajwada,balloon-pop] [--before]
//   --before  draws the old single 460px column, for before/after pictures
import fs from "node:fs";
import { start } from "./harness.mjs";
import { inspect } from "../templates/checks.mjs";

const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const [part, parts] = (opt("shard") ?? "1/1").split("/").map(Number);
const only = opt("templates")?.split(",");
const before = process.argv.includes("--before");
const h = await start({ name: `responsive-${before ? "before" : `${part}of${parts}`}${only ? `-${only[0]}` : ""}`, port: 8790 + part });
const { call, check, base, sql } = h;

export const SIZES = [
  ["mobile", 320, 568], ["mobile", 375, 812], ["mobile", 390, 844], ["mobile", 430, 932],
  ["tablet", 768, 1024], ["tablet", 820, 1180], ["tablet", 1024, 1366],
  ["laptop", 1280, 720], ["laptop", 1366, 768], ["laptop", 1440, 900], ["laptop", 1536, 864],
  ["desktop", 1920, 1080], ["desktop", 2560, 1440],
];
const PHOTO = fs.readFileSync("qa/screenshots/anniversary.jpg");
const OLD = ".invite .invite-stack { max-width: 460px !important; container-type: normal !important; }";
const layout = `(() => { document.body.id = "stage"; return (${inspect.toString()})(); })()`;
const templates = [...fs.readdirSync("src/templates", { withFileTypes: true })].filter((d) => d.isDirectory())
  .flatMap((d) => fs.readdirSync(`src/templates/${d.name}`).filter((f) => f.endsWith(".tsx")).map((f) => ({ occasion: d.name, id: f.slice(0, -4) })))
  .filter((t, i) => (only ? only.includes(t.id) : i % parts === part - 1));

/** Measured in the page: is this the layout the width calls for? */
function measure(kind) {
  const vw = innerWidth;
  const fails = [];
  // some templates tilt their sections a little; measure them straight
  const tilt = document.createElement("style");
  tilt.textContent = ".invite-stack > .card { rotate: none !important; transform: none !important; transition: none !important; }";
  document.head.appendChild(tilt);
  const stack = document.querySelector(".invite-stack");
  const cards = [...document.querySelectorAll(".invite-stack > .card")];
  const widest = Math.max(...cards.map((c) => c.getBoundingClientRect().width));
  const room = stack.getBoundingClientRect().width;
  const want = kind === "mobile" ? Math.min(460, room) : kind === "tablet" ? Math.min(880, room) : Math.min(1200, room);
  if (Math.abs(widest - want) > 2) fails.push(`sections ${Math.round(widest)}px wide, expected ${Math.round(want)}px`);
  if (document.documentElement.scrollWidth > vw + 1) fails.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`);
  for (const n of document.querySelectorAll(".card-hero .names .name, .card-hero .names-sm")) {
    if (n.scrollWidth > n.clientWidth + 1) fails.push(`name clipped: ${n.textContent}`);
    const r = n.getBoundingClientRect(), c = n.closest(".card").getBoundingClientRect();
    if (r.left < c.left - 1 || r.right > c.right + 1) fails.push(`name outside its section: ${n.textContent}`);
  }
  // functions: whole cards only, as many side by side as the width allows
  const track = document.querySelector(".events");
  const events = track ? [...track.querySelectorAll(":scope > .event")] : [];
  let perRow = 0;
  if (events.length) {
    const t = track.getBoundingClientRect();
    const whole = events.filter((e) => { const r = e.getBoundingClientRect(); return r.left >= t.left - 1 && r.right <= t.right + 1; });
    const cut = events.filter((e) => { const r = e.getBoundingClientRect(); return r.left < t.right - 1 && r.right > t.right + 1; });
    if (cut.length && !track.classList.contains("events-list")) fails.push("a function card is cut off at the edge");
    perRow = whole.filter((e) => Math.abs(e.getBoundingClientRect().top - whole[0].getBoundingClientRect().top) < 2).length;
    const expect = Math.min(events.length, kind === "mobile" ? 1 : kind === "tablet" ? 2 : 3);
    if (perRow < expect) fails.push(`${perRow} function card(s) side by side, expected ${expect}`);
    if (events.length === 1) { const r = events[0].getBoundingClientRect(); if (Math.abs((r.left + r.right) / 2 - (t.left + t.right) / 2) > 3) fails.push("a single function is not centred"); }
  }
  const photos = [...document.querySelectorAll(".gallery-track .g-item")];
  let cols = 0;
  if (photos.length > 1) {
    // layout positions: the swipe strip's scale animation may still be settling after a resize
    const top = photos[0].offsetTop;
    cols = photos.filter((p) => Math.abs(p.offsetTop - top) < 2).length;
    if (kind !== "mobile" && cols < (kind === "tablet" ? 3 : 4) && cols < photos.length) fails.push(`gallery shows ${cols} columns`);
  }
  const form = document.querySelector(".rsvp-form");
  if (form && kind !== "mobile" && form.getBoundingClientRect().width > 561) fails.push(`RSVP form ${Math.round(form.getBoundingClientRect().width)}px wide`);
  // decoration drawn into the page must keep its proportions
  for (const img of document.querySelectorAll(".invite-stack img")) {
    const r = img.getBoundingClientRect();
    if (!r.width || !img.naturalWidth || getComputedStyle(img).objectFit !== "fill") continue;
    const drawn = r.width / r.height, real = img.naturalWidth / img.naturalHeight;
    if (Math.abs(drawn - real) / real > 0.04) fails.push("an image is stretched");
  }
  tilt.remove();
  return { fails, widest: Math.round(widest), perRow, cols };
}

/** The opening fits its screen and shows the whole object. */
function openerFits() {
  const o = document.querySelector(".opener");
  if (!o) return [];
  const fails = [];
  const box = o.getBoundingClientRect();
  for (const el of o.querySelectorAll(".envelope, .book, .giftbox, .scroll, .curtain-center, .fade-card, .doors-emblem, .og-name")) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) fails.push(`${el.className.split(" ")[0]} outside the screen`);
  }
  const n = o.querySelector(".og-name");
  if (n && n.scrollWidth > n.clientWidth + 1) fails.push("guest name clipped on the opening");
  return fails;
}

try {
  const browser = await h.launch();
  for (const t of templates) {
    const fails = [];
    let id = "";
    try {
      // made through the app, so it carries the template's own look; photos and several functions show the grids
      const host = await h.newPage(browser, { uid: "host1" });
      await host.goto(`${base}/new/${t.id}`);
      await host.waitForURL(/\/edit\//, { timeout: 20000 });
      id = host.url().split("/edit/")[1].split("?")[0];
      await host.context().close();
      const data = (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite.data;
      const events = data.events.length >= 3 ? data.events : [...data.events, ...[1, 2, 3].map((n) => ({ ...data.events[0], id: `extra-${n}`, name: `Function ${n + 1}` }))].slice(0, 4);
      await call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body: { data: { ...data, events, gallery: { ...data.gallery, photos: ["/media/rp-1", "/media/rp-2", "/media/rp-3", "/media/rp-4", "/media/rp-5"] }, sections: data.sections.map((s) => (s.key === "gallery" || s.key === "events" ? { ...s, enabled: true } : s)), welcome: data.welcome ? { ...data.welcome, enabled: false } : undefined } } });
      sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${id}'`);
      const slug = (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite.slug;

      const open = async (w, hgt) => {
        const page = await h.newPage(browser, { viewport: { width: w, height: hgt } });
        await page.route(/\/media\/rp-\d$/, (r) => r.fulfill({ status: 200, contentType: "image/jpeg", body: PHOTO }));
        await page.addInitScript((k) => localStorage.setItem(k, "Satyam Pandey"), `ei:guest:${id}`);
        if (before) await page.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); }), OLD);
        await page.goto(`${base}/i/${slug}`);
        await page.locator(".opener, .invite-stack.is-open").first().waitFor({ timeout: 20000 });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        return page;
      };
      const enter = async (page) => {
        if (await page.locator(".opener").count()) await page.locator(".opener").dispatchEvent("click");
        await page.locator(".opener").waitFor({ state: "detached", timeout: 10000 }).catch(() => fails.push("opening never finished"));
        // every section scrolls into view once, as a guest reading it would
        for (const c of await page.locator(".invite-stack > .card").all()) await c.scrollIntoViewIfNeeded().catch(() => {});
        await page.evaluate(() => { scrollTo(0, 0); return document.fonts.ready; });
        await page.waitForTimeout(500);
      };

      // the opening on a phone and on a large screen
      if (!before) {
        for (const [w, hgt] of [[390, 844], [1440, 900]]) {
          const p = await open(w, hgt);
          for (const f of await p.evaluate(openerFits)) fails.push(`${w}px opening: ${f}`);
          if (w === 1440 && t.id === templates[0].id) await p.screenshot({ path: `${h.out}/${t.id}-opening-${w}.jpg`, type: "jpeg", quality: 60 });
          await p.context().close();
        }
      }

      const page = await open(1440, 900);
      await enter(page);
      for (const [kind, w, hgt] of SIZES) {
        if (before && ![390, 820, 1440].includes(w)) continue;
        await page.setViewportSize({ width: w, height: hgt });
        await page.waitForTimeout(350);
        if (before) { await page.screenshot({ path: `${h.out}/${t.id}-${w}x${hgt}.jpg`, type: "jpeg", quality: 55, fullPage: true }); continue; }
        const m = await page.evaluate(measure, kind === "laptop" || kind === "desktop" ? (w >= 1040 + 28 ? "desktop" : "tablet") : kind === "tablet" && w < 700 + 28 ? "mobile" : kind);
        const found = await page.evaluate(layout);
        for (const f of m.fails) fails.push(`${w}x${hgt}: ${f}`);
        for (const f of found.fails.slice(0, 3)) fails.push(`${w}x${hgt}: ${f.type} ${f.detail}`);
        await page.screenshot({ path: `${h.out}/${t.id}-${w}x${hgt}.jpg`, type: "jpeg", quality: 55, fullPage: true });
      }
      await page.context().close();
    } catch (e) {
      fails.push(`run: ${e.message.split("\n")[0]}`);
    }
    if (id) await call(`/api/invites/${id}`, { method: "DELETE", uid: "host1" });
    check("Responsive", `${t.occasion}/${t.id}`, !fails.length, [...new Set(fails)].slice(0, 6).join(" | "));
  }
} catch (e) {
  check("Run", "suite completed", false, e.message);
}
await h.finish();
