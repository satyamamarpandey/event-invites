// Welcome screen: settings, editor, uploads, guest journey, music, returning guests, every template with real names.
// Usage: node tests/flow/welcome.mjs            feature checks
//        node tests/flow/welcome.mjs --names=1/3  every template x 8 names (sharded)
import fs from "node:fs";
import { start } from "./harness.mjs";
import { splashLayout } from "./welcome-layout.mjs";

const namesArg = process.argv.find((a) => a.startsWith("--names="))?.split("=")[1];
const h = await start({ name: namesArg ? `welcome-names-${namesArg.replace("/", "of")}` : "welcome", port: namesArg ? 8792 : 8793 });
const { call, check, base, sql } = h;
const NAMES = ["Raj", "Satyam", "Piyusha", "Satyam Pandey", "Satyam Adharchandra Pandey", "Satyam & Roshini", "Mr. and Mrs. Sharma", "The Sharma Family"];
const WELCOME = { enabled: true, artwork: "monogram", imageUrl: "", shape: "circle", size: "medium", position: { x: 50, y: 50, zoom: 1 }, monogram: "", greeting: "Especially for", message: "", showMessage: true, animation: "fade", duration: 3, border: true, shadow: true };
const templates = [...fs.readdirSync("src/templates", { withFileTypes: true })].filter((d) => d.isDirectory())
  .flatMap((d) => fs.readdirSync(`src/templates/${d.name}`).filter((f) => f.endsWith(".tsx")).map((f) => ({ occasion: d.name, id: f.slice(0, -4) })));

// pictures and a song served in place of Google Drive
const ASSETS = {
  "wl-logo": { type: "image/png", body: fs.readFileSync("public/android-chrome-512x512.png") },
  "wl-photo": { type: "image/jpeg", body: fs.readFileSync("qa/screenshots/anniversary.jpg") },
  "wl-song": { type: "audio/wav", body: wav(6) },
};
function wav(seconds) {
  const rate = 8000, n = rate * seconds, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((i / rate) * 2 * Math.PI * 440) * 2000), 44 + i * 2);
  return b;
}
const serveMedia = (page) => page.route(/\/media\/wl-[\w-]+$/, (r) => {
  const a = ASSETS[new URL(r.request().url()).pathname.split("/").pop()];
  return a ? r.fulfill({ status: 200, contentType: a.type, body: a.body }) : r.fulfill({ status: 404, body: "" });
});

const make = async (template, occasion, extra = {}) => {
  const r = await call("/api/invites", { method: "POST", uid: "host1", body: { template, data: { occasion, name1: "Kabir", name2: occasion === "wedding" || occasion === "engagement" || occasion === "anniversary" ? "Ananya" : "", ...extra } } });
  sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${r.json.invite.id}'`);
  return r.json.invite;
};
const dataOf = async (id) => (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite.data;
const setWelcome = async (id, patch) => {
  const data = await dataOf(id);
  return call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body: { data: { ...data, welcome: { ...(data.welcome ?? WELCOME), ...patch } } } });
};
const guestPage = async (browser, opts = {}) => { const p = await h.newPage(browser, opts); await serveMedia(p); return p; };
const accept = async (page, slug, name) => {
  await page.goto(`${base}/i/${slug}`);
  await page.getByPlaceholder("Enter your name").fill(name);
  await page.getByRole("button", { name: "Accept Invitation" }).click();
};

try {
  const browser = await h.launch();
  if (namesArg) await namesMatrix(browser);
  else await feature(browser);
} catch (e) {
  check("Run", "suite completed", false, e.stack?.split("\n").slice(0, 3).join(" ") ?? e.message);
}
await h.finish();

async function namesMatrix(browser) {
  const [part, parts] = namesArg.split("/").map(Number);
  const viewports = { phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1366, height: 768 } };
  const firstOfOccasion = new Set(templates.filter((t, i) => templates.findIndex((x) => x.occasion === t.occasion) === i).map((t) => t.id));
  for (const [i, t] of templates.entries()) {
    if (i % parts !== part - 1) continue;
    // made through the app, so the invitation carries the template's own colours and fonts
    const host = await h.newPage(browser, { uid: "host1" });
    await host.goto(`${base}/new/${t.id}`);
    await host.waitForURL(/\/edit\//, { timeout: 20000 });
    const id = host.url().split("/edit/")[1].split("?")[0];
    await host.context().close();
    const data = await dataOf(id);
    await call(`/api/invites/${id}`, { method: "PATCH", uid: "host1", body: { data: { ...data, name1: "Kabir", name2: data.nameMode === "couple" ? "Ananya" : "", welcome: { ...WELCOME, artwork: i % 2 ? "template" : "monogram", duration: 5 } } } });
    sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${id}'`);
    const inv = (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite;
    const sizes = firstOfOccasion.has(t.id) ? Object.keys(viewports) : ["phone"];
    for (const vp of sizes) {
      const page = await guestPage(browser, { viewport: viewports[vp], reducedMotion: "reduce" });
      const fails = [];
      for (const name of NAMES) {
        // a link addressed to the guest greets them straight away
        await page.goto(`${base}/i/${inv.slug}?to=${encodeURIComponent(name)}`);
        await page.locator(".ws-open-name").waitFor({ timeout: 15000 });
        // the heading font is fetched when the screen first draws; the name is fitted again once it arrives
        await page.waitForFunction(() => document.fonts.check(`20px ${getComputedStyle(document.querySelector(".ws-open-name")).fontFamily.split(",")[0]}`), null, { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(250);
        const shown = (await page.locator(".ws-open-name").textContent())?.trim();
        if (shown !== name) fails.push(`${name}: shows "${shown}"`);
        const r = await page.evaluate(splashLayout);
        if (r.fails.length) fails.push(`${name}: ${r.fails.join(", ")}`);
        if (name === "Satyam Adharchandra Pandey") await page.screenshot({ path: `${h.out}/${t.id}-${vp}.jpg`, type: "jpeg", quality: 55 });
      }
      await page.context().close();
      check("Welcome names", `${t.occasion}/${t.id} @ ${vp}`, !fails.length, fails.slice(0, 4).join(" | "));
    }
  }
}

async function feature(browser) {
  /* ---------- data model and backward compatibility ---------- */
  const old = await make("rajwada", "wedding");
  check("Data", "an invitation saved without a welcome screen keeps none", (await dataOf(old.id)).welcome === undefined);
  await call(`/api/invites/${old.id}`, { method: "PATCH", uid: "host1", body: { data: { ...(await dataOf(old.id)), name1: "Kabeer" } } });
  check("Data", "editing an older invitation does not add one", (await dataOf(old.id)).welcome === undefined);
  const evil = { enabled: true, artwork: "script", imageUrl: "https://evil.example/x.png", shape: "star", size: "huge", position: { x: 500, y: -4, zoom: 40 }, monogram: "ABCDEFGH", greeting: "x".repeat(300), message: "y".repeat(900), animation: "spin", duration: 60, border: "yes" };
  await setWelcome(old.id, evil);
  const cleaned = (await dataOf(old.id)).welcome;
  check("Data", "malformed settings are corrected on save", cleaned && cleaned.artwork === "monogram" && cleaned.imageUrl === "" && cleaned.shape === "circle" && cleaned.size === "medium" && cleaned.position.x === 100 && cleaned.position.y === 0 && cleaned.position.zoom === 3 && cleaned.monogram.length === 4 && cleaned.greeting.length === 60 && cleaned.message.length === 200 && cleaned.animation === "fade" && cleaned.duration === 3, JSON.stringify(cleaned));
  await setWelcome(old.id, { enabled: false });
  const legacy = await guestPage(browser);
  await accept(legacy, old.slug, "Meera");
  check("Compatibility", "without a welcome screen the opening greets the guest as before", (await legacy.locator(".opener .og-name").textContent({ timeout: 5000 }).catch(() => "")) === "Meera" && !(await legacy.locator(".welcome-splash").count()));
  await legacy.context().close();

  /* ---------- uploads ---------- */
  const up = (form, kind = "welcome", uid = "host1", id = old.id) => call(`/api/invites/${id}/upload?kind=${kind}`, { method: "POST", uid, form });
  const file = (bytes, type, name = "x") => { const f = new FormData(); f.set("file", new Blob([bytes], { type }), name); return f; };
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBPVP8 "), Buffer.alloc(32)]);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
  check("Upload", "text pretending to be a PNG is refused", (await up(file("hello", "image/png"))).status === 400);
  check("Upload", "GIF is refused", (await up(file("GIF89a", "image/gif"))).status === 400);
  check("Upload", "SVG is refused", (await up(file("<svg/>", "image/svg+xml"))).status === 400);
  check("Upload", "over 10 MB is refused", (await up(file(Buffer.concat([png, Buffer.alloc(11 * 1024 * 1024)]), "image/png"))).status === 413);
  for (const [label, bytes, type] of [["PNG", png, "image/png"], ["JPG", jpg, "image/jpeg"], ["WebP", webp, "image/webp"]]) {
    const r = await up(file(bytes, type));
    // with no Google account behind the test host, a valid picture stops at the Drive step
    check("Upload", `${label} passes validation and goes to Google Drive`, r.status === 409 && r.json.code === "DRIVE_NOT_CONNECTED", `${r.status} ${r.text.slice(0, 120)}`);
  }
  check("Upload", "another host cannot upload to this invitation", (await up(file(png, "image/png"), "welcome", "host2")).status === 404);
  check("Upload", "unknown upload kind refused", (await up(file(png, "image/png"), "evil")).status === 400);

  /* ---------- guest journey ---------- */
  const inv = await make("rajwada", "wedding", { welcome: WELCOME, music: { url: "/media/wl-song", name: "Song" } });
  // recorded: name entry, welcome, opening, invitation
  const g = await guestPage(browser, { recordVideo: { dir: `${h.out}/video`, size: { width: 390, height: 844 } } });
  await g.goto(`${base}/i/${inv.slug}`);
  await g.locator(".welcome-card").waitFor();
  await g.waitForTimeout(800);
  await g.getByPlaceholder("Enter your name").fill("Satyam Pandey");
  const t0 = Date.now();
  await g.getByRole("button", { name: "Accept Invitation" }).click();
  await g.locator(".welcome-splash").waitFor({ timeout: 3000 });
  check("Journey", "accepting shows the welcome screen with the guest's name", (await g.locator(".ws-open-name").textContent()) === "Satyam Pandey");
  check("Journey", "greeting and default message", (await g.locator(".ws-greeting").textContent()) === "Especially for" && (await g.locator(".ws-message").textContent()) === "With love, Kabir & Ananya");
  check("Journey", "automatic monogram KA", (await g.locator(".ws-monogram").textContent()) === "KA");
  check("Journey", "the opening does not repeat the name", (await g.locator(".opener .og-name").count()) === 0);
  check("Journey", "opening the invitation is not an RSVP", (await call(`/api/invites/${inv.id}/responses`, { uid: "host1" })).json.rsvps.length === 0);
  await g.waitForTimeout(700);
  const song1 = await g.evaluate(() => { const a = [...document.querySelectorAll("audio")]; if (a[0]) a[0].dataset.tag = "first"; return { count: a.length, playing: a.filter((x) => !x.paused).length, at: a[0]?.currentTime ?? 0 }; });
  check("Music", "song starts with the welcome screen (one track)", song1.count === 1 && song1.playing === 1, JSON.stringify(song1));
  await g.waitForTimeout(1800);
  await g.screenshot({ path: `${h.out}/journey-1-welcome.jpg`, type: "jpeg", quality: 70 });
  await g.locator(".welcome-splash").waitFor({ state: "detached", timeout: 5000 });
  const gone = Date.now() - t0;
  check("Journey", "3-second welcome lasts about 3 seconds plus its fade", gone > 3000 && gone < 4800, `${gone} ms`);
  await g.screenshot({ path: `${h.out}/journey-2-opening.jpg`, type: "jpeg", quality: 70 });
  const auto = await g.locator(".opener").waitFor({ state: "detached", timeout: 6000 }).then(() => true, () => false);
  check("Journey", "the template's opening plays by itself, no extra tap", auto);
  await g.waitForTimeout(600);
  await g.screenshot({ path: `${h.out}/journey-3-invitation.jpg`, type: "jpeg", quality: 70 });
  check("Journey", "the invitation greets the same guest", (await g.locator(".guest-greeting strong").textContent()) === "Satyam Pandey");
  const song2 = await g.evaluate(() => { const a = [...document.querySelectorAll("audio")]; return { count: a.length, same: a[0]?.dataset.tag === "first", playing: a.filter((x) => !x.paused).length, at: a[0]?.currentTime ?? 0 }; });
  check("Music", "the same song keeps playing into the invitation, not restarted", song2.count === 1 && song2.same && song2.playing === 1 && song2.at > song1.at + 1.5, `${JSON.stringify(song1)} -> ${JSON.stringify(song2)}`);
  await g.locator(".music-btn").click();
  check("Music", "guest can pause the music", await g.evaluate(() => document.querySelector("audio").paused));

  // returning visitor: remembered name, welcomed again, then taps to open (the tap may start the song)
  await g.reload();
  await g.locator(".welcome-splash").waitFor({ timeout: 8000 });
  check("Returning", "remembered guest is welcomed by name without typing it", (await g.locator(".ws-open-name").textContent()) === "Satyam Pandey" && !(await g.locator(".welcome-card").count()));
  await g.locator(".welcome-splash").waitFor({ state: "detached", timeout: 6000 });
  await g.waitForTimeout(1500);
  check("Returning", "then waits for a tap on the opening", (await g.locator(".opener").count()) === 1);
  await g.locator(".opener").click({ position: { x: 6, y: 6 } });
  check("Returning", "the tap opens the invitation", await g.locator(".opener").waitFor({ state: "detached", timeout: 6000 }).then(() => true, () => false));
  await g.getByRole("button", { name: "Edit my name" }).click();
  await g.getByPlaceholder("Enter your name").fill("Roshini Dolla");
  await g.getByRole("button", { name: "Accept Invitation" }).click();
  check("Returning", "changing the name welcomes the new name", (await g.locator(".ws-open-name").textContent({ timeout: 3000 }).catch(() => "")) === "Roshini Dolla");
  const video = g.video();
  await g.context().close();
  if (video) fs.renameSync(await video.path(), `${h.out}/welcome-journey.webm`);

  // skip
  const s = await guestPage(browser);
  await accept(s, inv.slug, "Raj");
  await s.locator(".ws-skip").click({ timeout: 3000 });
  const skipped = await s.locator(".welcome-splash").waitFor({ state: "detached", timeout: 1200 }).then(() => true, () => false);
  check("Skip", "Skip ends the welcome at once", skipped);
  check("Skip", "and the opening still follows by itself", await s.locator(".opener").waitFor({ state: "detached", timeout: 6000 }).then(() => true, () => false));
  await s.context().close();

  // a pre-personalised link
  const to = await guestPage(browser);
  await to.goto(`${base}/i/${inv.slug}?to=${encodeURIComponent("The Sharma Family")}`);
  check("Personal link", "a link addressed to a guest welcomes them without asking", (await to.locator(".ws-open-name").textContent({ timeout: 8000 })) === "The Sharma Family" && !(await to.locator(".welcome-card").count()));
  await to.context().close();

  // many guests on the same link
  const seen = [];
  for (const name of ["Asha", "Vikram Rao", "Zoë O'Brien"]) {
    const p = await guestPage(browser);
    await accept(p, inv.slug, name);
    await p.locator(".ws-open-name").waitFor({ timeout: 3000 });
    seen.push({ name: await p.locator(".ws-open-name").textContent(), art: await p.locator(".ws-monogram").textContent() });
    await p.context().close();
  }
  check("Many guests", "each guest sees the same artwork with their own name", seen.every((x, i) => x.name === ["Asha", "Vikram Rao", "Zoë O'Brien"][i] && x.art === "KA"), JSON.stringify(seen));
  check("Many guests", "host invitation unchanged by guests", JSON.stringify((await dataOf(inv.id)).welcome) === JSON.stringify(WELCOME));

  /* ---------- appearance ---------- */
  const look = async (patch, name = "Satyam Pandey", opts = { reducedMotion: "reduce" }) => {
    await setWelcome(inv.id, { duration: 5, ...patch });
    const p = await guestPage(browser, opts);
    await p.goto(`${base}/i/${inv.slug}?to=${encodeURIComponent(name)}`);
    await p.locator(".ws-open-name").waitFor({ timeout: 8000 });
    await p.waitForTimeout(400);
    return p;
  };
  for (const [artwork, imageUrl, expect] of [["photo", "/media/wl-photo", ".ws-photo img"], ["logo", "/media/wl-logo", ".ws-logo img"], ["invitePhoto", "/media/wl-photo", ".ws-photo img"], ["template", "", ".ws-template"], ["monogram", "", ".ws-monogram"]]) {
    const p = await look({ artwork, imageUrl, shape: artwork === "logo" ? "original" : "circle" });
    const ok = await p.locator(expect).count() === 1;
    const img = expect.endsWith("img") ? await p.locator(expect).evaluate((x) => ({ loaded: x.complete && x.naturalWidth > 0, fit: getComputedStyle(x).objectFit, bg: getComputedStyle(x.parentElement).backgroundColor, radius: getComputedStyle(x.parentElement).borderRadius })) : null;
    const good = ok && (!img || (img.loaded && (artwork === "logo" ? img.fit === "contain" && img.bg === "rgba(0, 0, 0, 0)" && !img.radius.includes("%") : img.fit === "cover")));
    check("Artwork", `${artwork} is shown${artwork === "logo" ? " uncropped on a transparent background" : ""}`, good, JSON.stringify(img));
    const lay = await p.evaluate(splashLayout);
    check("Artwork", `${artwork}: name and picture both clear`, !lay.fails.length, lay.fails.join(", "));
    await p.screenshot({ path: `${h.out}/artwork-${artwork}.jpg`, type: "jpeg", quality: 70 });
    await p.context().close();
  }
  {
    const p = await look({ artwork: "none" });
    check("Artwork", "no artwork: only the greeting and name", (await p.locator(".ws-art").count()) === 0 && (await p.evaluate(splashLayout)).fails.length === 0);
    await p.context().close();
  }
  {
    const p = await look({ artwork: "photo", imageUrl: "/media/wl-missing" });
    check("Artwork", "a picture that fails to load falls back to the monogram", await p.locator(".ws-monogram").waitFor({ timeout: 4000 }).then(() => true, () => false));
    await p.context().close();
    const q = await guestPage(browser);
    await setWelcome(inv.id, { duration: 2 });
    await accept(q, inv.slug, "Raj");
    check("Artwork", "and the guest is never stuck on the welcome screen", await q.locator(".opener").waitFor({ state: "detached", timeout: 7000 }).then(() => true, () => false));
    await q.context().close();
  }
  const shapes = {};
  for (const shape of ["circle", "rounded", "arch", "original"]) {
    const p = await look({ artwork: "photo", imageUrl: "/media/wl-photo", shape });
    shapes[shape] = await p.locator(".ws-art").evaluate((x) => { const b = x.getBoundingClientRect(); return { r: getComputedStyle(x).borderTopLeftRadius, ratio: +(b.height / b.width).toFixed(2) }; });
    await p.screenshot({ path: `${h.out}/shape-${shape}.jpg`, type: "jpeg", quality: 60 });
    await p.context().close();
  }
  check("Shape", "circle, rounded rectangle, arch and original proportions differ as chosen", shapes.circle.ratio === 1 && shapes.rounded.ratio === 1.25 && shapes.arch.ratio > 1.3 && parseFloat(shapes.arch.r) > 100 && shapes.original.r === "0px", JSON.stringify(shapes));
  const widths = {};
  for (const size of ["small", "medium", "large"]) {
    const p = await look({ artwork: "monogram", size, shape: "circle" });
    widths[size] = Math.round((await p.locator(".ws-art").boundingBox()).width);
    await p.context().close();
  }
  check("Size", "small < medium < large", widths.small < widths.medium && widths.medium < widths.large, JSON.stringify(widths));
  {
    const p = await look({ artwork: "photo", imageUrl: "/media/wl-photo", shape: "circle", position: { x: 20, y: 80, zoom: 1.5 }, border: false, shadow: false });
    const st = await p.locator(".ws-art img").evaluate((x) => ({ pos: getComputedStyle(x).objectPosition, tf: getComputedStyle(x).transform, border: getComputedStyle(x.parentElement).borderTopWidth, shadow: getComputedStyle(x.parentElement).boxShadow }));
    check("Position", "focus point and zoom are applied", st.pos === "20% 80%" && st.tf.startsWith("matrix(1.5"), JSON.stringify(st));
    check("Appearance", "border and shadow can be turned off", st.border === "0px" && st.shadow === "none", JSON.stringify(st));
    await p.context().close();
    const b = await look({ artwork: "photo", imageUrl: "/media/wl-photo", border: true, shadow: true, position: { x: 50, y: 50, zoom: 1 } });
    const on = await b.locator(".ws-art").evaluate((x) => ({ border: getComputedStyle(x).borderTopWidth, shadow: getComputedStyle(x).boxShadow }));
    check("Appearance", "decorative border and subtle shadow", on.border === "2px" && on.shadow !== "none", JSON.stringify(on));
    await b.context().close();
  }
  {
    const p = await look({ artwork: "monogram", monogram: "S&R", greeting: "With love for", message: "We can't wait to celebrate with you.", showMessage: true });
    check("Greeting", "custom greeting, initials and message", (await p.locator(".ws-greeting").textContent()) === "With love for" && (await p.locator(".ws-monogram").textContent()) === "S&R" && (await p.locator(".ws-message").textContent()) === "We can't wait to celebrate with you.");
    await p.context().close();
    const q = await look({ greeting: "Specially for our dear", showMessage: false });
    check("Greeting", "custom greeting text and message turned off", (await q.locator(".ws-greeting").textContent()) === "Specially for our dear" && !(await q.locator(".ws-message").count()));
    await q.context().close();
  }
  for (const animation of ["fade", "zoom", "rise", "none"]) {
    const p = await look({ animation, greeting: "Especially for", showMessage: true }, "Raj", {});
    const name = await p.locator(".ws-open-name").evaluate((x) => getComputedStyle(x).animationName);
    check("Animation", `${animation} animation`, name === { fade: "ws-fade", zoom: "ws-zoom", rise: "ws-rise", none: "none" }[animation], name);
    await p.context().close();
  }
  {
    const p = await look({ animation: "zoom" }, "Raj", { reducedMotion: "reduce" });
    check("Animation", "reduced-motion guests get no movement", (await p.locator(".ws-open-name").evaluate((x) => getComputedStyle(x).animationName)) === "none");
    await p.context().close();
  }
  for (const duration of [2, 5]) {
    await setWelcome(inv.id, { duration, animation: "fade", artwork: "monogram" });
    const p = await guestPage(browser);
    await p.goto(`${base}/i/${inv.slug}`);
    await p.getByPlaceholder("Enter your name").fill("Raj");
    const t = Date.now();
    await p.getByRole("button", { name: "Accept Invitation" }).click();
    await p.locator(".welcome-splash").waitFor({ timeout: 3000 });
    await p.locator(".welcome-splash").waitFor({ state: "detached", timeout: duration * 1000 + 3000 });
    const ms = Date.now() - t;
    check("Duration", `${duration}-second welcome`, ms > duration * 1000 && ms < duration * 1000 + 1800, `${ms} ms`);
    await p.context().close();
  }
  for (const [vp, size] of [["phone", { width: 390, height: 844 }], ["tablet", { width: 820, height: 1180 }], ["desktop", { width: 1440, height: 900 }]]) {
    await setWelcome(inv.id, { artwork: "photo", imageUrl: "/media/wl-photo", shape: "arch", size: "large", duration: 5 });
    const p = await guestPage(browser, { viewport: size });
    await accept(p, inv.slug, "Satyam Adharchandra Pandey");
    await p.waitForTimeout(2300);
    const lay = await p.evaluate(splashLayout);
    check("Devices", `welcome composition on ${vp}`, !lay.fails.length, lay.fails.join(", "));
    await p.screenshot({ path: `${h.out}/device-${vp}.jpg`, type: "jpeg", quality: 70 });
    await p.context().close();
  }

  /* ---------- accessibility and other browsers ---------- */
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const serious = async (page, include) => (await new AxeBuilder({ page }).include(include).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact));
  await setWelcome(inv.id, { artwork: "photo", imageUrl: "/media/wl-photo", shape: "circle", duration: 5, showMessage: true });
  {
    const p = await guestPage(browser, { reducedMotion: "reduce" });
    await p.goto(`${base}/i/${inv.slug}?to=${encodeURIComponent("Satyam Pandey")}`);
    await p.locator(".ws-open-name").waitFor();
    const v = await serious(p, ".welcome-splash");
    check("Accessibility", "welcome screen: no serious or critical axe violations", !v.length, v.map((x) => `${x.id} ${x.nodes[0].target.join(" ")}`).join("; "));
    await p.context().close();
  }
  for (const type of ["firefox", "webkit"]) {
    const other = await h.launch(type);
    const p = await other.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
    await serveMedia(p);
    await setWelcome(inv.id, { duration: 2 });
    await accept(p, inv.slug, "Satyam Adharchandra Pandey");
    const shown = (await p.locator(".ws-open-name").textContent({ timeout: 5000 }).catch(() => "")) === "Satyam Adharchandra Pandey";
    await p.waitForTimeout(1500);
    const lay = await p.evaluate(splashLayout).catch((e) => ({ fails: [e.message] }));
    await p.screenshot({ path: `${h.out}/browser-${type}.jpg`, type: "jpeg", quality: 70 }).catch(() => {});
    const opened = await p.locator(".opener").waitFor({ state: "detached", timeout: 9000 }).then(() => true, () => false);
    check("Browsers", `${type}: welcome, then the opening by itself`, shown && opened && !lay.fails.length, `shown ${shown} opened ${opened} ${lay.fails.join(", ")}`);
    await other.close();
  }

  /* ---------- editor ---------- */
  await editor(browser);

  /* ---------- custom design request ---------- */
  const details = { name: "Asha Rao", email: "asha@test.local", phone: "+91 98765 43210", country: "India", contactMethod: "Email", eventType: "wedding", eventName: "Asha & Dev", names: "Asha & Dev", date: "", unconfirmed: true, language: "English", style: "Royal" };
  const sent = await call("/api/custom/requests", { method: "POST", uid: "host2", body: { idempotencyKey: "w1", details: { ...details, welcomeChoice: "Custom logo" }, acknowledged: true } });
  const rid = sent.json.request?.id ?? sent.json.id;
  const back = (await call(`/api/custom/requests/${rid}`, { uid: "host2" })).json;
  check("Custom design", "welcome screen preference is saved with the request", (back.request ?? back).details?.welcomeChoice === "Custom logo", sent.text.slice(0, 200));
  check("Custom design", "unknown welcome preference is refused", (await call("/api/custom/requests", { method: "POST", uid: "host2", body: { idempotencyKey: "w2", details: { ...details, welcomeChoice: "Fireworks" }, acknowledged: true } })).status === 400);
  const form = await h.newPage(browser, { uid: "host2", viewport: { width: 1280, height: 900 } });
  // a saved draft reopens the form on its design step
  await form.addInitScript((d) => localStorage.setItem("ei:custom-draft", JSON.stringify({ details: d, step: 2, key: "w3", sourceInviteId: "" })), { ...details, style: "Royal" });
  await form.goto(`${base}/custom-design`);
  const chip = form.getByRole("button", { name: "Wedding monogram" });
  const offered = await chip.waitFor({ timeout: 10000 }).then(() => true, () => false);
  if (offered) await chip.click();
  check("Custom design", "form offers the welcome screen choices and one can be picked", offered && (await chip.getAttribute("aria-pressed")) === "true" && (await form.getByRole("button", { name: "No welcome screen" }).count()) === 1);
  const stored = await form.evaluate(() => JSON.parse(localStorage.getItem("ei:custom-draft")).details.welcomeChoice);
  check("Custom design", "the choice is kept in the draft", stored === "Wedding monogram", stored);
  await form.context().close();
}

async function editor(browser) {
  const host = await h.newPage(browser, { uid: "host1", viewport: { width: 1366, height: 900 } });
  await serveMedia(host);
  await host.goto(`${base}/new/rajwada`);
  await host.waitForURL(/\/edit\//, { timeout: 20000 });
  const id = host.url().split("/edit/")[1].split("?")[0];
  await host.locator(".ed-body").waitFor({ timeout: 20000 });
  check("New invitation", "starts with a tasteful welcome screen (monogram)", (await dataOf(id)).welcome?.enabled === true && (await dataOf(id)).welcome.artwork === "monogram");
  const group = host.locator("details.ed-group", { has: host.locator("summary", { hasText: "Welcome Screen" }) });
  await group.locator("summary").click();
  check("Editor", "Welcome Screen section with its description and toggle", (await group.getByText("Make every guest feel special").count()) === 1 && (await group.getByLabel("Show a welcome screen after guests accept").isChecked()));
  const cards = await group.locator(".wp-card > span:last-child").allTextContents();
  check("Drive", "without Drive: upload choices hidden, monogram and template artwork offered", cards.join("|") === "Monogram|Template artwork|No artwork" && (await group.getByRole("button", { name: "Connect Google Drive" }).count()) === 1, cards.join("|"));
  await group.getByRole("button", { name: "Template artwork" }).click();
  await group.getByLabel("Greeting above the guest's name").selectOption("Dear");
  await group.getByLabel("Message", { exact: true }).fill("Your presence will make our day even more special.");
  await group.getByLabel("Animation").selectOption("zoom");
  await group.getByLabel("Duration").selectOption("4");
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
  await host.reload();
  await host.locator(".ed-body").waitFor({ timeout: 20000 });
  const w = (await dataOf(id)).welcome;
  check("Editor", "settings survive saving and refreshing", w.artwork === "template" && w.greeting === "Dear" && w.message.startsWith("Your presence") && w.animation === "zoom" && w.duration === 4, JSON.stringify(w));
  await group.locator("summary").click();
  check("Editor", "reopened editor shows the saved settings", (await group.getByLabel("Animation").inputValue()) === "zoom" && (await group.getByLabel("Duration").inputValue()) === "4");

  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const panel = (await new AxeBuilder({ page: host }).include("#group-welcome").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.filter((v) => ["serious", "critical"].includes(v.impact));
  check("Accessibility", "Welcome Screen editor section: no serious or critical axe violations", !panel.length, panel.map((x) => `${x.id} ${x.nodes[0].target.join(" ")}`).join("; "));

  // preview with a sample guest
  await group.getByLabel("Preview as").fill("Zubin Quartz");
  await group.getByRole("button", { name: "Preview Welcome Screen" }).click();
  const phone = host.locator(".phone-screen");
  check("Preview", "plays in the preview phone with the sample name", (await phone.locator(".ws-open-name").textContent({ timeout: 3000 })) === "Zubin Quartz" && (await phone.locator(".ws-greeting").textContent()) === "Dear");
  await host.waitForTimeout(5000);
  check("Preview", "holds the finished composition to look at", (await phone.locator(".welcome-splash").count()) === 1);
  await host.screenshot({ path: `${h.out}/editor-preview.jpg`, type: "jpeg", quality: 70 });
  await group.getByLabel("Shape").selectOption("arch").catch(() => {});
  await group.getByLabel("Greeting above the guest's name").selectOption("With love for");
  check("Preview", "edits show at once", (await phone.locator(".ws-greeting").textContent()) === "With love for");
  await host.getByRole("button", { name: "↻ Replay welcome" }).click();
  check("Preview", "replay", (await phone.locator(".welcome-splash").count()) === 1);
  await host.getByRole("button", { name: "Close welcome" }).click();
  check("Preview", "close", (await phone.locator(".welcome-splash").count()) === 0);
  await group.getByLabel("Preview as").fill("");
  await group.getByRole("button", { name: "Preview Welcome Screen" }).click();
  check("Preview", "with no name it shows a generic welcome", (await phone.locator(".ws-greeting").textContent()) === "You are invited to" && /Wedding/.test(await phone.locator(".ws-open-name").textContent()));
  await host.getByRole("button", { name: "Close welcome" }).click();
  await group.getByLabel("Preview as").fill("Zubin Quartz");
  await group.getByRole("button", { name: "Preview complete journey" }).click();
  await phone.locator(".welcome-splash").waitFor({ timeout: 3000 });
  await phone.locator(".welcome-splash").waitFor({ state: "detached", timeout: 7000 });
  check("Preview", "complete journey: welcome, then the opening plays by itself", await phone.locator(".opener").waitFor({ state: "detached", timeout: 6000 }).then(() => true, () => false));
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
  check("Preview", "the sample name is never saved", !JSON.stringify(await dataOf(id)).includes("Zubin"));

  // switching template keeps the welcome settings
  await host.locator("details.ed-group summary", { hasText: "Template ·" }).click();
  await host.locator(".tpl-pick button:not(.on)").first().click();
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
  const after = await call(`/api/invites/${id}`, { uid: "host1" });
  check("Editor", "switching template keeps the welcome settings", after.json.invite.template !== "rajwada" && after.json.invite.data.welcome.greeting === "With love for", after.json.invite.template);

  // turning it off
  await group.getByLabel("Show a welcome screen after guests accept").uncheck();
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
  check("Editor", "can be turned off", (await dataOf(id)).welcome.enabled === false);
  await group.getByLabel("Show a welcome screen after guests accept").check();
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });

  // Drive connected (uploads answered in place of Google)
  sql("UPDATE users SET drive_refresh_enc = 'test' WHERE id = 'host1'");
  let uploads = 0;
  await host.route(/\/upload\?kind=welcome/, async (r) => { uploads++; if (uploads === 1) await new Promise((x) => setTimeout(x, 1500)); const logo = uploads % 2 === 0; return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: logo ? "wl-logo" : "wl-photo", url: logo ? "/media/wl-logo" : "/media/wl-photo" }) }); });
  await host.reload();
  await host.locator(".ed-body").waitFor({ timeout: 20000 });
  await group.locator("summary").click();
  const cards2 = await group.locator(".wp-card > span:last-child").allTextContents();
  check("Drive", "with Drive: photo, logo and invitation photo choices appear", cards2.join("|") === "Upload a photo|Upload a logo|Invitation photo|Monogram|Template artwork|No artwork", cards2.join("|"));
  const chooser = host.waitForEvent("filechooser");
  await group.getByRole("button", { name: "Upload a photo" }).click();
  await (await chooser).setFiles("qa/screenshots/anniversary.jpg");
  check("Upload", "progress shown while uploading", await group.locator("progress.wp-progress").waitFor({ timeout: 1500 }).then(() => true, () => false));
  await group.locator("img.wp-preview").waitFor({ timeout: 8000 });
  check("Upload", "photo uploads and shows a preview", (await group.locator("img.wp-preview").getAttribute("src")) === "/media/wl-photo");
  check("Upload", "replace and remove offered, with crop and position controls", (await group.getByRole("button", { name: "Replace image" }).count()) === 1 && (await group.getByRole("button", { name: "Remove image" }).count()) === 1 && (await group.getByRole("slider", { name: "Zoom" }).count()) === 1);
  await group.getByRole("slider", { name: "Zoom" }).fill("2");
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
  check("Position", "zoom is saved", (await dataOf(id)).welcome.position.zoom === 2);
  await group.getByRole("button", { name: "Remove image" }).click();
  check("Upload", "remove clears the picture", (await group.locator("img.wp-preview").count()) === 0);
  const chooser2 = host.waitForEvent("filechooser");
  await group.getByRole("button", { name: "Upload a logo" }).click();
  await (await chooser2).setFiles("public/android-chrome-512x512.png");
  await group.locator("img.wp-preview.wp-contain").waitFor({ timeout: 8000 });
  await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
  const wl = (await dataOf(id)).welcome;
  check("Upload", "logo upload keeps original proportions (not cropped to a circle)", wl.artwork === "logo" && wl.imageUrl === "/media/wl-logo" && wl.shape === "original", JSON.stringify(wl));
  const chooser3 = host.waitForEvent("filechooser");
  await group.getByRole("button", { name: "Replace image" }).click();
  await (await chooser3).setFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  check("Upload", "a file that is not a picture is refused with a message", (await group.locator(".wp-problem").textContent({ timeout: 3000 }).catch(() => "")).includes("PNG, JPG or WebP"));
  await host.context().close();
  sql("UPDATE users SET drive_refresh_enc = NULL WHERE id = 'host1'");

  // publishing keeps the settings and guests see them
  const pub = await call(`/api/invites/${id}`, { uid: "host1" });
  sql(`UPDATE invites SET paid = 1, paid_at = 0 WHERE id = '${id}'`);
  const guest = await guestPage(browser);
  await accept(guest, pub.json.invite.slug, "Satyam & Roshini");
  const shown = await guest.locator(".ws-logo img").getAttribute("src", { timeout: 3000 }).catch(() => "");
  check("Published", "the published invitation shows the uploaded logo and the guest's name", shown === "/media/wl-logo" && (await guest.locator(".ws-open-name").textContent()) === "Satyam & Roshini");
  await guest.context().close();
}
