/**
 * Personalised logos: a vector monogram built from the hosts' initials ("P & L" for Piyusha weds Lionel).
 * Pure string output so the same code draws the logo in the invite, the editor, downloads (SVG/PNG)
 * and the per-invite favicon served by the worker.
 */
import type { InviteData } from "./model";

export type LogoStyle = "auto" | "text" | "botanical" | "wreath" | "ring" | "crest" | "arch" | "diamond" | "deco" | "seal" | "floral" | "interlock" | "minimal";
export type DrawnLogoStyle = Exclude<LogoStyle, "auto" | "text">;

export const LOGO_STYLES: { id: DrawnLogoStyle; label: string }[] = [
  { id: "botanical", label: "Botanical interlock" },
  { id: "wreath", label: "Laurel wreath" },
  { id: "ring", label: "Classic ring" },
  { id: "crest", label: "Royal crest" },
  { id: "arch", label: "Temple arch" },
  { id: "floral", label: "Floral" },
  { id: "seal", label: "Wax seal" },
  { id: "diamond", label: "Diamond" },
  { id: "deco", label: "Art Deco" },
  { id: "interlock", label: "Interlocked" },
  { id: "minimal", label: "Minimal" },
];

export type LogoParts = { a: string; b?: string };

export type LogoInput = LogoParts & {
  style: DrawnLogoStyle;
  date?: string; // already formatted, e.g. "21 · 02 · 2027"
  ink: string; // letters
  accent: string; // frame and ornaments
  bg: string; // used by the seal fill text and the optional background
  heading: string; // CSS font-family value for the letters
  script: string; // CSS font-family value for the ampersand
  background?: boolean; // paint a rounded square behind (favicons, downloads)
  font?: string; // CSS font-family for the letters of the botanical style (defaults to heading)
  uid?: string; // unique suffix for gradient/path ids when several logos share a page
  fontCss?: string; // @font-face rules to embed (portable downloads)
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const first = (s: string) => Array.from(s.trim())[0]?.toUpperCase() ?? "";

/** Initials from the names, or from the "Monogram" override (e.g. "P&L", "P + L", "A·M", "KB"). */
export function logoParts(d: Pick<InviteData, "monogram" | "name1" | "name2" | "nameMode">): LogoParts {
  const o = d.monogram?.trim();
  if (o) {
    const split = o.split(/\s*(?:&|\+|·|\||\/|\band\b|\bweds\b)\s*/i).filter(Boolean);
    if (split.length >= 2) return { a: Array.from(split[0]).slice(0, 2).join(""), b: Array.from(split[1]).slice(0, 2).join("") };
    return { a: Array.from(o.replace(/\s+/g, "")).slice(0, 3).join("") };
  }
  if (d.nameMode === "couple") return { a: first(d.name1) || "A", b: first(d.name2) || "B" };
  if (d.nameMode === "group") {
    const words = (d.name1 || "").replace(/^the\s+/i, "").split(/\s+/).filter(Boolean);
    return { a: words.slice(0, 2).map(first).join("") || "★" };
  }
  return { a: first(d.name1) || "★" };
}

/** Compact date for the logo: day-first everywhere except the US. */
export function logoDate(d: Pick<InviteData, "date" | "locale">) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date || "");
  if (!m) return "";
  return d.locale === "en-US" ? `${m[2]} · ${m[3]} · ${m[1]}` : `${m[3]} · ${m[2]} · ${m[1]}`;
}

/* ---------- Botanical line art (stroke only, draws itself in) ---------- */
const P = (d: string) => `<path class="lg-draw lg-bot" pathLength="1" d="${d}"/>`;
const PS = (d: string) => `<path class="lg-draw lg-bot lg-solid" pathLength="1" d="${d}"/>`; // paper-filled so overlaps stay clean

/** A peony: two rings of broad petals with wavy tips around a cupped centre, all in fine outline. */
function bloom(x: number, y: number, r: number, rot = 0) {
  const petal = (k: number) =>
    `M0 ${f(-0.22 * k)} C${f(-0.48 * k)} ${f(-0.3 * k)} ${f(-0.72 * k)} ${f(-0.74 * k)} ${f(-0.46 * k)} ${f(-0.95 * k)} Q${f(-0.27 * k)} ${f(-1.08 * k)} ${f(-0.11 * k)} ${f(-0.93 * k)} Q0 ${f(-1.06 * k)} ${f(0.12 * k)} ${f(-0.93 * k)} Q${f(0.28 * k)} ${f(-1.08 * k)} ${f(0.46 * k)} ${f(-0.95 * k)} C${f(0.72 * k)} ${f(-0.74 * k)} ${f(0.48 * k)} ${f(-0.3 * k)} 0 ${f(-0.22 * k)}`;
  let s = "";
  for (let i = 0; i < 5; i++) s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot + i * 72)})">${PS(petal(r))}</g>`;
  for (let i = 0; i < 5; i++) s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot + 36 + i * 72)})">${PS(petal(r * 0.62))}</g>`;
  s += P(`M${f(x - r * 0.2)} ${f(y)} A${f(r * 0.2)} ${f(r * 0.17)} 0 1 0 ${f(x + r * 0.2)} ${f(y)}`);
  for (let i = 0; i < 6; i++) {
    const a = ((rot + i * 60) * Math.PI) / 180;
    s += `<circle class="lg-dot" cx="${f(x + Math.cos(a) * r * 0.1)}" cy="${f(y + Math.sin(a) * r * 0.1)}" r="${f(Math.max(0.55, r * 0.035))}"/>`;
  }
  return s;
}

/** A rose bud: closed spiral of two petals with a calyx. */
function bud(x: number, y: number, r: number, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">${PS(`M0 0 C${f(-r)} ${f(-r * 0.4)} ${f(-r * 0.6)} ${f(-r * 1.6)} 0 ${f(-r * 1.7)} C${f(r * 0.6)} ${f(-r * 1.6)} ${f(r)} ${f(-r * 0.4)} 0 0`)}${P(`M${f(-r * 0.2)} ${f(-r * 1.4)} C${f(r * 0.3)} ${f(-r)} ${f(r * 0.25)} ${f(-r * 0.5)} ${f(-r * 0.1)} ${f(-r * 0.2)}`)}${P(`M0 0 L${f(-r * 0.7)} ${f(-r * 0.5)} M0 0 L${f(r * 0.7)} ${f(-r * 0.5)}`)}</g>`;
}

/** A leaf outline with a centre vein. */
function lineLeaf(x: number, y: number, len: number, rot: number) {
  const w = len * 0.32;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">${PS(`M0 0 C${f(w)} ${f(-len * 0.3)} ${f(w * 0.8)} ${f(-len * 0.75)} 0 ${f(-len)} C${f(-w * 0.8)} ${f(-len * 0.75)} ${f(-w)} ${f(-len * 0.3)} 0 0`)}${P(`M0 ${f(-len * 0.05)} Q${f(w * 0.12)} ${f(-len * 0.5)} 0 ${f(-len * 0.9)}`)}</g>`;
}

function botanicalArt(): string {
  // A spray climbing the right side of the letters (as on fine stationery), plus a small sprig bottom-left.
  return (
    `<g class="lg-spray" transform="translate(-8 4)">` +
    P("M120 168 C150 158 172 132 170 102 C168 78 158 62 146 54") +
    P("M170 104 C178 98 186 96 194 98") +
    P("M164 136 C174 140 182 150 184 162") +
    P("M146 54 C138 40 126 34 114 34") +
    lineLeaf(160, 76, 17, 28) +
    lineLeaf(172, 84, 14, -38) +
    lineLeaf(168, 122, 16, 74) +
    lineLeaf(152, 150, 14, 116) +
    lineLeaf(122, 36, 13, -64) +
    lineLeaf(132, 34, 11, -12) +
    bud(194, 98, 5.5, 64) +
    bud(184, 163, 5.5, 160) +
    bloom(176, 120, 14, -10) +
    bloom(146, 50, 22, 6) +
    `</g><g class="lg-spray lg-spray-2">` +
    P("M76 170 C62 178 48 180 34 176") +
    lineLeaf(62, 176, 12, -112) +
    lineLeaf(48, 180, 10, -150) +
    bloom(36, 168, 10, 24) +
    `</g>`
  );
}

const C = 100; // centre of the 200×200 viewBox
const pt = (r: number, deg: number) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)] as const;
const f = (n: number) => Math.round(n * 10) / 10;

function leaf(x: number, y: number, rot: number, len = 9, w = 3.4) {
  return `<ellipse class="lg-leaf" cx="${f(x)}" cy="${f(y)}" rx="${len}" ry="${w}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})"/>`;
}

function flower(x: number, y: number, r: number) {
  let s = "";
  for (let i = 0; i < 5; i++) {
    const [px, py] = [x + r * Math.cos((i * 72 - 90) * (Math.PI / 180)), y + r * Math.sin((i * 72 - 90) * (Math.PI / 180))];
    s += `<ellipse class="lg-leaf" cx="${f(px)}" cy="${f(py)}" rx="${f(r * 0.75)}" ry="${f(r * 0.5)}" transform="rotate(${i * 72} ${f(px)} ${f(py)})"/>`;
  }
  return s + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.45)}" class="lg-dot"/>`;
}

/** Frame art for each style. `cy` is where the letters should be vertically centred. */
function frame(style: DrawnLogoStyle, hasDate: boolean): { art: string; cy: number; size: number; dateY: number; arcDate?: boolean } {
  const cy = hasDate ? 94 : 102;
  switch (style) {
    case "botanical":
      return { art: botanicalArt(), cy: 100, size: 1, dateY: 192 };
    case "wreath": {
      let leaves = "";
      for (let i = 0; i < 11; i++) {
        const t = 112 + i * 12.5; // left branch: bottom → top
        const r = 80 + (i % 2 ? 5 : -5);
        const [x, y] = pt(r, t);
        leaves += leaf(x, y, t + 90 + (i % 2 ? 28 : -28));
        const [x2, y2] = pt(r, 180 - t); // mirrored right branch
        leaves += leaf(x2, y2, 180 - t + 90 - (i % 2 ? 28 : -28));
      }
      const stem = (a: number, b: number) => {
        const [x1, y1] = pt(80, a);
        const [x2, y2] = pt(80, b);
        return `<path class="lg-draw lg-thin" pathLength="1" d="M${f(x1)} ${f(y1)} A80 80 0 0 ${a < b ? 1 : 0} ${f(x2)} ${f(y2)}"/>`;
      };
      return { art: stem(108, 250) + stem(72, -70) + `<g class="lg-leaves">${leaves}</g><circle cx="100" cy="183" r="3" class="lg-dot"/>`, cy, size: 1, dateY: 150 };
    }
    case "ring":
      return {
        art: `<circle class="lg-draw" pathLength="1" cx="100" cy="100" r="92"/><circle class="lg-draw lg-thin" pathLength="1" cx="100" cy="100" r="86"/><path id="lg-arc-UID" d="M24 100 A76 76 0 0 0 176 100" fill="none" stroke="none"/>`,
        cy,
        size: 0.95,
        dateY: 146,
      };
    case "crest":
      return {
        art: `<path class="lg-fill" d="M76 30 L71 12 L86 21 L100 7 L114 21 L129 12 L124 30 Z"/><path class="lg-draw" pathLength="1" d="M100 36 L164 48 V104 C164 148 134 174 100 190 C66 174 36 148 36 104 V48 Z"/><path class="lg-draw lg-thin" pathLength="1" d="M100 44 L156 55 V104 C156 143 130 166 100 181 C70 166 44 143 44 104 V55 Z"/>`,
        cy: hasDate ? 100 : 108,
        size: 0.85,
        dateY: 152,
      };
    case "arch":
      return {
        art: `<circle cx="100" cy="12" r="4" class="lg-dot"/><path class="lg-fill" d="M100 18 C96 24 96 28 100 30 C104 28 104 24 100 18 Z"/><path class="lg-draw" pathLength="1" d="M28 192 V100 A72 72 0 0 1 172 100 V192"/><path class="lg-draw lg-thin" pathLength="1" d="M36 192 V102 A64 64 0 0 1 164 102 V192"/><path class="lg-draw" pathLength="1" d="M16 192 H184"/>`,
        cy: hasDate ? 112 : 120,
        size: 0.88,
        dateY: 166,
      };
    case "diamond":
      return {
        art: `<polygon class="lg-draw" pathLength="1" points="100,6 194,100 100,194 6,100"/><polygon class="lg-draw lg-thin" pathLength="1" points="100,16 184,100 100,184 16,100"/><circle cx="100" cy="6" r="3.5" class="lg-dot"/><circle cx="194" cy="100" r="3.5" class="lg-dot"/><circle cx="100" cy="194" r="3.5" class="lg-dot"/><circle cx="6" cy="100" r="3.5" class="lg-dot"/>`,
        cy,
        size: 0.82,
        dateY: 140,
      };
    case "deco": {
      let rays = "";
      for (let i = 0; i < 9; i++) {
        const a = -160 + i * 17.5;
        const [x1, y1] = [100 + 12 * Math.cos((a * Math.PI) / 180), 50 + 12 * Math.sin((a * Math.PI) / 180)];
        const [x2, y2] = [100 + (i % 2 ? 22 : 30) * Math.cos((a * Math.PI) / 180), 50 + (i % 2 ? 22 : 30) * Math.sin((a * Math.PI) / 180)];
        rays += `<path class="lg-draw lg-thin" pathLength="1" d="M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}"/>`;
      }
      return {
        art: `<polygon class="lg-draw" pathLength="1" points="58,8 142,8 192,58 192,142 142,192 58,192 8,142 8,58"/><polygon class="lg-draw lg-thin" pathLength="1" points="62,16 138,16 184,62 184,138 138,184 62,184 16,138 16,62"/>${rays}<path class="lg-draw lg-thin" pathLength="1" d="M64 ${hasDate ? 138 : 150} H136 M76 ${hasDate ? 143 : 155} H124"/>`,
        cy: hasDate ? 104 : 110,
        size: 0.8,
        dateY: 164,
      };
    }
    case "seal": {
      const pts: string[] = [];
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * Math.PI * 2;
        const r = 90 + 3.2 * Math.sin(a * 22) + 1.6 * Math.sin(a * 7 + 1);
        pts.push(`${f(C + r * Math.cos(a))},${f(C + r * Math.sin(a))}`);
      }
      return {
        art: `<polygon class="lg-seal" points="${pts.join(" ")}"/><circle class="lg-seal-ring" cx="100" cy="100" r="74"/><circle class="lg-seal-ring" cx="100" cy="100" r="70" stroke-dasharray="1 4"/>`,
        cy,
        size: 0.82,
        dateY: 146,
      };
    }
    case "floral":
      return {
        art: `<circle class="lg-draw lg-thin" pathLength="1" cx="100" cy="100" r="84"/><g class="lg-leaves">${flower(...pt(84, -132), 9)}${leaf(...pt(84, -112), -22, 10, 3.6)}${leaf(...pt(84, -152), 62, 10, 3.6)}${flower(...pt(84, 48), 9)}${leaf(...pt(84, 68), 158, 10, 3.6)}${leaf(...pt(84, 28), 242, 10, 3.6)}${flower(...pt(84, -45), 4.5)}${flower(...pt(84, 135), 4.5)}</g>`,
        cy,
        size: 0.92,
        dateY: 148,
      };
    case "interlock":
      return { art: `<path class="lg-draw lg-thin" pathLength="1" d="M52 ${hasDate ? 160 : 170} H148"/><circle cx="100" cy="${hasDate ? 160 : 170}" r="3" class="lg-dot"/>`, cy: hasDate ? 92 : 98, size: 1.25, dateY: 180 };
    case "minimal":
      return { art: "", cy, size: 1, dateY: 146 };
  }
}

export function logoSvg(i: LogoInput): string {
  const hasDate = !!i.date;
  const fr = frame(i.style, hasDate);
  const letters = (s: string) => Array.from(s).length;
  const seal = i.style === "seal";
  const ink = seal ? i.bg : i.ink;
  const amp = seal ? i.bg : i.accent;
  const u = i.uid ?? Math.random().toString(36).slice(2, 8);
  const foil = `lg-foil-${u}`;
  const hex = /^#[0-9a-fA-F]{3,8}$/.test(i.accent);
  const light = hex ? shade(i.accent, 0.45) : `color-mix(in srgb, ${i.accent} 55%, #fff6d8)`;
  const dark = hex ? shade(i.accent, -0.3) : `color-mix(in srgb, ${i.accent} 70%, #000)`;
  const defs = `<defs><linearGradient id="${foil}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:${i.accent}"/><stop offset=".46" style="stop-color:${light}"/><stop offset=".58" style="stop-color:${i.accent}"/><stop offset="1" style="stop-color:${dark}"/></linearGradient></defs>`;
  let body = "";
  if (i.style === "botanical") {
    const lf = i.font ?? i.heading;
    if (i.b) {
      const long = letters(i.a) + letters(i.b) > 2;
      const s = long ? 70 : 102;
      body =
        `<text class="lg-b" x="${long ? 80 : 86}" y="${long ? 106 : 112}" font-size="${s}" style="fill:url(#${foil});font-family:${lf}">${esc(i.a)}</text>` +
        `<text class="lg-b lg-b2" x="${long ? 122 : 118}" y="${long ? 152 : 160}" font-size="${s}" style="fill:url(#${foil});stroke:${i.bg};font-family:${lf}">${esc(i.b)}</text>`;
    } else {
      const n = letters(i.a);
      const s = n === 1 ? 118 : n === 2 ? 80 : 58;
      body = `<text class="lg-b" x="94" y="${f(100 + s * 0.36)}" font-size="${s}" style="fill:url(#${foil});font-family:${lf}">${esc(i.a)}</text>`;
    }
  } else if (i.style === "interlock" && i.b) {
    const s = 96 * fr.size * 0.8;
    body = `<text class="lg-l" x="${C - 20}" y="${fr.cy + s * 0.34}" font-size="${f(s)}" style="fill:${ink}">${esc(i.a)}</text><text class="lg-l lg-l2" x="${C + 22}" y="${fr.cy + s * 0.34 + 16}" font-size="${f(s)}" style="fill:${i.accent};opacity:.92">${esc(i.b)}</text>`;
  } else if (i.b) {
    const long = letters(i.a) + letters(i.b) > 2;
    const s = (long ? 44 : 62) * fr.size;
    const gap = (long ? 46 : 36) * fr.size;
    const y = fr.cy + s * 0.34;
    if (i.style === "minimal") {
      body = `<text class="lg-l" x="${C - 26}" y="${y}" font-size="${f(s)}" style="fill:${ink}">${esc(i.a)}</text><path class="lg-draw" pathLength="1" d="M100 ${f(fr.cy - s * 0.55)} V${f(fr.cy + s * 0.55)}"/><text class="lg-l" x="${C + 26}" y="${y}" font-size="${f(s)}" style="fill:${ink}">${esc(i.b)}</text>`;
    } else {
      body = `<text class="lg-l" x="${f(C - gap)}" y="${f(y)}" font-size="${f(s)}" style="fill:${ink}">${esc(i.a)}</text><text class="lg-amp" x="${C}" y="${f(y)}" font-size="${f(s * 0.72)}" style="fill:${amp};font-family:${esc(i.script)}">&amp;</text><text class="lg-l" x="${f(C + gap)}" y="${f(y)}" font-size="${f(s)}" style="fill:${ink}">${esc(i.b)}</text>`;
    }
  } else {
    const n = letters(i.a);
    const s = (n === 1 ? 92 : n === 2 ? 64 : 48) * fr.size;
    body = `<text class="lg-l" x="${C}" y="${f(fr.cy + s * 0.34)}" font-size="${f(s)}" style="fill:${ink}">${esc(i.a)}</text>`;
    if (i.style === "minimal") body += `<path class="lg-draw lg-thin" pathLength="1" d="M70 ${f(fr.cy - s * 0.62)} H130 M70 ${f(fr.cy + s * 0.5)} H130"/>`;
  }
  let date = "";
  if (i.date) {
    date = fr.arcDate
      ? `<text class="lg-date" font-size="10.5" style="fill:${i.accent}"><textPath href="#lg-arc-${u}" startOffset="50%">${esc(i.date)}</textPath></text>`
      : `<text class="lg-date" x="${C}" y="${fr.dateY}" font-size="10.5" style="fill:${seal ? i.bg : i.accent}">${esc(i.date)}</text>`;
  }
  const bg = i.background ? `<rect width="200" height="200" rx="40" style="fill:${i.bg}"/>` : "";
  const scale = i.background ? `<g transform="translate(14 14) scale(.86)">` : "<g>";
  const css =
    `${i.fontCss ?? ""}` +
    `.lg-draw{fill:none;stroke:${i.accent};stroke-width:1.6}.lg-thin{stroke-width:.8}.lg-leaf,.lg-dot,.lg-fill{fill:${i.accent}}` +
    `.lg-seal{fill:${i.accent}}.lg-seal-ring{fill:none;stroke:${i.bg};stroke-opacity:.55;stroke-width:1}` +
    `.lg-l{font-family:${i.heading};text-anchor:middle;letter-spacing:.02em}.lg-amp{text-anchor:middle;font-style:italic}` +
    `.lg-b{text-anchor:middle;font-weight:400;letter-spacing:0}.lg-b2{stroke-width:3.2px;paint-order:stroke;stroke-linejoin:round}.lg-bot{stroke-width:.85;stroke-linecap:round;stroke-linejoin:round}.lg-solid{fill:${i.bg}}` +
    `.lg-date{font-family:${i.heading};text-anchor:middle;letter-spacing:.22em}`;
  const art = fr.art.replace("lg-arc-UID", `lg-arc-${u}`);
  const front = i.style === "botanical" ? `${body}${art}` : `${art}${body}`; // florals wind over the letters
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${esc([i.a, i.b].filter(Boolean).join(" & "))}">${defs}<style>${css}</style>${bg}${scale}${front}${date}</g></svg>`;
}

/** Resolve "auto": the template's preferred style, else a sensible default for the occasion. */
/** Lighten (amt > 0) or darken (amt < 0) a hex colour. */
function shade(hex: string, amt: number) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
}

export function resolveLogoStyle(style: LogoStyle | undefined, templatePref: DrawnLogoStyle | undefined, occasion: string): DrawnLogoStyle | "text" {
  if (style && style !== "auto") return style;
  if (templatePref) return templatePref;
  return ["wedding", "engagement", "anniversary"].includes(occasion) ? "botanical" : "ring";
}
