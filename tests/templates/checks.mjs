// Layout assertions, run inside the page against one rendered invitation.
export function inspect() {
  const root = document.querySelector("#stage .invite");
  const fails = [];
  const add = (type, detail) => fails.push({ type, detail: String(detail).slice(0, 140) });
  if (!root) return { fails: [{ type: "no-render", detail: "" }], names: [] };
  const where = (el) => `${el.closest(".card")?.id.replace("s-", "") ?? "page"} .${String(el.className).split(" ")[0] || el.tagName.toLowerCase()}`;
  const skip = ".card-decor, .invite-page-decor, [aria-hidden='true'], .cal-menu:not(.is-open), .opener, details:not([open]) p";
  const visible = (el) => {
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length > 0;
  };
  const scroller = (el) => {
    for (let p = el; p && p !== root; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return true;
    return false;
  };

  if (root.scrollWidth > root.clientWidth + 1) add("horizontal-overflow", `${root.scrollWidth} > ${root.clientWidth}`);

  // every word of real text: never split across lines, never outside its card, never unreadably small
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest("option, style, script, svg")) continue;
    const decorative = el.closest(skip) && !el.closest(".names, .hero-date");
    if (decorative || !visible(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < 9) add("tiny-text", `${where(el)} ${size}px "${node.textContent.trim()}"`);
    const card = el.closest(".card");
    const box = card?.getBoundingClientRect();
    for (const m of node.textContent.matchAll(/[^\s\-–—/·]+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0);
      if (!rects.length) continue;
      const typedWord = el.closest(".typed-word");
      if (!typedWord && rects.some((r) => Math.abs(r.top - rects[0].top) > size * 0.6)) add("word-split", `${where(el)} "${m[0]}"`);
      if (box && !scroller(el) && rects.some((r) => r.left < box.left - 1.5 || r.right > box.right + 1.5)) add("text-outside-card", `${where(el)} "${m[0]}"`);
    }
  }

  // names: each word on one line, a single word name on one line, letter-per-span names included
  const names = [...root.querySelectorAll(".card-hero .names .name, .names-sm")].map((el) => {
    const s = getComputedStyle(el);
    const chars = [...el.querySelectorAll(".typed-ch")];
    const r = document.createRange();
    r.selectNodeContents(el);
    const rects = chars.length ? chars.map((c) => c.getBoundingClientRect()) : [...r.getClientRects()].filter((x) => x.width > 0);
    const lh = parseFloat(s.fontSize) * 0.6;
    const tops = rects.map((x) => x.top).sort((a, b) => a - b);
    const lines = tops.reduce((n, t, i) => (i && t - tops[i - 1] > lh ? n + 1 : n), 1);
    const text = (el.textContent || "").trim();
    if (lines > 1 && !/[\s -]/.test(text)) add("name-wrap", `"${text}" on ${lines} lines`);
    const words = text.split(/[\s ]+/).length;
    if (lines > Math.max(1, words)) add("name-wrap", `"${text}" on ${lines} lines`);
    if (el.scrollWidth > el.clientWidth + 2 && s.display !== "inline") add("name-clipped", `"${text}" ${el.scrollWidth} > ${el.clientWidth}`);
    return { text, lines, size: Math.round(parseFloat(s.fontSize) * 10) / 10 };
  });

  const inner = (el) => el.closest(".card-inner")?.getBoundingClientRect();
  root.querySelectorAll(".card .pill, .card .field, .card .seg, .card .event, .card .plan-tile, .card .dresscode, .card .stepper").forEach((el) => {
    if (!visible(el) || scroller(el)) return;
    const a = el.getBoundingClientRect(), b = inner(el);
    if (b && (a.left < b.left - 1.5 || a.right > b.right + 1.5)) add("outside-container", `${where(el)} "${(el.textContent || "").trim().slice(0, 30)}"`);
  });

  root.querySelectorAll(".plan").forEach((p) => {
    const tiles = [...p.children].map((c) => c.getBoundingClientRect());
    const regular = tiles.length % 2 ? tiles.slice(0, -1) : tiles;
    if (regular.length && Math.max(...regular.map((t) => t.width)) - Math.min(...regular.map((t) => t.width)) > 2) add("unequal-action-cards", "");
  });
  root.querySelectorAll(".events").forEach((ev) => {
    if (ev.children.length !== 1) return;
    const a = ev.getBoundingClientRect(), b = ev.firstElementChild.getBoundingClientRect();
    if (Math.abs(b.left - a.left - (a.right - b.right)) > 4) add("off-center-event", "");
  });
  // swipeable functions: at rest a card is either wholly visible or not visible at all
  root.querySelectorAll(".events:not(.events-list)").forEach((track) => {
    const clip = track.getBoundingClientRect();
    [...track.children].forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const seen = Math.min(r.right, clip.right) - Math.max(r.left, clip.left);
      if (seen > 1.5 && seen < r.width - 1.5) add("partial-slide", `card ${i + 1} shows ${Math.round(seen)} of ${Math.round(r.width)}px`);
    });
  });
  // a date or a time never breaks across lines
  root.querySelectorAll(".dt-date, .dt-time, .event-day, .event-date .tiny").forEach((el) => {
    if (!visible(el)) return;
    range.selectNodeContents(el);
    const tops = [...range.getClientRects()].filter((r) => r.width > 0).map((r) => r.top);
    if (Math.max(...tops) - Math.min(...tops) > parseFloat(getComputedStyle(el).fontSize) * 0.6) add("date-broken", `${where(el)} "${el.textContent}"`);
    const box = el.closest(".card")?.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (box && !scroller(el) && (r.left < box.left - 1.5 || r.right > box.right + 1.5)) add("date-outside-card", el.textContent);
  });

  root.querySelectorAll(".checks label").forEach((l) => {
    const box = l.querySelector("input").getBoundingClientRect(), text = l.querySelector("span").getBoundingClientRect();
    if (Math.abs((box.top + box.bottom) / 2 - (text.top + text.bottom) / 2) > 4 || box.right > text.left + 1) add("checkbox-alignment", l.textContent);
  });
  root.querySelectorAll(".card img").forEach((i) => i.complete && !i.naturalWidth && add("missing-image", i.src));
  root.querySelectorAll(".card-inner").forEach((c) => {
    if (!c.textContent.trim() && !c.querySelector("img, svg, iframe, input")) add("empty-section", c.closest(".card").id);
  });
  return { fails, names };
}
