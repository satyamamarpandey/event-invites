// Recipient name on the opening screen: every template, short / normal / long / family / no name, phone to desktop.
import path from "node:path";

export const GUESTS = { short: "Raj", normal: "Satyam", long: "Satyam Adharchandra Pandey", family: "Dr. Rajesh Kumar and Family", none: "" };
const ALL_NAMES = ["Raj", "Satyam", "Piyusha", "Aishwarya", "Chandrashekhar", "Satyam Pandey", "Satyam Adharchandra Pandey", "Mr. and Mrs. Sharma", "The Sharma Family", "Satyam & Piyusha", "Dr. Rajesh Kumar and Family", "Zoë O'Brien-D'Souza", "प्रियंका शर्मा"];
const VIEWPORTS = [[320, 568], [390, 844], [1366, 768]];

function measure(expected) {
  const o = document.querySelector("#stage .opener");
  const r = { visibility: "n/a", fitting: "n/a", contrast: "n/a", overlap: "n/a", fallback: "n/a", fails: [] };
  const add = (col, type, detail) => { r[col] = "FAIL"; r.fails.push({ type, detail: String(detail).slice(0, 120) }); };
  if (!o) return { ...r, fails: [{ type: "no-opener", detail: "" }] };
  const name = o.querySelector(".og-name") ?? o.querySelector(".opener-guest");
  const hint = o.querySelector(".opener-hint");
  if (!expected) {
    r.fallback = "PASS";
    if (name) add("fallback", "empty-personalisation", name.textContent);
    return r;
  }
  r.visibility = r.fitting = r.contrast = r.overlap = "PASS";
  if (!name || !name.textContent.includes(expected)) { add("visibility", "name-missing", name?.textContent); return r; }
  const s = getComputedStyle(name), box = name.getBoundingClientRect(), screen = o.getBoundingClientRect();
  const size = parseFloat(s.fontSize);
  const intro = o.querySelector(".og-intro");
  const support = Math.max(parseFloat(intro ? getComputedStyle(intro).fontSize : 0), parseFloat(hint ? getComputedStyle(hint).fontSize : 0));
  const short = expected.length <= 14;
  if (size < (short ? 26 : 18)) add("visibility", "name-too-small", `${size}px`);
  if (short && size < support * 1.5) add("visibility", "name-not-prominent", `${size}px beside ${support}px`);
  if (box.top < 0 || box.bottom > innerHeight + 1 || box.left < -1 || box.right > innerWidth + 1) add("visibility", "name-off-screen", `${Math.round(box.top)}..${Math.round(box.bottom)}`);
  if (Math.abs(box.left + box.width / 2 - (screen.left + screen.width / 2)) > 4) add("visibility", "name-off-centre", "");

  // never split a word
  const walker = document.createTreeWalker(name, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode())
    for (const m of n.textContent.matchAll(/[^\s\-]+/g)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((x) => x.width > 0);
      if (rects.some((x) => Math.abs(x.top - rects[0].top) > size * 0.6)) add("fitting", "word-split", m[0]);
    }
  if (name.scrollWidth > name.clientWidth + 2 && s.display !== "inline") add("fitting", "name-clipped", `${name.scrollWidth} > ${name.clientWidth}`);

  // contrast against the nearest painted background behind the name
  const rgb = (c) => { const v = c.match(/-?[\d.]+/g)?.map(Number) ?? []; const k = c.startsWith("color(") ? 255 : 1; return { c: v.slice(0, 3).map((x) => x * k), a: v[3] ?? 1 }; };
  const lum = (c) => c.map((x) => (x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
  let bg = null;
  for (let el = name; el && el !== o && !bg; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.a > 0.85) bg = c.c; }
  if (!bg) add("contrast", "no-plain-backing", "name sits directly on artwork");
  else {
    const [a, b] = [lum(rgb(s.color).c), lum(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    if (ratio < 3) add("contrast", "low-contrast", ratio.toFixed(2));
  }

  if (hint) {
    const h = getComputedStyle(hint), back = rgb(h.backgroundColor);
    if (back.a > 0.85) {
      const [a, b] = [lum(rgb(h.color).c), lum(back.c)].sort((x, y) => y - x);
      if ((a + 0.05) / (b + 0.05) < 3) add("contrast", "instruction-unreadable", ((a + 0.05) / (b + 0.05)).toFixed(2));
    }
  }

  // nothing drawn over the name, and it keeps clear of the instruction
  for (const fx of [0.1, 0.5, 0.9]) for (const fy of [0.3, 0.7]) {
    const top = document.elementFromPoint(box.left + box.width * fx, box.top + box.height * fy);
    if (top && !name.contains(top) && !top.contains(name)) add("overlap", "covered-by", top.className?.baseVal ?? top.className ?? top.tagName);
  }
  if (hint) { const h = hint.getBoundingClientRect(); if (h.top < box.bottom - 1 && h.bottom > box.top + 1) add("overlap", "overlaps-instruction", ""); }
  o.querySelectorAll(".curtain-center, .envelope, .book, .giftbox, .doors-emblem, .scroll, .fade-card").forEach((art) => {
    const a = art.getBoundingClientRect();
    const plate = (name.closest(".opener-guest") ?? name).getBoundingClientRect();
    if (a.width && plate.top < a.bottom - 6 && plate.bottom > a.top + 6 && plate.left < a.right && plate.right > a.left) add("overlap", "overlaps-artwork", art.className);
  });
  return r;
}

export async function runPersonalization({ page, list, record, takeErrors, settle, out }) {
  for (const t of list) {
    if (t.opener === "none") { record({ suite: "personalization", template: t.id, name: t.name, occasion: t.occasion, status: "SKIP", scenario: "no opening screen" }); continue; }
    for (const [width, height] of VIEWPORTS) {
      await page.setViewportSize({ width, height });
      const names = width === 390 && ["rajwada", "balloon-pop"].includes(t.id) ? { ...GUESTS, ...Object.fromEntries(ALL_NAMES.map((n) => [n, n])) } : GUESTS;
      for (const [scenario, guest] of Object.entries(names)) {
        await page.evaluate((j) => window.harness.render(j), { id: t.id, scenario: "normal", width, opener: true, guest });
        await settle(page);
        const r = await page.evaluate(measure, guest);
        let shot = "";
        if ((width === 390 && scenario in GUESTS) || r.fails.length) {
          shot = `shots/${t.id}-guest-${scenario}-${width}.jpg`;
          await page.screenshot({ path: path.join(out, shot), type: "jpeg", quality: 70 });
        }
        record({ suite: "personalization", template: t.id, name: t.name, occasion: t.occasion, width: `${width}×${height}`, scenario: `guest-${scenario}`, shot, visibility: r.visibility, fitting: r.fitting, contrast: r.contrast, overlap: r.overlap, fallback: r.fallback, fails: [...r.fails, ...takeErrors(page)] });
      }
    }
  }
}
