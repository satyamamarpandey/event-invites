// Runs inside the page: is the welcome splash readable and tidy? Returns { fails: string[], info }.
export function splashLayout() {
  const fails = [];
  const root = document.querySelector(".welcome-splash");
  if (!root) return { fails: ["no welcome screen"], info: {} };
  const box = (el) => el.getBoundingClientRect();
  const name = root.querySelector(".ws-open-name");
  const card = root.querySelector(".ws-card");
  const art = root.querySelector(".ws-card > .ws-art");
  const vw = innerWidth, vh = innerHeight;
  const c = box(card);
  if (c.top < -1 || c.bottom > vh + 1 || c.left < -1 || c.right > vw + 1) fails.push(`composition outside the screen ${JSON.stringify([c.top, c.bottom, c.left, c.right].map(Math.round))} in ${vw}x${vh}`);
  const n = box(name);
  if (name.scrollWidth > name.clientWidth + 1) fails.push(`name clipped ${name.scrollWidth}>${name.clientWidth}`);
  if (n.left < c.left - 1 || n.right > c.right + 1) fails.push("name wider than its space");
  const size = parseFloat(getComputedStyle(name).fontSize);
  if (size < 15) fails.push(`name too small ${size}px`);
  // every word stays whole: one box per word means it was never split across lines
  const text = name.firstChild;
  let broken = "";
  if (text && text.nodeType === 3) {
    const re = /\S+/g;
    for (let m; (m = re.exec(text.data));) {
      const r = document.createRange();
      r.setStart(text, m.index);
      r.setEnd(text, m.index + m[0].length);
      if ([...r.getClientRects()].filter((x) => x.width > 0).length > 1) broken = m[0];
    }
  }
  if (broken) fails.push(`word split across lines: ${broken}`);
  const lines = Math.round(n.height / parseFloat(getComputedStyle(name).lineHeight || size * 1.15));
  const words = (name.textContent || "").trim().split(/\s+/).length;
  if (lines > words) fails.push(`${lines} lines for ${words} words`);
  if (art) {
    const a = box(art);
    if (a.bottom > n.top + 1 && a.top < n.bottom - 1 && a.right > n.left && a.left < n.right) fails.push("artwork overlaps the name");
    if (a.width < 40 || a.height < 40) fails.push(`artwork too small ${Math.round(a.width)}x${Math.round(a.height)}`);
  }
  const rgb = (v) => { const x = v.match(/[\d.]+/g).map(Number); return v.startsWith("color(") ? x.slice(0, 3).map((y) => y * 255) : x.slice(0, 3); };
  const lum = (v) => rgb(v).reduce((s, y, i) => { y /= 255; return s + (y <= .03928 ? y / 12.92 : ((y + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i]; }, 0);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + .05) / (Math.min(x, y) + .05)).toFixed(2); };
  // the text sits on the card; behind a see-through card it is the page itself
  const cardBg = getComputedStyle(card).backgroundColor;
  const bg = /rgba\(.*, 0\)$|transparent/.test(cardBg) ? getComputedStyle(root).backgroundColor : cardBg;
  const nameContrast = ratio(getComputedStyle(name).color, bg);
  if (nameContrast < 3) fails.push(`name contrast ${nameContrast}`);
  const greeting = root.querySelector(".ws-greeting");
  const greetContrast = greeting ? ratio(getComputedStyle(greeting).color, bg) : null;
  if (greeting && greetContrast < 4.5) fails.push(`greeting contrast ${greetContrast}`);
  const message = root.querySelector(".ws-message");
  if (message) { const m = ratio(getComputedStyle(message).color, bg); if (m < 4.5) fails.push(`message contrast ${m}`); }
  if (!root.querySelector(".ws-skip")) fails.push("no skip button");
  if (document.documentElement.scrollWidth > vw + 1) fails.push("page scrolls sideways");
  return { fails, info: { size, lines, nameContrast, greetContrast, art: art?.className ?? "none" } };
}
