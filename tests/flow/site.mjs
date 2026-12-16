// The website as a visitor uses it. Usage: node tests/flow/site.mjs [pages] [gallery] [demo] [custom] [a11y] [viewports] [perf] [browsers] [recovery]
import fs from "node:fs";
import { start } from "./harness.mjs";

const wanted = process.argv.slice(2);
const has = (s) => !wanted.length || wanted.includes(s);
const h = await start({ name: `site-${wanted[0] ?? "all"}`, port: 8794, extra: { SUPPORT_EMAIL: "support@test.local", ADMIN_EMAILS: "admin@test.local" } });
const { call, check, base, sql } = h;

const ROUTES = ["/", "/templates", "/templates/wedding", "/demo/rajwada", "/custom-design", "/legal/terms", "/legal/privacy", "/legal/refunds", "/contact", "/signin"];
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const section = async (name, run) => {
  if (!has(name)) return;
  try { await run(); } catch (e) { check("Run", `${name} completed`, false, e.message.split("\n").slice(0, 2).join(" ")); }
};

const made = (await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data: { occasion: "wedding", name1: "Kabir", name2: "Ananya", events: [{ id: "e1", name: "Haldi" }, { id: "e2", name: "Wedding" }] } } })).json.invite;
sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${made.id}'`);
const chromium = await h.launch();

await section("pages", async () => {
  const page = await h.newPage(chromium, { viewport: { width: 1366, height: 900 } });
  const links = new Set(), missing = [];
  page.on("response", (r) => r.status() >= 400 && r.url().startsWith(base) && !/\/api\/me$/.test(r.url()) && missing.push(`${r.status()} ${r.url().slice(base.length)}`));
  for (const route of ROUTES) {
    const before = h.errors.length, gone = missing.length;
    await page.goto(base + route);
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => ({
      h1: document.querySelectorAll("h1").length,
      broken: [...document.images].filter((i) => i.getAttribute("src") && i.complete && !i.naturalWidth).map((i) => i.getAttribute("src")),
      text: document.body.innerText.match(/lorem ipsum|\bTODO\b|\bTBD\b|\[object Object\]|\bundefined\b|\bNaN\b|@example\.com|localhost/i)?.[0] ?? "",
      links: [...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href")),
    }));
    info.links.forEach((l) => links.add(l.split("#")[0] || "/"));
    check("Public pages", `${route}: renders with a heading`, info.h1 >= 1, info.h1);
    check("Public pages", `${route}: no broken images or missing files`, !info.broken.length && missing.length === gone, [...info.broken, ...missing.slice(gone)].join());
    check("Public pages", `${route}: no leftover placeholder text`, !info.text, info.text);
    check("Public pages", `${route}: no page errors, no sideways scroll`, h.errors.length === before && (await overflow(page)) <= 0, h.errors.slice(before).join() || "overflow");
  }
  const dead = [];
  for (const l of links) {
    if (l.startsWith("/api/") || l.startsWith("/i/")) continue;
    await page.goto(base + l);
    await page.locator("h1, .invite, .editor").first().waitFor({ timeout: 10000 }).catch(() => {});
    if (/page not found|404/i.test(await page.locator("h1").first().textContent({ timeout: 2000 }).catch(() => ""))) dead.push(l);
  }
  check("Public pages", `all ${links.size} internal links lead somewhere`, !dead.length, dead.join());
  await page.goto(`${base}/no-such-page`);
  check("Public pages", "unknown address shows the not-found page", /not found|doesn|lost|404/i.test(await page.locator("body").innerText()));
  await page.goto(`${base}/i/no-such-invite`);
  check("Failure", "unknown invitation explains itself", await page.getByText("Invitation not found").waitFor({ timeout: 8000 }).then(() => true, () => false));
  const draft = (await call("/api/invites", { method: "POST", uid: "host2", body: { template: "rajwada", data: { occasion: "wedding", name1: "Secret", name2: "Draft" } } })).json.invite;
  await page.goto(`${base}/i/${draft.slug}`);
  check("Failure", "unpublished invitation explains itself and shows nothing", (await page.getByText("isn't live yet").waitFor({ timeout: 8000 }).then(() => true, () => false)) && !(await page.locator("body").innerText()).includes("Secret"));
  await page.goto(base + "/templates");
  await page.goto(base + "/legal/terms");
  await page.goBack();
  await page.waitForURL("**/templates");
  await page.locator(".tpl-card").first().waitFor();
  const back = new URL(page.url()).pathname;
  await page.goForward();
  await page.waitForURL("**/legal/terms");
  await page.reload();
  check("Public pages", "back, forward and refresh", back === "/templates" && new URL(page.url()).pathname === "/legal/terms" && (await page.locator("h1").count()) > 0, back);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/");
  const menu = page.locator("header button[aria-expanded]").first();
  if (await menu.count()) {
    await menu.click();
    check("Public pages", "mobile menu opens with links", (await page.locator("header a:visible, nav a:visible").count()) >= 3);
  } else check("Public pages", "mobile header links visible", (await page.locator("header a:visible").count()) >= 2);
  for (const route of ["/dashboard", "/custom-design", "/my-designs", "/admin/custom-designs"]) {
    await page.goto(base + route);
    await page.waitForTimeout(1200);
    check("Auth", `signed out at ${route}: nothing private shown`, !(await page.locator("body").innerText()).includes("Kabir"));
  }
});

await section("gallery", async () => {
  const page = await h.newPage(chromium, { viewport: { width: 1366, height: 900 } });
  const counts = Object.fromEntries(fs.readdirSync("src/templates", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => [d.name, fs.readdirSync(`src/templates/${d.name}`).filter((f) => f.endsWith(".tsx")).length]));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const cards = async () => { await page.waitForTimeout(350); return page.locator(".tpl-card").count(); };
  await page.goto(`${base}/templates`);
  await page.locator(".tpl-card").first().waitFor();
  check("Gallery", `all ${total} templates listed`, (await cards()) === total, await cards());
  for (const [occasion, n] of Object.entries(counts)) {
    await page.goto(`${base}/templates/${occasion}`);
    await page.locator(".tpl-card").first().waitFor();
    check("Gallery", `${occasion} filter shows ${n}`, (await cards()) === n, await cards());
  }
  await page.goto(`${base}/templates?q=rajwada`);
  await page.locator(".tpl-card").first().waitFor();
  check("Gallery", "search by name", (await cards()) === 1, await cards());
  await page.goto(`${base}/templates?q=zzzzqqq`);
  check("Gallery", "empty result offers a way out", await page.getByRole("button", { name: "Clear Filters" }).waitFor({ timeout: 6000 }).then(() => true, () => false));
  await page.getByRole("button", { name: "Clear Filters" }).click();
  check("Gallery", "clearing filters restores everything", (await cards()) === total, await cards());
  for (const [label, query] of [["tradition", "tradition=Hindu"], ["style", "style=Floral"], ["combined", "tradition=Hindu&style=Royal"], ["sort", "sort=newest"]]) {
    await page.goto(`${base}/templates?${query}`);
    await page.locator(".tpl-card, .gal-state").first().waitFor();
    const n = await cards();
    check("Gallery", `${label} filter applies and survives refresh`, (label === "sort" ? n === total : n < total) && (await page.reload(), await page.locator(".tpl-card, .gal-state").first().waitFor(), (await cards()) === n), n);
  }
  await page.goto(`${base}/templates`);
  await page.locator(".tpl-card").first().waitFor();
  let sum = 0;
  for (const name of ["Ruby & Maroon", "Blush & Rose", "Gold & Saffron", "Emerald & Sage", "Sapphire & Teal", "Amethyst", "Ivory & Ink", "Midnight"]) {
    await page.locator(".cw-open:visible").first().click();
    const seg = page.locator(`.cw-seg[aria-label^="${name},"]`);
    const promised = Number((await seg.getAttribute("aria-label")).match(/\d+/)[0]);
    await seg.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    const shown = await cards();
    sum += shown;
    check("Colour wheel", `${name}: keyboard selects, count matches, address keeps it`, shown === promised && /colour=/.test(page.url()), `${shown}/${promised} ${page.url()}`);
  }
  check("Colour wheel", "families cover every template", sum >= total, sum);
  const picked = page.url(), n = await cards();
  await page.reload();
  await page.locator(".tpl-card").first().waitFor();
  check("Colour wheel", "selection survives refresh", (await cards()) === n && page.url() === picked);
  await page.locator("a[href^='/demo/']").first().click();
  await page.waitForURL("**/demo/**");
  await page.goBack();
  await page.waitForURL("**colour=**", { timeout: 8000 }).catch(() => {});
  check("Colour wheel", "browser Back from a preview restores the selection", page.url() === picked, page.url());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/templates`);
  await page.locator(".cw-open:visible").first().click();
  await page.waitForTimeout(800);
  const sheet = await page.locator(".cw-panel").boundingBox();
  await page.screenshot({ path: `${h.out}/colour-sheet.png` });
  check("Colour wheel", "phone: opens as a bottom sheet that fits", !!sheet && sheet.width >= 360 && sheet.y + sheet.height <= 846, JSON.stringify(sheet));
  await page.keyboard.press("Escape");
  await page.locator(".tpl-fav").first().click();
  await page.reload();
  await page.locator(".tpl-card").first().waitFor();
  check("Gallery", "saved heart is remembered", (await page.locator(".tpl-fav[aria-pressed='true']").count()) === 1);
  check("Colour wheel", "saved invitation colours are untouched", !JSON.stringify((await call(`/api/invites/${made.id}`, { uid: "host1" })).json.invite.data.palette).includes("undefined"));
});

await section("demo", async () => {
  const context = { viewport: { width: 1366, height: 900 }, recordVideo: { dir: `${h.out}/video`, size: { width: 1366, height: 900 } } };
  const page = await h.newPage(chromium, context);
  await page.addInitScript(() => { window.__played = 0; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__played++; return p.call(this); }; });
  await page.goto(base + "/");
  const screen = page.locator(".phone-hero .phone-screen");
  const opener = screen.locator(".opener");
  await screen.waitFor();
  await screen.scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, 0));
  const label = () => page.locator(".pp-label").textContent();
  const first = await label();
  let cycles = 0, moved = 0, closed = true;
  for (const t0 = Date.now(); Date.now() - t0 < 150_000 && cycles < 3; await page.waitForTimeout(400)) {
    const now = (await opener.count()) > 0;
    if (closed && !now) cycles++;
    closed = now;
    moved = Math.max(moved, await screen.evaluate((el) => Math.max(el.scrollTop, ...[...el.querySelectorAll("*")].map((x) => x.scrollTop))));
  }
  check("Homepage demo", "opens by itself and loops three full cycles", cycles >= 3, cycles);
  check("Homepage demo", "scrolls inside the phone", moved > 100, moved);
  check("Homepage demo", "the page itself does not scroll", (await page.evaluate(() => scrollY)) === 0);
  check("Homepage demo", "stays on the chosen occasion (your instruction)", (await label()) === first, await label());
  check("Homepage demo", "silent: no audio started", (await page.evaluate(() => window.__played)) === 0);
  check("Homepage demo", "no tap-to-open instruction", !(await screen.locator(".opener-hint").count()));
  const notes = page.locator(".pp-notes");
  await opener.waitFor({ state: "detached", timeout: 20000 }).catch(() => {});
  check("Homepage demo", "notifications leave once opened", /is-hidden/.test(await notes.getAttribute("class")) || (await opener.count()) > 0);
  await page.getByRole("button", { name: "Pause the demo" }).click();
  await page.waitForTimeout(500);
  const html = async () => screen.evaluate((el) => `${el.dataset.step}:${el.querySelector(".opener") ? 1 : 0}:${el.scrollTop}`);
  const frozen = await html();
  await page.waitForTimeout(4000);
  check("Homepage demo", "pause holds", (await html()) === frozen, `${frozen} → ${await html()}`);
  await page.getByRole("button", { name: "Play the demo" }).click();
  await page.waitForTimeout(5000);
  check("Homepage demo", "resume continues", (await html()) !== frozen);
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("Performance.enable"); const m = (await cdp.send("Performance.getMetrics")).metrics; const g = (n) => m.find((x) => x.name === n).value; return { mb: g("JSHeapUsedSize") / 1048576, listeners: g("JSEventListeners"), nodes: g("Nodes") }; };
  const before = await heap();
  const total = await page.locator(".pp-dot").count();
  for (let i = 0; i < 10; i++) { await page.getByRole("button", { name: "Replay this invitation" }).click(); await page.waitForTimeout(250); }
  check("Homepage demo", "ten replays", (await screen.locator(".invite").count()) === 1);
  for (let i = 0; i < 20; i++) { await page.getByRole("button", { name: i % 4 === 3 ? "Previous occasion" : "Next occasion" }).click(); await page.waitForTimeout(350); }
  check("Homepage demo", "twenty changes, one invitation on screen", (await screen.locator(".invite").count()) === 1 && (await screen.locator(".invite").isVisible()));
  const blank = [];
  for (let i = 0; i < total; i++) {
    await page.locator(".pp-dot").nth(i).click();
    const ok = await screen.locator(".invite .opener").waitFor({ state: "detached", timeout: 12000 }).then(() => true, () => false);
    const name = (await screen.locator(".card-hero .name").first().textContent().catch(() => "")) || "";
    if (!ok || !name.trim()) blank.push(await label());
  }
  check("Homepage demo", `all ${total} occasions open and show a name`, !blank.length, blank.join());
  await page.waitForTimeout(1500);
  const after = await heap();
  check("Performance", `memory after 30+ switches: ${before.mb.toFixed(0)}→${after.mb.toFixed(0)} MB, listeners ${before.listeners}→${after.listeners}`, after.mb < before.mb * 2 && after.listeners < before.listeners + 150, JSON.stringify({ before, after }));
  await page.locator(".pp-dot").first().click();
  await screen.locator(".invite .opener").waitFor({ state: "detached", timeout: 12000 }).catch(() => {});
  const depth = () => screen.evaluate((el) => Math.max(el.scrollTop, ...[...el.querySelectorAll("*")].map((x) => x.scrollTop)));
  await screen.hover();
  const at = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 250);
  await page.waitForTimeout(900);
  const d1 = await depth();
  await page.mouse.wheel(0, -120);
  await page.waitForTimeout(900);
  const d2 = await depth();
  check("Homepage demo", "manual scrolling moves the invitation, not the page", d2 !== d1 && (await page.evaluate(() => scrollY)) === at, JSON.stringify({ d1, d2, page: await page.evaluate(() => scrollY) }));
  await page.context().close();
});

await section("custom", async () => {
  const page = await h.newPage(chromium, { uid: "host1", viewport: { width: 390, height: 844 } });
  await page.goto(`${base}/custom-design?template=rajwada`);
  await page.locator(".cf-card").waitFor();
  const next = () => page.locator(".cf-card button[type=submit]").click();
  await next();
  check("Custom design", "missing required fields are pointed out", (await page.locator(".cf-card [aria-invalid='true'], .cf-card .cf-error").count()) > 0);
  const fill = async (label, value) => page.getByLabel(label, { exact: false }).first().fill(value);
  await fill("Full name", "Asha Rao"); await fill("Email address", "asha@test.local"); await fill("Phone number", "+91 98765 43210"); await fill("Country", "India");
  await next();
  await page.getByLabel("Event type").selectOption("wedding");
  await fill("Event name", "Asha and Dev"); await fill("Names to appear", "Asha & Dev"); await fill("Preferred invitation language", "English");
  const soon = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel("Event date").fill(soon);
  check("Custom design", "an event within seven days is warned about", await page.locator(".cf-note").first().isVisible().catch(() => false));
  await page.reload();
  await page.locator(".cf-card").waitFor();
  check("Custom design", "draft survives a refresh", (await page.locator("body").innerText()).length > 0 && (await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).includes("Asha"));
  for (let i = 0; i < 6 && !(await page.locator(".cf-facts").count()); i++) {
    const name = page.getByLabel("Full name");
    if (await name.count()) { if (!(await name.inputValue())) await name.fill("Asha Rao"); }
    const type = page.getByLabel("Event type");
    if (await type.count() && !(await type.inputValue())) await type.selectOption("wedding");
    const style = page.locator(".cf-chips button, .cf-chips label").first();
    if (await style.count()) await style.click().catch(() => {});
    if (await page.getByLabel("Selected template").count()) check("Custom design", "chosen template is prefilled", (await page.getByLabel("Selected template").inputValue()) === "rajwada");
    for (const box of await page.locator(".cf-card input[type=checkbox]").all()) {
      const text = await box.evaluate((e) => e.closest("label")?.textContent || "");
      if (/understand|agree|confirm that|acknowledg|I have/i.test(text)) await box.check().catch(() => {});
    }
    await next().catch(() => {});
    await page.waitForTimeout(700);
  }
  const done = await page.locator(".cf-facts").count();
  check("Custom design", "submitted through the form with a reference and delivery date", !!done && /EI-[0-9A-F]{8}/.test(await page.locator("body").innerText()), (await page.locator(".cf-card").innerText().catch(() => "")).slice(0, 250));
  await page.screenshot({ path: `${h.out}/custom-confirmation.png`, fullPage: true });
  await page.goto(`${base}/my-designs`);
  check("Custom design", "appears in My Custom Designs", await page.getByText("Asha and Dev").first().waitFor({ timeout: 8000 }).then(() => true, () => false));
  const admin = await h.newPage(chromium, { uid: "admin1", viewport: { width: 1366, height: 900 } });
  await admin.goto(`${base}/admin/custom-designs`);
  await admin.waitForTimeout(2500);
  const listText = await admin.locator("body").innerText();
  await admin.screenshot({ path: `${h.out}/admin-list.png` });
  check("Custom design", "admin page lists it", /Asha/i.test(listText), listText.slice(0, 250).replace(/\n/g, " "));
});

await section("a11y", async () => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const summary = [];
  for (const [route, uid] of [["/"], ["/templates"], ["/demo/rajwada"], ["/custom-design", "host1"], ["/legal/terms"], ["/contact"], ["/dashboard", "host1"], [`/dashboard/${made.id}`, "host1"], [`/edit/${made.id}`, "host1"], [`/i/${made.slug}`], [`/i/${made.slug}?to=Meera`]]) {
    const page = await h.newPage(chromium, { uid, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await page.goto(base + route);
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    if (route.includes("?to=")) await page.locator(".opener").click({ position: { x: 6, y: 6 } }).catch(() => {});
    await page.waitForTimeout(1800);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    summary.push({ route, violations: violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")) })) });
    check("Accessibility", `${route.replace(made.id, ":id").replace(made.slug, ":slug")}: no serious or critical axe violations`, !serious.length, serious.map((v) => `${v.id}×${v.nodes.length} ${v.nodes[0].target.join(" ")}`).join("; "));
    await page.context().close();
  }
  fs.writeFileSync(`${h.out}/axe.json`, JSON.stringify(summary, null, 2));
  const page = await h.newPage(chromium);
  await page.goto(`${base}/i/${made.slug}`);
  await page.locator(".welcome-card").waitFor();
  await page.getByPlaceholder("Enter your name").focus();
  await page.keyboard.type("Keyboard Guest");
  await page.keyboard.press("Enter");
  check("Accessibility", "invitation can be accepted with the keyboard alone", await page.locator(".opener .og-name").waitFor({ timeout: 6000 }).then(() => true, () => false));
});

await section("viewports", async () => {
  const SIZES = [[320, 568], [360, 800], [375, 812], [390, 844], [393, 852], [412, 915], [430, 932], [844, 390], [768, 1024], [820, 1180], [1024, 1366], [1280, 720], [1366, 768], [1440, 900], [1536, 864], [1920, 1080], [2560, 1440], [683, 384]];
  const pages = [["/"], ["/templates"], ["/demo/rajwada"], ["/custom-design", "host1"], ["/dashboard", "host1"], [`/dashboard/${made.id}`, "host1"], [`/edit/${made.id}`, "host1"], [`/i/${made.slug}`], [`/i/${made.slug}?to=The%20Sharma%20Family`], ["/legal/privacy"]];
  const bad = {};
  for (const [route, uid] of pages) {
    const page = await h.newPage(chromium, { uid, reducedMotion: "reduce" });
    await page.goto(base + route);
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(180);
      const over = await overflow(page);
      if (over > 0) (bad[route] ??= []).push(`${width}×${height}:+${over}`);
    }
    check("Responsive", `${route.replace(made.id, ":id").replace(made.slug, ":slug")}: no sideways scroll at ${SIZES.length} sizes (incl. landscape and 200% zoom equivalent)`, !bad[route], bad[route]?.join());
    await page.context().close();
  }
});

await section("perf", async () => {
  const table = [];
  const measure = async (route, uid, slow) => {
    const page = await h.newPage(chromium, { uid, viewport: { width: 390, height: 844 } });
    if (slow) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    await page.addInitScript(() => {
      window.__v = { lcp: 0, cls: 0, inp: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__v.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__v.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__v.inp = Math.max(window.__v.inp, e.duration)))).observe({ type: "event", durationThreshold: 16, buffered: true });
    });
    await page.goto(base + route, { timeout: 60000 });
    await page.waitForLoadState("networkidle", { timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.mouse.click(5, 400);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(500);
    const v = await page.evaluate(() => ({ ...window.__v, kb: Math.round(performance.getEntriesByType("resource").reduce((n, r) => n + r.transferSize, 0) / 1024), requests: performance.getEntriesByType("resource").length }));
    const label = `${route.replace(made.id, ":id").replace(made.slug, ":slug")}${slow ? " (slow 4G, 4× CPU)" : ""}`;
    table.push({ route: label, lcpMs: Math.round(v.lcp), cls: +v.cls.toFixed(3), inpMs: Math.round(v.inp), kb: v.kb, requests: v.requests });
    if (!slow) check("Performance", `${label}: LCP ≤ 2.5s, CLS ≤ 0.1, input ≤ 200ms (local lab)`, v.lcp <= 2500 && v.cls <= 0.1 && v.inp <= 200, JSON.stringify(table.at(-1)));
    else check("Performance", `${label}: layout stays stable (CLS ≤ 0.1)`, v.cls <= 0.1, JSON.stringify(table.at(-1)));
    await page.context().close();
  };
  for (const [route, uid] of [["/"], ["/templates"], ["/demo/rajwada"], [`/i/${made.slug}`], [`/edit/${made.id}`, "host1"], ["/dashboard", "host1"], ["/custom-design", "host1"]]) await measure(route, uid);
  for (const route of ["/", `/i/${made.slug}`]) await measure(route, undefined, true);
  const times = [];
  for (let i = 0; i < 10; i++) { const t = performance.now(); await call(`/api/public/${made.slug}?seen=1`); times.push(performance.now() - t); }
  table.push({ route: "API /api/public (local, median)", lcpMs: Math.round(times.sort((a, b) => a - b)[5]) });
  fs.writeFileSync(`${h.out}/perf.json`, JSON.stringify(table, null, 2));
  console.table(table);
});

await section("browsers", async () => {
  for (const type of ["firefox", "webkit"]) {
    const browser = await h.launch(type);
    const before = h.errors.length;
    const visit = async (uid, viewport = { width: 390, height: 844 }) => h.newPage(browser, { uid, viewport });
    let page = await visit();
    await page.goto(base + "/");
    await page.locator(".phone-hero").scrollIntoViewIfNeeded();
    check("Browsers", `${type}: homepage phone opens by itself`, await page.locator(".phone-hero .invite .opener").waitFor({ state: "detached", timeout: 30000 }).then(() => true, () => false));
    check("Browsers", `${type}: homepage has no sideways scroll`, (await overflow(page)) <= 0);
    await page.goto(base + "/templates/birthday");
    check("Browsers", `${type}: gallery lists designs`, await page.locator(".tpl-card").first().waitFor({ timeout: 15000 }).then(() => true, () => false));
    await page.goto(`${base}/i/${made.slug}`);
    await page.getByPlaceholder("Enter your name").fill("Satyam Pandey", { timeout: 20000 });
    await page.getByRole("button", { name: "Accept Invitation" }).click();
    await page.locator(".opener").waitFor({ state: "detached", timeout: 25000 });
    await page.locator(".rsvp-form > button.pill-strong").click();
    check("Browsers", `${type}: guest accepts and replies`, await page.locator(".rsvp-done").waitFor({ timeout: 15000 }).then(() => true, () => false));
    page = await visit("host1", { width: 1366, height: 900 });
    await page.goto(`${base}/edit/${made.id}`);
    check("Browsers", `${type}: editor and share panel load`, await page.getByText("Your invitation is live!").waitFor({ timeout: 25000 }).then(() => true, () => false));
    check("Browsers", `${type}: no page errors`, h.errors.length === before, h.errors.slice(before).join(" | "));
    await browser.close();
  }
});

await section("recovery", async () => {
  const page = await h.newPage(chromium, { uid: "host1", viewport: { width: 1366, height: 900 } });
  await page.goto(`${base}/edit/${made.id}`);
  await page.locator(".ed-body").waitFor();
  await page.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true)));
  const name = page.locator("details.ed-group").filter({ has: page.locator("input[type=time]") }).first().locator("input").first();
  const stored = async () => (await call(`/api/invites/${made.id}`, { uid: "host1" })).json.invite.data.name1;
  await page.context().setOffline(true);
  await name.fill("Offline Edit");
  check("Failure", "offline: the editor says it could not save", await page.locator(".save-state", { hasText: "Couldn't save" }).waitFor({ timeout: 8000 }).then(() => true, () => false));
  await page.context().setOffline(false);
  await page.waitForTimeout(8000);
  check("Failure", "back online: the change is saved without retyping", (await stored()) === "Offline Edit", await stored());
  await name.click();
  await name.press("Control+a");
  await name.pressSequentially("Typed then left");
  let warned = false;
  page.on("dialog", async (d) => { warned = true; await d.dismiss(); });
  await page.goto(`${base}/dashboard`, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(2500);
  check("Failure", "leaving straight after typing: warned or saved", warned || (await stored()) === "Typed then left", await stored());
  const a = await h.newPage(chromium, { uid: "host1", viewport: { width: 1366, height: 900 } });
  const b = await h.newPage(chromium, { uid: "host1", viewport: { width: 1366, height: 900 } });
  for (const p of [a, b]) { await p.goto(`${base}/edit/${made.id}`); await p.locator(".ed-body").waitFor(); await p.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true))); }
  const field = (p, label) => p.locator(".ed-body").getByLabel(label, { exact: false }).first();
  await field(a, "venue").fill("Venue from tab A");
  await a.waitForTimeout(2500);
  await field(b, "address").fill("Address from tab B");
  await b.waitForTimeout(2500);
  const data = (await call(`/api/invites/${made.id}`, { uid: "host1" })).json.invite.data;
  check("Failure", "two tabs: an older tab does not overwrite newer edits", data.venueName === "Venue from tab A", data.venueName);
  check("Failure", "two tabs: the older tab is told to reload", await b.getByRole("button", { name: "Reload" }).waitFor({ timeout: 6000 }).then(() => true, () => false));
});

if (has("pages") || has("demo")) check("Run", "no unexpected page errors", !h.errors.length, h.errors.slice(0, 5).join(" | "));
await h.finish();
