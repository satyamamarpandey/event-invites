import type { TemplateDef } from "../types";
import "./rajwada.css";

/* REFERENCE TEMPLATE: copy this file's structure for new templates. */

const Mandala = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-100 -100 200 200" className={className} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1.2">
      <circle r="96" />
      <circle r="88" strokeDasharray="2 4" />
      {Array.from({ length: 16 }).map((_, i) => (
        <path key={i} d="M0 -84 C 14 -64, 14 -48, 0 -36 C -14 -48, -14 -64, 0 -84 Z" transform={`rotate(${22.5 * i})`} />
      ))}
      <circle r="34" />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={`b${i}`} d="M0 -32 C 9 -22, 9 -14, 0 -8 C -9 -14, -9 -22, 0 -32 Z" transform={`rotate(${45 * i + 22.5})`} />
      ))}
      <circle r="6" fill="var(--c-accent)" />
    </g>
  </svg>
);

const Arch = () => (
  <svg viewBox="0 0 300 80" preserveAspectRatio="none" className="rj-arch" aria-hidden>
    <path d="M0 80 L0 40 Q 20 40 30 30 Q 45 32 55 20 Q 72 24 85 10 Q 105 14 120 4 Q 140 6 150 0 Q 160 6 180 4 Q 195 14 215 10 Q 228 24 245 20 Q 255 32 270 30 Q 280 40 300 40 L300 80" fill="none" stroke="var(--c-accent)" strokeWidth="1.5" />
    <path d="M10 80 L10 46 Q 28 46 37 37 Q 50 39 60 28 Q 76 31 88 18 Q 106 22 121 12 Q 140 14 150 8 Q 160 14 179 12 Q 194 22 212 18 Q 224 31 240 28 Q 250 39 263 37 Q 272 46 290 46 L290 80" fill="none" stroke="var(--c-accent)" strokeWidth=".8" opacity=".6" />
    <circle cx="150" cy="2" r="3" fill="var(--c-accent)" />
  </svg>
);

const Garland = () => (
  <svg viewBox="0 0 300 60" preserveAspectRatio="none" className="rj-garland" aria-hidden>
    <path d="M0 4 Q150 70 300 4" fill="none" stroke="var(--c-primary)" strokeWidth="1.5" opacity=".6" />
    {Array.from({ length: 9 }).map((_, i) => {
      const t = (i + 0.5) / 9;
      return <circle key={i} cx={300 * t} cy={4 + 126 * t * (1 - t)} r="6" fill={i % 2 ? "var(--c-accent)" : "var(--c-petal)"} />;
    })}
  </svg>
);

const Bells = () => (
  <div className="rj-bells" aria-hidden>
    {[0, 1, 2, 3].map((i) => (
      <svg key={i} viewBox="0 0 20 60" className="rj-bell" style={{ animationDelay: `${i * 0.35}s` }}>
        <line x1="10" y1="0" x2="10" y2="30" stroke="var(--c-accent)" strokeWidth="1" />
        <path d="M3 48 Q3 32 10 30 Q17 32 17 48 Z" fill="var(--c-accent)" />
        <circle cx="10" cy="51" r="2.5" fill="var(--c-accent)" />
      </svg>
    ))}
  </div>
);

const template: TemplateDef = {
  id: "rajwada",
  name: "Rajwada",
  occasion: "wedding",
  description: "Maroon and gold with jharokha arches, temple bells, a slow-turning mandala and a scroll that unrolls on tap.",
  tags: ["Hindu", "Royal", "Luxury"],
  className: "tpl-rajwada",
  heroVariant: "classic",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#6e1a26", accent: "#b48a3c", background: "#efe4d0", surface: "#fdf8ee", text: "#3b2a22", petal: "#c2304a" },
    headingFont: "Cinzel",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Great Vibes",
    opener: "scroll",
    effect: "roses",
    locale: "en-IN",
    blessingSymbol: "श्री",
  },
  Decor: ({ slot, index }) => {
    if (slot === "page") return <div className="rj-page" />;
    if (slot === "card") return index % 2 === 0 ? (<><Arch /><Mandala className="rj-mandala" /></>) : <Garland />;
    if (slot === "hero") return <Bells />;
    return null;
  },
};

export default template;
