import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./vintage-letterpress.css";

/* Vintage Letterpress: deckle-edged cotton paper, debossed type, pen flourishes, a postmark and a burgundy wax seal. */

/** Torn cotton-paper sheet. The turbulence filter roughens only the sheet's edge, never the text. */
const Paper = () => (
  <>
    <svg width="0" height="0" className="vl-defs" aria-hidden>
      <filter id="vl-deckle" x="-3%" y="-3%" width="106%" height="106%">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
    <i className="vl-paper" />
  </>
);

/** Pen-drawn corner scroll for the top-left corner. */
const Corner = ({ className }: { className: string }) => (
  <svg viewBox="0 0 64 64" className={`vl-corner ${className}`} aria-hidden>
    <path d="M3 62 V20 C3 9 9 3 20 3 H62" />
    <path d="M10 46 C10 24 24 10 46 10" />
    <path d="M10 46 C16 46 19 40 15 36 C12 33 8 36 10 39 M46 10 C46 16 40 19 36 15 C33 12 36 8 39 10" />
    <path d="M17 17 C22 15 27 18 26 23 C25 27 19 27 19 23" />
    <circle cx="6.5" cy="6.5" r="2" className="vl-dot" />
  </svg>
);

const Corners = () => (<><Corner className="vl-c1" /><Corner className="vl-c2" /><Corner className="vl-c3" /><Corner className="vl-c4" /></>);

/** Calligraphic flourish. */
const Flourish = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 240 40" className={`vl-flourish ${className}`} aria-hidden>
    <path d="M120 22 C104 4 82 4 78 16 C75 26 90 30 92 20 C93 14 85 13 85 18 M78 16 C66 30 40 30 6 20 M34 26 C44 34 60 34 70 26" />
    <path d="M120 22 C136 4 158 4 162 16 C165 26 150 30 148 20 C147 14 155 13 155 18 M162 16 C174 30 200 30 234 20 M206 26 C196 34 180 34 170 26" />
    <path className="vl-dot" d="M120 14 L124 22 L120 30 L116 22Z" />
  </svg>
);

/** Circular postmark with wavy cancellation lines. */
const Postmark = ({ line }: { line: string }) => (
  <svg viewBox="0 0 190 100" className="vl-postmark" aria-hidden>
    <defs><path id="vl-ring" d="M50 50 m-34 0 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0" /></defs>
    <circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="42" /><circle cx="50" cy="50" r="24" />
    <text><textPath href="#vl-ring" startOffset="0">{`· WITH LOVE · ${line} `}</textPath></text>
    <path d="M40 50 L50 42 L60 50 L50 58Z" />
    {[30, 42, 54, 66].map((y) => <path key={y} d={`M100 ${y} q11 -8 22 0 t22 0 t22 0 t22 0`} />)}
  </svg>
);

/** Wax seal: an uneven pour with a pressed ring and the couple's initials. */
const Seal = ({ text, className = "" }: { text: string; className?: string }) => (
  <svg viewBox="-60 -60 120 120" className={`vl-seal ${className}`} aria-hidden>
    <defs>
      <radialGradient id="vl-wax" cx="36%" cy="30%" r="80%">
        <stop offset="0" stopColor="var(--c-petal)" /><stop offset=".55" stopColor="var(--c-primary)" /><stop offset="1" stopColor="var(--c-primary)" />
      </radialGradient>
    </defs>
    <path className="vl-wax" fill="url(#vl-wax)" d="M-4 -54 C14 -58 30 -50 41 -38 C54 -30 57 -12 54 4 C58 20 46 36 34 44 C22 56 4 56 -10 53 C-28 54 -42 42 -48 28 C-58 14 -56 -6 -50 -20 C-48 -38 -30 -50 -4 -54Z" />
    <circle r="36" className="vl-ring1" /><circle r="31" className="vl-ring2" />
    <text y="9" textAnchor="middle">{text}</text>
  </svg>
);

const template: TemplateDef = {
  id: "vintage-letterpress",
  name: "Vintage Letterpress",
  occasion: "wedding",
  description: "Cream cotton paper with deckled edges, debossed burgundy type, pen flourishes, a postmark and a hand-poured wax seal on the envelope.",
  tags: ["Christian", "Civil", "Vintage", "Luxury"],
  className: "tpl-vintage-letterpress",
  heroVariant: "framed",
  order: 17,
  look: {
    palette: { primary: "#6a1d2a", accent: "#86663a", background: "#cbbda4", surface: "#f6efde", text: "#382c25", petal: "#a8323f" },
    headingFont: "Libre Baskerville",
    bodyFont: "EB Garamond",
    scriptFont: "Pinyon Script",
    opener: "envelope",
    effect: "roses",
    locale: "en-GB",
    logoStyle: "crest",
  },
  Decor: ({ slot, index, data }) => {
    const initials = monogramOf(data).replace(/\s/g, "").slice(0, 3);
    const [y = "", m = "", d = ""] = (data.date || "").split("-");
    if (slot === "page") return <div className="vl-page" />;
    if (slot === "hero") return (<><Flourish className="vl-flourish-top" /><Seal text={initials} className="vl-seal-hero" /></>);
    if (slot === "card") return (<><Paper /><Corners />{index > 0 && index % 2 === 1 && <Postmark line={[d, m, y].filter(Boolean).join(" . ")} />}</>);
    if (slot === "divider") return <Flourish />;
    if (slot === "opener") return <span className="vl-note"><Flourish /><span className="monogram">{monogramOf(data)}</span></span>;
    return null;
  },
};

export default template;
