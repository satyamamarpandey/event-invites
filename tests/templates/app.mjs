// Editor, published page and app viewport checks against the real app with a mocked API (no records are read or written).
import path from "node:path";
import { inspect } from "./checks.mjs";

const OCCASION_WORDS = /wedding|shaadi|pre-wedding|bride|groom/i;

export async function mockApi(page, base, state) {
  const json = (route, body) => route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
  await page.route((u) => u.origin === base && u.pathname.startsWith("/api/"), (route) => {
    const u = new URL(route.request().url()), m = route.request().method();
    if (u.pathname === "/api/me") return json(route, { country: "IN", currency: "INR", appName: "Event Invites", supportEmail: "test@example.com", razorpay: false, user: { id: "u1", email: "host@test.local", name: "Host", image: null, driveConnected: false, isAdmin: false } });
    if (u.pathname === "/api/invites/t1" && m === "PATCH") { Object.assign(state, route.request().postDataJSON()); return json(route, { invite: { slug: "test" } }); }
    if (u.pathname === "/api/invites/t1") return json(route, { invite: { id: "t1", slug: "test", template: state.template, occasion: state.data.occasion, paid: true, data: state.data }, driveFolderUrl: null });
    if (u.pathname.startsWith("/api/public/")) return json(route, { live: true, invite: { id: "t1", slug: "test", template: state.template, paid: true, data: state.data }, wishes: [], photos: [] });
    return json(route, {});
  });
}

export async function runApp({ base, newPage, record, takeErrors, suites, out, VIEWPORTS }) {
  const page = await newPage({ width: 1366, height: 900 });
  await page.goto(`${base}/legal/terms`);
  // first template of every occasion, plus the template the problem was reported on
  const picks = await page.evaluate(async () => {
    const { TEMPLATES } = await import("/src/templates/registry.ts");
    const { dataFromTemplate } = await import("/src/lib/templates.ts");
    const { fieldCopy } = await import("/shared/fields.ts").catch(() => ({ fieldCopy: null }));
    const seen = new Set();
    return TEMPLATES.filter((t) => t.id === "balloon-pop" || (!seen.has(t.occasion) && seen.add(t.occasion)))
      .map((t) => ({ id: t.id, name: t.name, occasion: t.occasion, data: dataFromTemplate(t), dateLabel: fieldCopy?.(t.occasion).date }));
  });
  const state = { template: "", data: null };
  await mockApi(page, base, state);

  if (suites.includes("editor")) {
    for (const t of picks) {
      const row = { suite: "editor", template: t.id, name: t.name, occasion: t.occasion, width: 1366, scenario: "edit-save-restore" };
      const fails = [];
      const bad = (type, detail = "") => fails.push({ type, detail });
      try {
        state.template = t.id;
        state.data = { ...t.data, name1: "Piyusha" };
        await page.goto(`${base}/edit/t1`);
        await page.locator(".ed-body").waitFor();
        await page.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true)));
        const wording = await page.evaluate(() => [...document.querySelectorAll(".ed-body label, .ed-body .hint, .ed-body summary, .ed-body .lbl")]
          .filter((e) => !e.closest(".tpl-pick"))
          .flatMap((e) => [[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" "), ...[...e.querySelectorAll("input, textarea")].map((i) => i.placeholder)])
          .concat([...document.querySelectorAll(".ed-body > details input, .ed-body > details textarea")].map((i) => i.placeholder))
          .filter(Boolean));
        if (t.occasion !== "wedding") for (const w of wording) if (OCCASION_WORDS.test(w)) bad("wrong-occasion-label", w.trim());
        const expected = t.dateLabel ?? (t.occasion === "wedding" ? "Wedding date" : "date");
        if (!wording.some((w) => w.trim().toLowerCase().endsWith(expected.toLowerCase()))) bad("date-label", expected);

        const nameInput = page.locator("details.ed-group").filter({ has: page.locator("input[type=time]") }).first().locator("input").first();
        const look = () => page.evaluate(() => {
          const el = document.querySelector(".ed-preview .card-hero .names .name");
          const r = document.createRange(); r.selectNodeContents(el);
          return { size: parseFloat(getComputedStyle(el).fontSize), lines: [...r.getClientRects()].map((x) => x.top).sort((a, b) => a - b).reduce((n, top, i, all) => (i && top - all[i - 1] > parseFloat(getComputedStyle(el).fontSize) * 0.6 ? n + 1 : n), 1), text: el.textContent };
        });
        const set = async (v) => { await nameInput.fill(v); await page.waitForTimeout(150); return look(); };
        await page.evaluate(() => document.fonts.ready);
        const before = await set("Piyusha");
        if (before.lines !== 1) bad("name-wrap", `editor preview "Piyusha" on ${before.lines} lines`);
        const long = await set("Satyam Adharchandra Pandey");
        const after = await set("Piyusha");
        if (long.text !== "Satyam Adharchandra Pandey") bad("preview-not-updating", long.text);
        if (after.size !== before.size) bad("size-not-restored", `${before.size} → ${after.size}`);
        row.nameFit = `${before.size} → ${long.size} → ${after.size}`;

        await set("Shreya");
        await page.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 6000 });
        if (state.data.name1 !== "Shreya") bad("not-saved", state.data.name1);
        await page.reload();
        await page.locator(".ed-body").waitFor();
        if ((await nameInput.inputValue()) !== "Shreya") bad("not-restored", await nameInput.inputValue());

        await page.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true)));
        // switched-off pages show no settings; turning one on brings them back with the typed text
        if ((await page.locator(".ed-body", { hasText: "Larger text" }).count()) > 0) bad("larger-text-option", "still shown");
        const hosts = page.locator("details.ed-group").filter({ has: page.locator("summary", { hasText: /Families|Hosts|Host department/ }) });
        const sectionBox = page.getByRole("checkbox", { name: "Show Families / hosts" });
        await sectionBox.check();
        await hosts.getByLabel("Introduction").fill("Kept while hidden");
        await sectionBox.uncheck();
        if (await hosts.getByLabel("Introduction").count()) bad("disabled-fields", "host fields shown while the page is off");
        await hosts.getByRole("button", { name: "Turn it on" }).click();
        if ((await hosts.getByLabel("Introduction").inputValue()) !== "Kept while hidden") bad("disabled-fields", "text lost");
        // the hosts introduction never repeats its own heading
        await hosts.getByLabel("Introduction").fill("with love  FROM");
        await page.waitForTimeout(200);
        const repeated = await page.evaluate(() => {
          const card = document.querySelector(".ed-preview .card-families");
          return card ? (card.textContent.toLowerCase().match(/with love\s+from/g) || []).length : 0;
        });
        if (repeated > 1) bad("duplicate-content", "With love from shown twice");
        await sectionBox.uncheck();
        // untouched sample details are listed before sharing
        if (!(await page.getByText("Check before sharing:").count())) bad("sample-review", "no warning for sample venue and date");

        // the share message names the occasion
        const noun = await page.evaluate(async (o) => (await import("/shared/fields.ts")).fieldCopy(o).shareNoun, t.occasion);
        const share = await page.locator('a[href^="https://wa.me/?text="]').first().getAttribute("href").catch(() => "");
        if (!decodeURIComponent(share || "").includes(noun)) bad("share-wording", noun + " missing from share message");

        // preview as guest: live, and never saved into the invitation
        await page.locator(".ed-guest-preview").fill("The Sharma Family");
        await page.locator(".ed-preview .og-name").waitFor({ timeout: 4000 }).catch(() => bad("preview-as-guest", "name not shown"));
        await page.waitForTimeout(1200);
        if (JSON.stringify(state.data).includes("The Sharma Family")) bad("preview-as-guest", "sample guest was saved");
        await page.locator(".ed-guest-preview").fill("");

        await page.setViewportSize({ width: 390, height: 844 });
        // personal links: each shows its own guest, a generic or junk link shows none
        row.linkCorrect = "PASS";
        await page.evaluate(() => localStorage.clear());
        const badLink = (detail) => { row.linkCorrect = "FAIL"; bad("guest-link", detail); };
        for (const guest of ["Satyam", "Zoë & प्रियंका", "", "undefined", "{{name}}", "Priya"]) {
          await page.goto(`${base}/i/test${guest ? `?to=${encodeURIComponent(guest)}` : ""}`);
          await page.locator(".invite .opener, .invite-stack").first().waitFor();
          const real = guest && !/^(undefined|\{\{name\}\})$/.test(guest) ? guest : "";
          // a welcome screen greets the guest first; without one the opening does
          const shown = await page.locator(".ws-open-name, .og-name").allTextContents();
          if ((shown[0] ?? "") !== real) badLink(`"${guest}" showed "${shown[0] ?? ""}"`);
          const rsvp = page.locator(".rsvp-form input").first();
          if ((await rsvp.count()) && (await rsvp.inputValue()) !== real) badLink(`RSVP prefill "${await rsvp.inputValue()}" for "${guest}"`);
        }
        await page.goto(`${base}/i/test`);
        // a hosts line left at the sample name follows the customer's names instead
        const hostText = (await page.locator(".card-families .families-grid").allTextContents()).join(" ").trim();
        if (t.occasion !== "wedding" && hostText && hostText === String(t.data.name1).trim()) bad("stale-sample", `hosts line still reads "${hostText}"`);
        // the RSVP-on-WhatsApp button stays readable whatever the template does to buttons
        const wa = await page.evaluate(() => [...document.querySelectorAll(".invite a.pill-wa")].map((el) => getComputedStyle(el).backgroundColor));
        if (wa.some((c) => c !== "rgb(17, 122, 59)")) bad("contrast", "WhatsApp button background " + wa[0]);
        // a shared link asks the guest's name first, then opens by itself
        await page.getByPlaceholder("Enter your name").fill("Satyam Pandey");
        await page.getByRole("button", { name: "Accept Invitation" }).click();
        await page.locator(".invite .opener").waitFor({ state: "detached", timeout: 12000 }).catch(() => bad("opening-stuck", "published"));
        // a double tap on a slow connection must send one reply, not two
        if (await page.locator(".rsvp-form").count()) {
          let posts = 0;
          await page.route("**/api/public/test/rsvp", async (route) => {
            posts += 1;
            await new Promise((r) => setTimeout(r, 600));
            await route.fulfill({ contentType: "application/json", body: "{}" });
          });
          await page.locator(".rsvp-form input").first().fill("Satyam Pandey");
          await page.locator(".rsvp-form > button.pill-strong").evaluate((b) => { b.click(); setTimeout(() => b.click(), 50); });
          await page.locator(".rsvp-done").waitFor({ timeout: 5000 }).catch(() => bad("rsvp", "no thank-you after sending"));
          if (posts !== 1) bad("rsvp", `double tap sent ${posts} replies`);
          await page.unroute("**/api/public/test/rsvp");
        }
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(200);
        const published = await page.evaluate(inspectAnywhere(inspect));
        fails.push(...published.fails.filter((f) => /name|word-split|overflow|outside/.test(f.type)).map((f) => ({ ...f, detail: "published " + f.detail })));
        await page.screenshot({ path: path.join(out, `shots/${t.id}-published-390.png`) });
        row.shot = `shots/${t.id}-published-390.png`;
      } catch (e) {
        bad("test-error", e.message.split("\n")[0]);
      }
      await page.setViewportSize({ width: 1366, height: 900 });
      record({ ...row, fails: [...fails, ...takeErrors(page)] });
    }
    console.log("editor done");
  }

  if (suites.includes("viewports")) {
    const t = picks.find((p) => p.id === "balloon-pop") ?? picks[0];
    state.template = t.id;
    state.data = { ...t.data, name1: "Satyam Adharchandra Pandey" };
    for (const [width, height] of VIEWPORTS) {
      await page.setViewportSize({ width, height });
      for (const route of ["/", "/templates", `/demo/${t.id}`, "/i/test", "/edit/t1"]) {
        const fails = [];
        await page.goto(base + route);
        await page.waitForTimeout(700);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 1) fails.push({ type: "page-overflow", detail: `${over}px` });
        record({ suite: "viewports", template: route, width: `${width}×${height}`, scenario: "app", fails: [...fails, ...takeErrors(page)] });
      }
    }
    console.log("viewports done");
  }
  await page.context().close();
}

// inspect() looks inside #stage; on app pages point it at the whole document
function inspectAnywhere(fn) {
  return `(() => { document.body.id = "stage"; return (${fn.toString()})(); })()`;
}
