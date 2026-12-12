import type { TemplateDef } from "../types";
import "./love-letter.css";

/* Love Letter: romantic and handwritten. Airmail edges, a heart stamp, postmark waves and a drawn rose. */

const Stamp = () => (
  <svg viewBox="0 0 150 80" className="ll-stamp" aria-hidden>
    <g fill="none" stroke="var(--c-primary)" strokeWidth="1.2" opacity=".6">
      <circle cx="40" cy="40" r="30" /><circle cx="40" cy="40" r="23" strokeDasharray="2 3" />
      {[24, 34, 44, 54].map((y) => <path key={y} d={`M68 ${y} q7 -6 14 0 t14 0 t14 0 t14 0`} />)}
    </g>
    <path d="M40 50 C 26 40, 31 30, 40 37 C 49 30, 54 40, 40 50Z" fill="var(--c-primary)" opacity=".55" />
    <g transform="translate(94 4) rotate(6 26 34)">
      <rect width="52" height="68" fill="var(--c-surface)" stroke="var(--c-accent)" strokeWidth="1" strokeDasharray="3 3" />
      <rect x="5" y="5" width="42" height="58" fill="color-mix(in srgb, var(--c-petal) 28%, var(--c-surface))" stroke="var(--c-primary)" strokeWidth="1" />
      <path className="ll-beat" d="M26 46 C 8 33, 15 19, 26 28 C 37 19, 44 33, 26 46Z" fill="var(--c-petal)" stroke="var(--c-primary)" strokeWidth="1.2" />
      <path d="M12 55 H40" stroke="var(--c-primary)" strokeWidth="1" />
    </g>
  </svg>
);

const Rose = ({ className }: { className: string }) => (
  <svg viewBox="0 0 110 170" className={`ll-rose ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-primary)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M56 62 C 52 100, 60 130, 44 166" />
      <path d="M53 100 C 34 92, 20 98, 12 112 C 28 116, 44 112, 53 100Z" fill="color-mix(in srgb, var(--c-accent) 22%, var(--c-surface))" />
      <path d="M55 122 C 72 110, 88 114, 98 126 C 84 134, 66 132, 55 122Z" fill="color-mix(in srgb, var(--c-accent) 22%, var(--c-surface))" />
      <path d="M53 100 L20 109 M55 122 L90 124" strokeWidth=".8" />
      <path d="M30 34 C 26 52, 40 66, 56 64 C 74 66, 86 52, 82 34 C 74 40, 66 40, 56 30 C 46 40, 38 40, 30 34Z" fill="color-mix(in srgb, var(--c-petal) 55%, var(--c-surface))" />
      <path d="M36 30 C 34 14, 48 4, 58 6 C 72 4, 80 16, 76 30 C 70 22, 62 20, 56 30 C 50 20, 42 22, 36 30Z" fill="color-mix(in srgb, var(--c-petal) 75%, var(--c-surface))" />
      <path d="M48 18 C 52 12, 62 12, 64 18 C 66 24, 58 28, 55 23 C 53 20, 57 17, 59 19" />
      <path d="M40 46 C 48 54, 64 54, 72 46" strokeWidth=".9" />
    </g>
  </svg>
);

const Stitch = () => (
  <svg viewBox="0 0 220 24" className="ll-stitch" aria-hidden>
    <path d="M4 12 C 40 2, 60 22, 92 12 M128 12 C 160 2, 180 22, 216 12" fill="none" stroke="var(--c-accent)" strokeWidth="1.3" strokeDasharray="5 4" strokeLinecap="round" />
    <path d="M110 21 C 94 10, 101 0, 110 7 C 119 0, 126 10, 110 21Z" fill="var(--c-petal)" stroke="var(--c-primary)" strokeWidth="1.2" />
  </svg>
);

const Seal = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-40 -40 80 80" className={`ll-seal ${className}`} aria-hidden>
    <path d="M0 -34 C 12 -38, 24 -30, 30 -20 C 38 -10, 38 6, 32 16 C 28 28, 14 36, 2 34 C -12 38, -26 30, -31 18 C -38 8, -37 -8, -30 -18 C -24 -30, -12 -36, 0 -34Z" fill="var(--c-primary)" />
    <circle r="23" fill="none" stroke="var(--c-surface)" strokeWidth="1" opacity=".5" />
    <path d="M0 13 C -19 0, -10 -14, 0 -4 C 10 -14, 19 0, 0 13Z" fill="none" stroke="var(--c-surface)" strokeWidth="2" strokeLinejoin="round" />
    <path d="M-18 -24 C -10 -30, 2 -30, 8 -27" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".3" />
  </svg>
);

const template: TemplateDef = {
  id: "love-letter",
  name: "Love Letter",
  occasion: "anniversary",
  description: "Dusty rose and claret on letter paper: airmail-striped edges, a heart postage stamp, postmark waves, a hand-drawn rose and a wax seal.",
  tags: ["Vintage", "Floral", "Pastel", "Christian", "Civil"],
  className: "tpl-love-letter",
  heroVariant: "framed",
  order: 3,
  look: {
    palette: { primary: "#8a2c3d", accent: "#b05a66", background: "#ebd3cd", surface: "#fff8f1", text: "#4b2e2e", petal: "#e0647c" },
    headingFont: "DM Serif Display",
    bodyFont: "Lora",
    scriptFont: "Dancing Script",
    opener: "envelope",
    effect: "hearts",
    logoStyle: "floral",
    logoFont: "DM Serif Display",
    locale: "en-US",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="ll-page" />;
    if (slot === "hero") return (<><Stamp /><Rose className="ll-rose-l" /><Rose className="ll-rose-r" /></>);
    if (slot === "card") return section === "hero" ? <div className="ll-lines" /> : section === "closing" ? (<><div className="ll-lines" /><Seal className="ll-seal-close" /></>) : (<><div className="ll-lines" /><Rose className={index % 2 ? "ll-rose-sm ll-rose-r" : "ll-rose-sm ll-rose-l"} /></>);
    if (slot === "divider") return <Stitch />;
    if (slot === "opener") return <Seal className="ll-seal-open" />;
    return null;
  },
};

export default template;
