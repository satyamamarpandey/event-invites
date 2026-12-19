import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * Keeps invitation text inside its space for every template: the template's own size is the maximum, text shrinks only
 * when its real rendered width does not fit, and returns to that size when it does again. Widths are layout pixels, so
 * rotation, scaling and opening animations do not distort the measurement.
 */

/**
 * Names: one line wherever possible, else balanced lines that break only at spaces.
 * A template that draws a name itself (e.g. on its opening card) gives it a class ending in "open-name".
 */
const NAMES = ".hero .names .name, .names-sm, .og-name, [class*='open-name']";
/** Opening cards that grow with their text: their current width says nothing about the room available. */
const GROWS = ".curtain-center, .fade-card";
/** Everything else wraps naturally; it only shrinks when a single word (or a no-wrap label) is wider than its box. */
const WORDS = ".hero .names .and, .h-section, .h-item, .venue-name, .hero-venue, .hero .eyebrow, .tagline, .subtitle, .card-head .eyebrow, .blessing-text, .monogram, .pill, .cd-num, .cd-label, .plan-title, .seg button, .dresscode .eyebrow, .event-day, .book-page-text, .book-cover-eyebrow, .closing .eyebrow, .plan-sub, .checks label span, .story-when, .dt-date, .dt-time, .wish p, .dresscode .italic";
/** The nearest box whose width the text must respect. */
const BOUNDS = ".ws-card, .card-inner, .event, .plan-tile, .cd-unit, .wish, .book-page, .book-cover-front, .scroll-paper, .curtain-center, .env-letter, .gb-body, .other-venue > div, .opener-guest, .fade-card, .doors-emblem, .opener, .invite";

const MIN_NAME = 15;
/** Floor for one unbroken word in very narrow, wide-lettered layouts: smaller is still better than a split name. */
const MIN_SINGLE_NAME = 11;
const MIN_WORD = 9;
/** A full name stays on one line while it can keep at least this share of the designed size. */
const ONE_LINE_SHARE = 0.7;
const OWN = ["text-transform", "letter-spacing", "font-size", "white-space", "overflow-wrap", "word-break", "text-wrap"];

const px = (v: string) => parseFloat(v) || 0;
const sides = (s: CSSStyleDeclaration) => px(s.paddingLeft) + px(s.paddingRight) + px(s.borderLeftWidth) + px(s.borderRightWidth) + px(s.marginLeft) + px(s.marginRight);

/** Widest the element could ever be inside a card that grows with its content: push it out and see where it is stopped. */
function widest(el: HTMLElement, box: HTMLElement): number {
  const before = el.style.cssText;
  el.style.display = "block";
  el.style.width = "2000px";
  el.style.maxWidth = "none";
  let width = Infinity;
  for (let node = el.parentElement; node; node = node === box ? null : node.parentElement) {
    const s = getComputedStyle(node);
    width = Math.min(width, node.clientWidth - px(s.paddingLeft) - px(s.paddingRight));
  }
  el.style.cssText = before;
  return width;
}

function room(el: HTMLElement): number {
  const own = getComputedStyle(el);
  let used = Math.max(0, px(own.marginLeft)) + Math.max(0, px(own.marginRight));
  let node = el;
  let box = el.parentElement;
  while (box) {
    const style = getComputedStyle(box);
    // a checkbox or icon on the same unwrappable row takes its share
    if (style.display.endsWith("flex") && style.flexDirection === "row" && style.flexWrap === "nowrap")
      for (const other of box.children) if (other !== node) used += (other as HTMLElement).offsetWidth + px(style.columnGap);
    if (box.matches(BOUNDS)) break;
    used += Math.max(0, sides(style));
    node = box;
    box = box.parentElement;
  }
  if (!box) return 0;
  const s = getComputedStyle(box);
  if (box.matches(GROWS)) return Math.min(widest(el, box), 320) - px(own.fontSize) * (own.fontStyle === "italic" ? 0.08 : 0) - 2;
  // shadows and italic strokes paint beyond the measured box
  const shadow = Math.max(0, ...own.textShadow.split(/,(?![^(]*\))/).map((part) => px(part.replace(/.*\)/, "").trim())));
  const italic = own.fontStyle === "italic" ? px(own.fontSize) * 0.08 : 0;
  return box.clientWidth - px(s.paddingLeft) - px(s.paddingRight) - used - shadow - italic - 1;
}

/** Width the element needs: its whole text on one line, or just its widest word. */
function need(el: HTMLElement, size: number, mode: "line" | "word"): number {
  const before = el.style.cssText;
  const s = el.style;
  s.fontSize = `${size}px`;
  if (getComputedStyle(el).display === "inline") s.display = "inline-block";
  s.flex = "none";
  s.minWidth = "0";
  s.maxWidth = "none";
  s.overflowWrap = "normal";
  s.wordBreak = "normal";
  if (mode === "line") s.whiteSpace = "nowrap";
  s.width = mode === "line" ? "max-content" : "min-content";
  const width = el.offsetWidth;
  el.style.cssText = before;
  return width;
}

/** Largest size in [min, max] that fits, or null when even the minimum does not. */
function largest(el: HTMLElement, max: number, min: number, width: number, mode: "line" | "word"): number | null {
  if (need(el, max, mode) <= width) return max;
  if (max <= min || need(el, min, mode) > width) return null;
  let lo = min, hi = max;
  for (let i = 0; i < 8 && hi - lo > 0.25; i++) {
    const mid = (lo + hi) / 2;
    if (need(el, mid, mode) <= width) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo * 4) / 4;
}

/**
 * Measures with transitions off: a transition (even the 0.01ms one reduced-motion visitors get) keeps reporting the old
 * size, so every measurement would be of the previous size. The element's own transition comes back afterwards.
 */
function fit(el: HTMLElement, isName: boolean, width: number): boolean {
  const transition = el.style.transition;
  el.style.transition = "none";
  try {
    return fitNow(el, isName, width);
  } finally {
    void getComputedStyle(el).fontSize; // settle the new size before transitions return, so it is not animated
    el.style.transition = transition;
  }
}

/** Returns true when a name had to be made much smaller than designed. */
function fitNow(el: HTMLElement, isName: boolean, width: number): boolean {
  OWN.forEach((p) => el.style.removeProperty(p));
  el.removeAttribute("data-fit-break");
  const base = px(getComputedStyle(el).fontSize);
  const min = Math.min(base, isName ? MIN_NAME : MIN_WORD);
  if (!isName) {
    // section headings give up wide letter spacing before they get smaller
    if (el.matches(".card-head .eyebrow") && need(el, base, "word") > width) el.style.letterSpacing = "0.08em";
    let size = largest(el, base, min, width, "word");
    if (size === base) return false;
    if (size === null) {
      el.style.letterSpacing = "0.02em"; // widely tracked labels: give up tracking before breaking a word
      size = largest(el, base, min, width, "word");
    }
    if (size === null) {
      el.style.textTransform = "none"; // e.g. a long hashtag: mixed case is narrower and still readable
      size = largest(el, base, min, width, "word");
    }
    el.style.fontSize = `${size ?? min}px`;
    if (size === null) el.style.overflowWrap = "anywhere"; // last resort: never cropped
    return false;
  }
  const words = (el.textContent ?? "").trim().split(/\s+/).length;
  let oneLine = largest(el, base, min, width, "line");
  // widely tracked capitals: give up the tracking before breaking or shrinking past the minimum
  if (oneLine === null && words === 1) {
    el.style.letterSpacing = "0.01em";
    oneLine = largest(el, base, min, width, "line") ?? largest(el, min, Math.min(min, MIN_SINGLE_NAME), width, "line");
  }
  el.style.overflowWrap = "normal";
  el.style.wordBreak = "normal";
  if (oneLine !== null && (words === 1 || oneLine >= base * ONE_LINE_SHARE)) {
    el.style.whiteSpace = "nowrap";
    if (oneLine < base) el.style.fontSize = `${oneLine}px`;
    return oneLine < base * ONE_LINE_SHARE;
  }
  let wrapped = largest(el, Math.max(base * ONE_LINE_SHARE, min), min, width, "word") ?? largest(el, min, Math.min(min, MIN_SINGLE_NAME), width, "word");
  if (wrapped === null) {
    el.style.letterSpacing = "0.01em"; // wide tracking goes before any word is broken
    wrapped = largest(el, Math.max(base * ONE_LINE_SHARE, min), Math.min(min, MIN_SINGLE_NAME), width, "word");
  }
  el.style.whiteSpace = "normal";
  el.style.setProperty("text-wrap", "balance");
  el.style.fontSize = `${wrapped ?? min}px`;
  if (wrapped === null) {
    el.style.overflowWrap = "anywhere";
    el.setAttribute("data-fit-break", ""); // releases the word groups so nothing is cropped
  }
  return true;
}

/** Weekday, day and month can sit side by side: tighten them together until the row is inside its card. */
function fitDateRow(row: HTMLElement) {
  const parts = [...row.children] as HTMLElement[];
  parts.forEach((p) => OWN.forEach((prop) => p.style.removeProperty(prop)));
  const card = row.closest<HTMLElement>(".card-inner");
  if (!card || !card.clientWidth) return;
  const spills = () => {
    const box = card.getBoundingClientRect();
    return parts.some((p) => {
      const r = p.getBoundingClientRect();
      return r.width > 0 && (r.left < box.left - 1 || r.right > box.right + 1);
    });
  };
  for (let i = 0; i < 10 && spills(); i++) {
    parts.forEach((p) => {
      p.style.letterSpacing = "0.02em";
      p.style.fontSize = `${Math.max(MIN_WORD, px(getComputedStyle(p).fontSize) * 0.92)}px`;
    });
  }
}

export function autoFit(root: HTMLElement, onTight?: (tight: boolean) => void): () => void {
  let done = new WeakMap<HTMLElement, { key: string; tight: boolean }>();
  let frame = 0, width = -1, reported: boolean | null = null, alive = true, awaitingFonts = false;

  const stackDates = () => {
    root.querySelectorAll<HTMLElement>(".pill-date").forEach((pill) => {
      const date = pill.querySelector<HTMLElement>(".dt-date"), time = pill.querySelector<HTMLElement>(".dt-time");
      pill.classList.remove("is-stacked");
      // drop the separator dot when the time has moved to its own line
      if (date && time && time.offsetTop > date.offsetTop + date.offsetHeight / 2) pill.classList.add("is-stacked");
    });
  };

  const run = () => {
    let tight = false;
    root.querySelectorAll<HTMLElement>(`${NAMES}, ${WORDS}`).forEach((el) => {
      if (!el.getClientRects().length) return; // hidden: fitted when it shows
      const isName = el.matches(NAMES);
      let available = room(el);
      // a grid cell can be narrower than its box (icon beside label)
      if (!isName && el.parentElement && getComputedStyle(el.parentElement).display.endsWith("grid") && el.clientWidth) available = Math.min(available, el.clientWidth - 1); // clientWidth rounds up
      if (available <= 0) return;
      const key = `${el.textContent}|${Math.round(available)}|${getComputedStyle(el).fontFamily}`;
      let last = done.get(el);
      if (!last || last.key !== key) {
        last = { key, tight: fit(el, isName, available) };
        done.set(el, last);
      }
      tight ||= last.tight;
    });
    // names sharing one row (split layouts) must fit together
    root.querySelectorAll<HTMLElement>(".hero .names").forEach((h) => {
      const names = [...h.querySelectorAll<HTMLElement>(".name")];
      if (names.length < 2 || Math.abs(names[0].offsetTop - names[1].offsetTop) > names[0].offsetHeight / 2) return; // stacked: each already fits
      for (let i = 0; i < 12 && h.clientWidth && h.scrollWidth > h.clientWidth + 1; i++) {
        names.forEach((n) => {
          n.style.fontSize = `${Math.max(MIN_NAME, px(getComputedStyle(n).fontSize) * 0.93)}px`;
          done.delete(n);
        });
      }
    });
    root.querySelectorAll<HTMLElement>(".hero .hero-date").forEach(fitDateRow);
    stackDates();
    if (tight !== reported) onTight?.((reported = tight));
    // Safari does not reliably announce late web fonts, so wait for any that this layout pass started
    if (document.fonts.status === "loading" && !awaitingFonts) {
      awaitingFonts = true;
      document.fonts.ready.then(() => { awaitingFonts = false; reset(); });
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; run(); });
  };
  const reset = () => {
    if (!alive) return;
    done = new WeakMap();
    schedule();
  };

  // text edits are fitted before the next paint, so typing never flashes the oversized text
  const content = new MutationObserver(run);
  content.observe(root, { subtree: true, childList: true, characterData: true });
  const theme = new MutationObserver(reset); // template, fonts, colours, large text
  theme.observe(root, { attributes: true, attributeFilter: ["class", "style"] });
  const size = new ResizeObserver(() => {
    if (root.clientWidth === width) return; // our own changes only alter height
    width = root.clientWidth;
    reset();
  });
  size.observe(root);
  document.fonts.addEventListener("loadingdone", reset);
  document.fonts.ready.then(reset);
  run();

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    content.disconnect();
    theme.disconnect();
    size.disconnect();
    document.fonts.removeEventListener("loadingdone", reset);
  };
}

export function useAutoFitText(ref: RefObject<HTMLElement | null>, onTight?: (tight: boolean) => void) {
  const callback = useRef(onTight);
  callback.current = onTight;
  useLayoutEffect(() => (ref.current ? autoFit(ref.current, (t) => callback.current?.(t)) : undefined), [ref]);
}
