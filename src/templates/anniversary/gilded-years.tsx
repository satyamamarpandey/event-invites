import type { TemplateDef } from "../types";
import "./gilded-years.css";

/* Gilded Years: a golden jubilee. Sunburst seal, filigree corners, twin diyas and a gold drape. */

const Seal = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-110 -110 220 220" className={`gy-seal ${className}`} aria-hidden>
    <g className="gy-rays" stroke="var(--c-accent)" strokeLinecap="round">
      {Array.from({ length: 48 }).map((_, i) => {
        const a = (i / 48) * Math.PI * 2;
        const r2 = i % 4 === 0 ? 108 : i % 2 === 0 ? 96 : 86;
        return <line key={i} x1={Math.cos(a) * 70} y1={Math.sin(a) * 70} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} strokeWidth={i % 4 === 0 ? 1.4 : 0.7} opacity={i % 2 ? 0.5 : 0.9} />;
      })}
    </g>
    <g className="gy-petals">
      {Array.from({ length: 20 }).map((_, i) => (
        <path key={i} d="M0 -68 C 9 -62, 9 -54, 0 -50 C -9 -54, -9 -62, 0 -68Z" transform={`rotate(${i * 18})`} fill={i % 2 ? "var(--c-petal)" : "var(--c-accent)"} />
      ))}
    </g>
    <circle r="51" fill="var(--c-surface)" stroke="var(--c-accent)" strokeWidth="1.6" />
    <circle r="45" fill="none" stroke="var(--c-accent)" strokeWidth=".8" strokeDasharray="1.5 3.5" />
  </svg>
);

const Filigree = ({ className }: { className: string }) => (
  <svg viewBox="0 0 100 100" className={`gy-fil ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1.3" strokeLinecap="round">
      <path d="M4 96 V30 C 4 12, 12 4, 30 4 H96" />
      <path d="M12 70 C 12 44, 22 34, 36 36 C 48 38, 48 54, 37 54 C 29 54, 28 44, 35 43" />
      <path d="M70 12 C 44 12, 34 22, 36 36" opacity=".9" />
      <path d="M12 12 C 30 14, 34 24, 36 36 M12 12 C 14 30, 24 34, 36 36" opacity=".55" />
      <path d="M60 12 C 62 22, 72 24, 76 18 C 79 13, 72 9, 69 14" opacity=".8" />
      <path d="M12 60 C 22 62, 24 72, 18 76 C 13 79, 9 72, 14 69" opacity=".8" />
    </g>
    <circle cx="12" cy="12" r="3" fill="var(--c-accent)" /><circle cx="88" cy="4" r="2" fill="var(--c-accent)" /><circle cx="4" cy="88" r="2" fill="var(--c-accent)" />
  </svg>
);

const Diya = ({ className }: { className: string }) => (
  <svg viewBox="-30 -46 60 62" className={`gy-diya ${className}`} aria-hidden>
    <ellipse className="gy-glow" cx="0" cy="-22" rx="18" ry="20" fill="var(--c-petal)" opacity=".35" />
    <path className="gy-flame" d="M0 -40 C 9 -28, 7 -16, 0 -14 C -7 -16, -9 -28, 0 -40Z" fill="var(--c-petal)" stroke="var(--c-accent)" strokeWidth="1" />
    <path d="M-24 -10 H24 C 22 6, 12 13, 0 13 C -12 13, -22 6, -24 -10Z" fill="var(--c-accent)" />
    <path d="M-24 -10 H24" stroke="var(--c-primary)" strokeWidth="1.4" />
    <path d="M-15 0 q5 5 10 0 q5 5 10 0 q5 5 10 0" fill="none" stroke="var(--c-surface)" strokeWidth="1" opacity=".8" />
  </svg>
);

const Infinity = () => (
  <svg viewBox="0 0 220 26" className="gy-inf" aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1.2" strokeLinecap="round">
      <path d="M6 13 H70 M150 13 H214" />
      <path d="M70 13 q6 -9 12 0 M150 13 q-6 -9 -12 0" />
      <circle cx="101" cy="13" r="10" strokeWidth="2" /><circle cx="119" cy="13" r="10" strokeWidth="2" />
    </g>
    <path d="M101 -1 l3 4 -3 4 -3 -4Z" fill="var(--c-primary)" />
    <circle cx="6" cy="13" r="2" fill="var(--c-accent)" /><circle cx="214" cy="13" r="2" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "gilded-years",
  name: "Gilded Years",
  occasion: "anniversary",
  description: "Warm ivory and burnished gold for a golden jubilee: a turning sunburst seal, filigree corners, twin flickering diyas and a gold drape that parts.",
  tags: ["Royal", "Luxury", "Hindu", "Vintage"],
  className: "tpl-gilded-years",
  heroVariant: "classic",
  order: 2,
  look: {
    palette: { primary: "#6a470b", accent: "#b5851c", background: "#efdcae", surface: "#fffaf0", text: "#4a3a1c", petal: "#e6bf58" },
    headingFont: "Marcellus",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Pinyon Script",
    opener: "curtain",
    effect: "sparkles",
    logoStyle: "minimal",
    logoFont: "Marcellus",
    locale: "en-IN",
  },
  Decor: ({ slot, section }) => {
    if (slot === "page") return <div className="gy-page" />;
    if (slot === "hero") return (<><Seal className="gy-seal-hero" /><Diya className="gy-d-l" /><Diya className="gy-d-r" /></>);
    if (slot === "card") return section === "hero" ? (<><Filigree className="gy-tl" /><Filigree className="gy-tr" /></>) : (<><Filigree className="gy-tl" /><Filigree className="gy-tr" /><Filigree className="gy-bl" /><Filigree className="gy-br" /></>);
    if (slot === "divider") return <Infinity />;
    if (slot === "opener") return (<div className="gy-open"><Seal /><span className="monogram">{""}</span></div>);
    return null;
  },
};

export default template;
