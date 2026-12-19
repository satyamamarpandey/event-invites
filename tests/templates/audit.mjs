// Template quality audit. Usage: node tests/templates/audit.mjs [matrix] [editor] [viewports] [openers] [visual]
//   no suite named = all.  --templates=a,b  --browser=chromium|firefox|webkit  --out=dir  --update-baseline
import { createServer } from "vite";
import * as browsers from "playwright";
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { inspect } from "./checks.mjs";
import { writeReport } from "./report.mjs";

const args = process.argv.slice(2);
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const named = args.filter((a) => !a.startsWith("--"));
const suites = named.length ? named : ["matrix", "events", "names", "personalization", "typing", "editor", "viewports", "openers", "visual"];
const browserName = opt("browser", "chromium");
const only = opt("templates", "")?.split(",").filter(Boolean);
const [part, parts] = opt("shard", "1/1").split("/").map(Number); // large runs in pieces: --shard=2/4
const out = path.resolve(opt("out", `test-results/template-audit${browserName === "chromium" ? "" : "-" + browserName}`));
const baseline = path.resolve("tests/templates/baseline");
const WIDTHS = [234, 270, 320, 375, 390, 430];
const VIEWPORTS = [[320, 568], [360, 800], [375, 812], [390, 844], [393, 852], [412, 915], [430, 932], [768, 1024], [1024, 1366], [1280, 720], [1366, 768], [1440, 900], [1536, 864], [1920, 1080], [844, 390]];
const NOW = new Date("2027-01-01T10:00:00Z");
const STILL = "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}.invite .card{opacity:1!important;transform:none!important;filter:none!important}";

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "shots"), { recursive: true });

const server = await createServer({ logLevel: "error", server: { port: 5199, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await browsers[browserName].launch();
const rows = [];
const record = (r) => rows.push({ suite: "", template: "", name: "", occasion: "", width: "", scenario: "", nameFit: "", status: r.fails?.length ? "FAIL" : "PASS", issues: (r.fails || []).map((f) => `${f.type}: ${f.detail}`), shot: "", ...r });

async function newPage(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => { let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message.slice(0, 140)));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource|maps\.google|favicon/.test(m.text()) && page.errors.push(m.text().slice(0, 140)));
  // the embedded map is a third-party frame: keep runs offline-safe and fast
  await page.route("**/maps.google.com/**", (r) => r.fulfill({ contentType: "text/html", body: "<body></body>" }));
  return page;
}
const takeErrors = (page) => page.errors.splice(0).map((e) => ({ type: "js-error", detail: e }));
const settle = (page) => page.evaluate(async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  await frame(); await frame(); await document.fonts.ready; await frame(); await frame();
});

async function openHarness(width = 500, still = true) {
  const page = await newPage({ width: Math.max(width, 460), height: 900 });
  await page.goto(`${base}/tests/templates/harness.html`);
  await page.waitForFunction(() => window.harness);
  if (still) await page.addStyleTag({ content: STILL });
  const all = await page.evaluate(() => window.harness.templates);
  const list = (only.length ? all.filter((t) => only.includes(t.id)) : all).filter((_, i) => i % parts === part - 1);
  return { page, list, total: all.length };
}
// load every font once so measurements are never taken with a fallback face
async function warm(page, list) {
  for (const t of list) await page.evaluate((id) => window.harness.render({ id, scenario: "international", width: 390 }), t.id);
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await settle(page);
}

let discovered = 0;
const scenarios = ["short", "normal", "long", "verylong", "international"];

if (suites.includes("matrix")) {
  const { page, list, total } = await openHarness();
  discovered = total;
  await warm(page, list);
  for (const t of list) {
    for (const scenario of scenarios) {
      for (const width of WIDTHS) {
        await page.evaluate((j) => window.harness.render(j), { id: t.id, scenario, width });
        await settle(page);
        const { fails, names } = await page.evaluate(inspect);
        fails.push(...takeErrors(page));
        let shot = "";
        if ((width === 320 && (scenario === "normal" || scenario === "verylong")) || fails.length) {
          shot = `shots/${t.id}-${scenario}-${width}.png`;
          await page.locator("#s-hero, #stage .invite").first().screenshot({ path: path.join(out, shot) }).catch(() => (shot = ""));
        }
        record({ suite: "matrix", template: t.id, name: t.name, occasion: t.occasion, width, scenario, nameFit: names.map((n) => `${n.size}px×${n.lines}`).join(" "), fails, shot });
      }
    }
    process.stdout.write(".");
  }
  // names that reported the problem, typed letter by letter and static, on every template
  for (const t of list) {
    for (const typed of [false, true]) {
      const fails = [];
      let fit = "";
      for (const name1 of ["Raj", "Aarav", "Shreya", "Aishwarya", "Piyusha", "Chandrashekhar", "Krishnamurthy", "Satyam Pandey", "Satyam Adharchandra Pandey"]) {
        await page.evaluate((j) => window.harness.render(j, true), { id: t.id, scenario: "normal", width: 270, name1, typed });
        await settle(page);
        const r = await page.evaluate(inspect);
        fails.push(...r.fails.filter((f) => /name|word-split|outside-card|overflow/.test(f.type)).map((f) => ({ type: f.type, detail: `[${name1}] ${f.detail}` })));
        if (name1 === "Piyusha") fit = `Piyusha ${r.names[0]?.size}px×${r.names[0]?.lines}`;
      }
      record({ suite: "names", template: t.id, name: t.name, occasion: t.occasion, width: 270, scenario: typed ? "typed-names" : "live-typing", nameFit: fit, fails: [...fails, ...takeErrors(page)] });
    }
    // a long name shrinks, deleting it restores the designed size
    const sizeFor = async (name1) => {
      await page.evaluate((j) => window.harness.render(j, true), { id: t.id, scenario: "normal", width: 320, name1, typed: false });
      await settle(page);
      return (await page.evaluate(inspect)).names[0]?.size;
    };
    const first = await sizeFor("Raj"), long = await sizeFor("Chandrashekharan"), again = await sizeFor("Raj");
    record({ suite: "restore", template: t.id, name: t.name, occasion: t.occasion, width: 320, scenario: "type-then-delete", nameFit: `${first} → ${long} → ${again}`, fails: first === again && long <= first ? [] : [{ type: "size-not-restored", detail: `${first}/${long}/${again}` }] });
  }
  await page.context().close();
  console.log(" matrix done");
}

if (suites.includes("events")) {
  const { page, list, total } = await openHarness();
  discovered ||= total;
  await warm(page, list);
  for (const t of list) {
    for (const width of [220, 320, 390, 430]) {
      for (const events of [1, 2, 3, 5, 10]) {
        await page.evaluate((j) => window.harness.render(j), { id: t.id, scenario: "long", width, events });
        await settle(page);
        const fails = (await page.evaluate(inspect)).fails.filter((f) => /partial|date|overflow|outside|off-center|word-split/.test(f.type));
        const ui = await page.evaluate(() => ({ dots: document.querySelectorAll("#stage .swipe-dots button").length, arrows: document.querySelectorAll("#stage .swipe-arrow").length, hint: !!document.querySelector("#stage .swipe-hint") }));
        if (events === 1 && (ui.dots || ui.arrows || ui.hint)) fails.push({ type: "single-event-swipe-ui", detail: JSON.stringify(ui) });
        if (events > 1 && (ui.dots !== events || ui.arrows !== 2)) fails.push({ type: "swipe-ui", detail: JSON.stringify(ui) });
        // the next control moves exactly one card and leaves it whole
        if (events > 1 && width === 320) {
          await page.locator("#stage .swipe-arrow").last().click();
          await page.waitForTimeout(700);
          const moved = await page.evaluate(() => ({ on: [...document.querySelectorAll("#stage .swipe-dots button")].findIndex((b) => b.classList.contains("on")) }));
          if (moved.on !== 1) fails.push({ type: "next-button", detail: `dot ${moved.on}` });
          fails.push(...(await page.evaluate(inspect)).fails.filter((f) => f.type === "partial-slide"));
        }
        record({ suite: "events", template: t.id, name: t.name, occasion: t.occasion, width, scenario: `${events} events`, fails: [...fails, ...takeErrors(page)] });
      }
    }
    process.stdout.write(".");
  }
  await page.context().close();
  console.log("events done");
}

if (suites.includes("names")) {
  const { runNameMatrix } = await import("./names.mjs");
  const { page, list, total } = await openHarness(500, true);
  discovered ||= total;
  await warm(page, list);
  await runNameMatrix({ page, list, record, takeErrors, settle });
  await page.context().close();
  console.log("names done");
}

if (suites.includes("typing")) {
  const { runTyping, runEnvironments } = await import("./names.mjs");
  const { mockApi } = await import("./app.mjs");
  const page = await newPage({ width: 1366, height: 900 });
  await page.goto(`${base}/legal/terms`);
  const picks = await page.evaluate(async (ids) => {
    const { TEMPLATES } = await import("/src/templates/registry.ts");
    const { dataFromTemplate } = await import("/src/lib/templates.ts");
    return TEMPLATES.filter((t) => (ids.length ? ids.includes(t.id) : t.occasion === "graduation")).map((t) => ({ id: t.id, name: t.name, occasion: t.occasion, data: dataFromTemplate(t) }));
  }, only);
  const state = { template: "", data: null };
  await mockApi(page, base, state);
  await runTyping({ page, base, state, picks: picks.map((t) => ({ ...t, focus: "class-of" })), record, takeErrors, out });
  await runEnvironments({ page, base, state, picks, record, takeErrors });
  await page.context().close();
  console.log("typing done");
}

if (suites.includes("personalization")) {
  const { runPersonalization } = await import("./personal.mjs");
  const { page, list, total } = await openHarness(500, true);
  discovered ||= total;
  await warm(page, list);
  await runPersonalization({ page, list, record, takeErrors, settle, out });
  await page.context().close();
  console.log("personalization done");
}

if (suites.includes("openers")) {
  const { page, list, total } = await openHarness(500, false);
  discovered ||= total;
  for (const t of list) {
    if (t.opener === "none") { record({ suite: "openers", template: t.id, name: t.name, occasion: t.occasion, status: "SKIP", scenario: "no opening" }); continue; }
    const fails = [];
    await page.evaluate((j) => window.harness.render(j), { id: t.id, scenario: "verylong", width: 320, opener: true });
    await settle(page);
    const bad = await page.evaluate(() => {
      const o = document.querySelector("#stage .opener");
      if (!o) return "no opener";
      const box = o.getBoundingClientRect();
      return [...o.querySelectorAll(".opener-hint, .opener-guest, .monogram")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1); }).map((e) => e.className).join(",");
    });
    if (bad) fails.push({ type: "opening-layout", detail: bad });
    await page.locator("#stage .opener").click({ position: { x: 10, y: 10 } });
    await page.locator("#stage .opener").waitFor({ state: "detached", timeout: 5000 }).catch(() => fails.push({ type: "opening-stuck", detail: t.opener }));
    record({ suite: "openers", template: t.id, name: t.name, occasion: t.occasion, width: 320, scenario: t.opener, fails: [...fails, ...takeErrors(page)] });
  }
  await page.context().close();
  console.log("openers done");
}

if (suites.includes("visual")) {
  const { page, list, total } = await openHarness();
  discovered ||= total;
  await warm(page, list);
  const update = args.includes("--update-baseline");
  if (update) fs.mkdirSync(baseline, { recursive: true });
  for (const t of list) {
    await page.evaluate((j) => window.harness.render(j), { id: t.id, scenario: "normal", width: 390 });
    await settle(page);
    const png = await page.locator("#s-hero .card-inner").screenshot({ mask: [page.locator(".card-decor, .fx-canvas")] });
    const file = path.join(baseline, `${t.id}-${browserName}.png`);
    const row = { suite: "visual", template: t.id, name: t.name, occasion: t.occasion, width: 390, scenario: "hero-baseline" };
    if (update) { fs.writeFileSync(file, png); record({ ...row, status: "SKIP", issues: ["baseline written, review before committing"] }); continue; }
    if (!fs.existsSync(file)) { record({ ...row, status: "SKIP", issues: ["no approved baseline"] }); continue; }
    const a = PNG.sync.read(fs.readFileSync(file)), b = PNG.sync.read(png);
    const same = a.width === b.width && a.height === b.height;
    const diff = same ? new PNG({ width: a.width, height: a.height }) : null;
    const changed = same ? pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.2 }) / (a.width * a.height) : 1;
    let shot = "";
    if (changed > 0.01) { shot = `shots/${t.id}-visual.png`; fs.writeFileSync(path.join(out, shot), png); }
    record({ ...row, shot, fails: changed > 0.01 ? [{ type: "visual-change", detail: same ? `${(changed * 100).toFixed(1)}% of pixels` : `size ${a.width}×${a.height} → ${b.width}×${b.height}` }] : [] });
  }
  await page.context().close();
  console.log("visual done");
}

if (suites.includes("editor") || suites.includes("viewports")) {
  const { runApp } = await import("./app.mjs");
  await runApp({ base, newPage, record, takeErrors, suites, out, VIEWPORTS });
}

await browser.close();
await server.close();
const summary = writeReport({ out, rows, discovered, browserName });
console.log(JSON.stringify(summary));
process.exit(summary.failed ? 1 : 0);
