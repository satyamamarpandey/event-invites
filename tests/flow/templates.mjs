// Every registered template through the real app: gallery, preview, editor, save, reload, publish, guest, reply.
// Usage: node tests/flow/templates.mjs [--shard=1/3]
import fs from "node:fs";
import { start } from "./harness.mjs";
import { inspect } from "../templates/checks.mjs";
import { splashLayout } from "./welcome-layout.mjs";

const [part, parts] = (process.argv.find((a) => a.startsWith("--shard="))?.split("=")[1] ?? "1/1").split("/").map(Number);
const h = await start({ name: `templates-${part}`, port: 8797 });
const { call, check, base } = h;
const layout = `(() => { document.body.id = "stage"; return (${inspect.toString()})(); })()`;
const rows = [];

try {
  const browser = await h.launch();
  const host = await h.newPage(browser, { uid: "host1", viewport: { width: 1366, height: 900 } });
  await host.goto(`${base}/templates`);
  const all = (() => {
    const ids = [...fs.readdirSync("src/templates", { withFileTypes: true })].filter((d) => d.isDirectory())
      .flatMap((d) => fs.readdirSync(`src/templates/${d.name}`).filter((f) => f.endsWith(".tsx")).map((f) => ({ occasion: d.name, id: f.slice(0, -4) })));
    return ids;
  })();
  const listed = new Map();
let step = "";
  for (const t of all.filter((_, i) => i % parts === part - 1)) {
    const before = h.errors.length;
    const fails = [];
    const need = (step, ok, detail = "") => { if (!ok) fails.push(`${step}${detail ? `: ${detail}` : ""}`); };
    let id = "";
    try {
      if (!listed.has(t.occasion)) {
        await host.goto(`${base}/templates/${t.occasion}`);
        await host.locator('a[href^="/demo/"]').first().waitFor();
        listed.set(t.occasion, await host.locator('a[href^="/demo/"]').evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute("href").split("/")[2].split("?")[0]))]));
      }
      need("gallery", listed.get(t.occasion).includes(t.id), "not listed");

      await host.goto(`${base}/demo/${t.id}`);
      step = "preview";
      await host.locator(".invite .card-hero").first().waitFor({ state: "attached", timeout: 20000 });
      if (await host.locator(".invite .opener").count()) await host.locator(".invite .opener").first().dispatchEvent("click");
      await host.locator(".invite .opener").waitFor({ state: "detached", timeout: 8000 }).catch(() => need("preview", false, "opening never finished"));
      for (const card of await host.locator(".invite .card").all()) await card.scrollIntoViewIfNeeded().catch(() => {});

      await host.goto(`${base}/new/${t.id}`);
      await host.waitForURL(/\/edit\//, { timeout: 20000 });
      id = host.url().split("/edit/")[1].split("?")[0];
      step = "editor";
      await host.locator(".ed-body").waitFor({ timeout: 20000 });
      await host.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true)));
      const main = host.locator("details.ed-group").filter({ has: host.locator("input[type=time]") }).first().locator("input").first();
      await main.fill("Piyushaaa");
      await host.locator(".save-state", { hasText: "All changes saved" }).waitFor({ timeout: 8000 });
      await host.reload();
      await host.locator(".ed-body").waitFor();
      await host.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true)));
      need("restore", (await main.inputValue()) === "Piyushaaa", await main.inputValue());
      const sectionsOf = (scope) => host.locator(`${scope} .invite .card`).evaluateAll((c) => c.map((x) => x.className.match(/card-(\w+)/)?.[1]).join());
      await host.locator(".ed-preview .invite .card-hero").first().waitFor();
      const editorSections = await sectionsOf(".ed-preview");
      const hero = async (p, scope) => (await p.locator(`${scope} .card-hero .names .name`).first().textContent())?.trim();
      const editorName = await hero(host, ".ed-preview");
      need("editor preview", editorName === "Piyushaaa", editorName);

      step = "publish";
      await host.getByRole("button", { name: /Pay .* publish/ }).click();
      await host.getByText("Your invitation is live!").waitFor({ timeout: 25000 });
      const slug = (await call(`/api/invites/${id}`, { uid: "host1" })).json.invite.slug;

      step = "guest";
      const guest = await h.newPage(browser);
      await guest.goto(`${base}/i/${slug}`);
      await guest.locator(".welcome-card").waitFor({ timeout: 15000 });
      await guest.evaluate(() => document.fonts.ready);
      await guest.waitForTimeout(300);
      // the welcome screen takes the template's colours, so its text must stay readable on every one
      // (the button text is 19px bold, "large text", so WCAG AA asks 3:1 there)
      const welcome = await guest.evaluate(() => {
        const rgb = (c) => { const v = c.match(/[\d.]+/g).map(Number); return c.startsWith("color(") ? v.slice(0, 3).map((x) => x * 255) : v.slice(0, 3); };
        const lum = (c) => rgb(c).reduce((a, v, i) => { v /= 255; return a + (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i]; }, 0);
        const ratio = (fg, bg) => { const a = lum(fg), b = lum(bg); return +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2); };
        const css = (q) => getComputedStyle(document.querySelector(q));
        const card = css(".welcome-card").backgroundColor;
        return { title: ratio(css(".welcome-title").color, card), text: ratio(css(".welcome-lead").color, card), button: ratio(css(".welcome-accept").color, css(".welcome-accept").backgroundColor), over: document.querySelector(".welcome").scrollWidth - innerWidth };
      });
      need("welcome screen", welcome.over <= 0 && welcome.title >= 3 && welcome.text >= 4.5 && welcome.button >= 3, JSON.stringify(welcome));
      await guest.screenshot({ path: `${h.out}/${t.id}-welcome.jpg`, type: "jpeg", quality: 60 });
      await guest.getByPlaceholder("Enter your name").fill("Satyam Pandey & Roshini Dolla");
      await guest.getByRole("button", { name: "Accept Invitation" }).click();
      // new invitations greet the guest on the welcome screen, then open by themselves
      await guest.locator(".welcome-splash").waitFor({ timeout: 4000 }).catch(() => need("welcome splash", false, "not shown after accepting"));
      need("welcome name", (await guest.locator(".ws-open-name").textContent().catch(() => "")) === "Satyam Pandey & Roshini Dolla");
      need("name not repeated on the opening", (await guest.locator(".opener .og-name").count()) === 0);
      await guest.waitForTimeout(2300);
      const splash = await guest.evaluate(splashLayout).catch((e) => ({ fails: [e.message] }));
      need("welcome layout", !splash.fails.length, splash.fails.join("; "));
      await guest.screenshot({ path: `${h.out}/${t.id}-splash.jpg`, type: "jpeg", quality: 60 });
      await guest.locator(".welcome-splash").waitFor({ state: "detached", timeout: 6000 }).catch(() => need("welcome ends", false, "still showing"));
      await guest.locator(".opener").waitFor({ state: "detached", timeout: 15000 }).catch(() => need("opening", false, "never finished by itself"));
      need("guest name", (await guest.locator(".guest-greeting strong").textContent()) === "Satyam Pandey & Roshini Dolla");
      need("published matches editor name", (await hero(guest, ".invite-stack")) === "Piyushaaa", await hero(guest, ".invite-stack"));
      const guestSections = await guest.locator(".invite .card").evaluateAll((c) => c.map((x) => x.className.match(/card-(\w+)/)?.[1]).join());
      need("published matches editor sections", guestSections === editorSections, `${editorSections} / ${guestSections}`);
      for (const card of await guest.locator(".invite .card").all()) await card.scrollIntoViewIfNeeded().catch(() => {});
      await guest.evaluate(() => document.fonts.ready);
      await guest.waitForTimeout(350);
      const found = await guest.evaluate(layout);
      need("layout", !found.fails.length, found.fails.slice(0, 3).map((f) => `${f.type} ${f.detail}`).join("; "));
      const rsvp = guest.locator(".rsvp-form > button.pill-strong");
      if (await rsvp.count()) {
        need("rsvp prefill", (await guest.locator(".rsvp-form input").first().inputValue()) === "Satyam Pandey & Roshini Dolla");
        await rsvp.click();
        await guest.locator(".rsvp-done").waitFor({ timeout: 8000 }).catch(() => need("rsvp", false, "no confirmation"));
        const rows_ = (await call(`/api/invites/${id}/responses`, { uid: "host1" })).json.rsvps;
        need("rsvp stored", rows_.length === 1, rows_.length);
      }
      await guest.screenshot({ path: `${h.out}/${t.id}-published.jpg`, type: "jpeg", quality: 60 });
      await guest.context().close();
    } catch (e) {
      fails.push(`run at ${step}: ${e.message.split("\n")[0]}`);
    }
    if (id) await call(`/api/invites/${id}`, { method: "DELETE", uid: "host1" });
    for (const e of h.errors.slice(before)) fails.push(`js error: ${e}`);
    rows.push({ ...t, fails });
    check("Template round trip", `${t.occasion}/${t.id}`, !fails.length, fails.join(" | "));
  }
} catch (e) {
  check("Run", "suite completed", false, e.message);
}
await h.finish();
