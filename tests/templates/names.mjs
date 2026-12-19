// Finds every place a name is drawn (whatever component or class draws it) and checks it is whole, on one line and inside its box.
import path from "node:path";

export const TYPED = ["Satyam", "Piyushaaa", "Aishwarya", "Chandrashekhar", "Krishnamurthy", "Satyam Pandey", "The Sharma Family"];
export const MATRIX_NAMES = ["Raj", "Piyusha", "Piyushaaa", "Chandrashekhar", "Krishnamurthy", "Satyam Pandey", "The Sharma Family"];
const WIDTHS = [220, 234, 250, 270, 288, 300, 320, 375, 390, 430];

/** Runs in the page. */
export function spots({ name, scope }) {
  const root = document.querySelector(scope);
  if (!root) return [];
  const want = name.toLowerCase();
  const holds = (e) => (e.textContent || "").toLowerCase().includes(want);
  return [...root.querySelectorAll("*")]
    .filter((e) => holds(e) && ![...e.children].some((c) => holds(c) && !c.matches(".typed-ch, .typed-word, .typed")) && !e.closest("svg, option, textarea, .typed-word, .typed") && !e.matches(".typed-word, .typed, .typed-ch") && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden")
    .map((e) => {
      const nodes = [];
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) nodes.push(n);
      const start = nodes.map((n) => n.textContent).join("").toLowerCase().indexOf(want);
      const at = (i) => { for (const n of nodes) { if (i <= n.textContent.length) return [n, i]; i -= n.textContent.length; } return [nodes.at(-1), 0]; };
      const range = document.createRange();
      range.setStart(...at(start));
      range.setEnd(...at(start + want.length));
      const size = parseFloat(getComputedStyle(e).fontSize);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      const tops = rects.map((r) => r.top).sort((a, b) => a - b);
      const lines = tops.reduce((n, t, i) => (i && t - tops[i - 1] > size * 0.6 ? n + 1 : n), 1);
      const left = Math.min(...rects.map((r) => r.left)), right = Math.max(...rects.map((r) => r.right));
      const box = (e.closest(".card-inner, .curtain-center, .scroll-paper, .env-letter, .book-page, .book-cover-front, .gb-body, .fade-card, .doors-emblem, .opener-guest, .event, .opener, .card") || root).getBoundingClientRect();
      const screen = root.getBoundingClientRect();
      const overflow = left < Math.max(box.left, screen.left) - 1 || right > Math.min(box.right, screen.right) + 1;
      return {
        where: `${e.closest(".opener") ? "opening" : e.closest(".card")?.id.replace("s-", "") ?? "page"} .${String(e.className).split(" ")[0] || e.tagName.toLowerCase()}`,
        heading: e.matches(".names .name, .names-sm, [class*='open-name'], .og-name"),
        size: Math.round(size * 10) / 10, width: Math.round(right - left), box: Math.round(box.width), lines, overflow,
        offCentre: e.matches(".name, [class*='open-name'], .og-name") && getComputedStyle(e).textAlign === "center" ? Math.round(Math.abs(left + right - box.left - box.right) / 2) : 0,
      };
    });
}

export function judge(name, list) {
  const oneWord = !/\s/.test(name);
  const fails = [];
  for (const s of list) {
    const at = `[${name}] ${s.where} ${s.size}px`;
    if (s.lines > (oneWord ? 1 : name.split(/\s+/).length)) fails.push({ type: "name-split", detail: `${at} on ${s.lines} lines` });
    else if (oneWord && s.lines > 1) fails.push({ type: "name-split", detail: at });
    if (s.overflow) fails.push({ type: "name-overflow", detail: `${at} text ${s.width} box ${s.box}` });
  }
  return fails;
}

const describe = (list) => list.filter((s) => s.heading).map((s) => `${s.where} ${s.size}px ${s.width}/${s.box} ×${s.lines}${s.overflow ? " OVERFLOW" : ""}`).join("; ");

/** Harness: every template, ten widths, hero + closing and the opening screen. */
export async function runNameMatrix({ page, list, record, takeErrors, settle }) {
  for (const t of list) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      for (const name1 of MATRIX_NAMES) {
        const fails = [];
        const seen = [];
        for (const opener of t.opener === "none" ? [false] : [false, true]) {
          await page.evaluate((j) => window.harness.render(j), { id: t.id, scenario: "normal", width, name1, opener, guest: "" });
          await settle(page);
          const found = await page.evaluate(spots, { name: name1, scope: "#stage .invite" });
          const here = opener ? found.filter((s) => s.where.startsWith("opening")) : found;
          seen.push(...here);
          fails.push(...judge(name1, here));
        }
        if (!seen.length) fails.push({ type: "name-missing", detail: name1 });
        record({ suite: "name-matrix", template: t.id, name: t.name, occasion: t.occasion, width, scenario: name1, nameFit: describe(seen), fails: [...fails, ...takeErrors(page)] });
      }
    }
    process.stdout.write(".");
  }
}

/** Real editor: type and delete one key at a time, checking the live preview (opening screen, then the invitation) after each. */
export async function runTyping({ page, base, state, picks, record, takeErrors, out }) {
  await page.setViewportSize({ width: 1366, height: 900 });
  for (const t of picks) {
    for (const view of t.data.opener === "none" ? ["invitation"] : ["opening", "invitation"]) {
      state.template = t.id;
      state.data = { ...t.data, name1: "" };
      await page.goto(`${base}/edit/t1`);
      await page.locator(".ed-body").waitFor();
      await page.evaluate(() => document.querySelectorAll("details.ed-group").forEach((d) => (d.open = true)));
      if (view === "opening") await page.getByRole("button", { name: /Replay opening/ }).click();
      const input = page.locator("details.ed-group").filter({ has: page.locator("input[type=time]") }).first().locator("input").first();
      await input.click();
      await page.evaluate(() => document.fonts.ready);
      const scope = view === "opening" ? ".ed-preview .opener" : ".ed-preview .invite";
      const names = t.id === t.focus ? ["Piyushaaaa", ...TYPED] : ["Piyushaaaa"];
      for (const full of names) {
        const fails = [], sizes = [];
        await input.fill("");
        const check = async (value) => {
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
          const found = await page.evaluate(spots, { name: value, scope });
          if (view === "opening" && !found.length) return; // this opening does not show the name
          fails.push(...judge(value, value.length < 5 ? found.filter((s) => s.heading) : found));
          const main = found.find((s) => s.heading) ?? found[0];
          sizes.push({ value, size: main?.size, width: main?.width, box: main?.box, lines: main?.lines });
        };
        for (let i = 1; i <= full.length; i++) {
          await input.press(full[i - 1] === " " ? "Space" : full[i - 1]);
          const value = full.slice(0, i);
          if (value.length > 1 && !value.endsWith(" ")) await check(value);
          if (full === "Piyushaaaa" && value === "Piyushaaa") {
            const file = `shots/typing-${t.id}-${view}.png`;
            await page.locator(".ed-preview .phone").screenshot({ path: path.join(out, file) });
            sizes.shot = file;
          }
        }
        const grown = new Map(sizes.map((s) => [s.value, s.size]));
        for (let i = full.length - 1; i > 1; i--) {
          await input.press("Backspace");
          const value = full.slice(0, i);
          if (value.endsWith(" ")) continue;
          await check(value);
          const last = sizes.at(-1);
          if (last && grown.has(value) && Math.abs(last.size - grown.get(value)) > 0.6) fails.push({ type: "size-not-restored", detail: `[${value}] ${grown.get(value)}px → ${last.size}px` });
        }
        if (!sizes.length && view === "opening") continue;
        const peak = sizes.find((s) => s.value === full);
        record({ suite: "typing", template: t.id, name: t.name, occasion: t.occasion, width: "editor", scenario: `${view}: ${full}`, nameFit: peak ? `${peak.size}px ${peak.width}/${peak.box} ×${peak.lines}` : "", shot: sizes.shot ?? "", fails: [...fails.slice(0, 8), ...takeErrors(page)] });
      }
    }
  }
}

/** The same name on the other screens that draw invitations: template preview, published link and the homepage phone. */
export async function runEnvironments({ page, base, state, picks, record, takeErrors }) {
  const check = async (t, where, width, name, scope) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    const found = (await page.evaluate(spots, { name, scope })).filter((s) => s.heading);
    const fails = found.length ? judge(name, found) : [{ type: "name-missing", detail: where }];
    record({ suite: "environments", template: t.id, name: t.name, occasion: t.occasion, width, scenario: `${where}: ${name}`, nameFit: describe(found), fails: [...fails, ...takeErrors(page)] });
  };
  for (const t of picks) {
    for (const name of ["Piyushaaa", "Chandrashekhar"]) {
      for (const [width, height] of [[320, 640], [390, 844], [1366, 900]]) {
        await page.setViewportSize({ width, height });
        await page.goto(`${base}/legal/terms`);
        await page.evaluate((n) => localStorage.setItem("ei:personal", JSON.stringify({ name1: n })), name);
        await page.goto(`${base}/demo/${t.id}`);
        await page.locator(".invite .opener").click({ position: { x: 10, y: 10 }, timeout: 3000 }).catch(() => {});
        await page.locator(".invite .card-hero").waitFor();
        await check(t, "template preview", width, name, ".invite");
        state.template = t.id;
        state.data = { ...t.data, name1: name };
        await page.goto(`${base}/i/test`);
        await page.locator(".invite .opener").click({ position: { x: 10, y: 10 }, timeout: 3000 }).catch(() => {});
        await page.locator(".invite .opener").waitFor({ state: "detached", timeout: 6000 }).catch(() => {});
        await check(t, "published", width, name, ".invite");
      }
    }
  }
  await page.evaluate(() => localStorage.clear());
  // the homepage phone shows its own sample names
  for (const [width, height] of [[320, 640], [390, 844], [1366, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${base}/`);
    await page.locator(".phone-screen .invite .names .name").first().waitFor({ state: "attached" });
    await page.waitForTimeout(5000);
    const sample = (await page.locator(".phone-screen .invite .names .name").first().textContent()).trim();
    await check({ id: "home-phone", name: "Homepage phone", occasion: "" }, "homepage phone", width, sample, ".phone-screen .invite");
  }
}
