import type { TemplateDef } from "../types";
import "./gala-noir.css";

/* Art-deco sunburst fan */
const Fan = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-180 -180 360 184" className={`gn-fan ${className}`} aria-hidden>
    <g stroke="var(--c-accent)" fill="none">
      {Array.from({ length: 25 }).map((_, i) => {
        const a = (-180 + i * 7.5) * (Math.PI / 180);
        const long = i % 2 === 0;
        const r1 = 44, r2 = long ? 172 : 132;
        return <path key={i} d={`M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)} L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`} strokeWidth={long ? 1.2 : 0.7} opacity={long ? 0.9 : 0.55} />;
      })}
      <path d="M-44 0 A44 44 0 0 1 44 0" strokeWidth="1.4" />
      <path d="M-56 0 A56 56 0 0 1 56 0" strokeWidth=".7" strokeDasharray="1 5" strokeLinecap="round" />
      <path d="M-132 0 A132 132 0 0 1 132 0" strokeWidth=".6" opacity=".5" />
    </g>
  </svg>
);

/* Stepped deco corner */
const Corner = ({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) => (
  <svg viewBox="0 0 60 60" className={`gn-corner gn-corner-${pos}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1.2">
      <path d="M1 60 V1 H60" />
      <path d="M7 44 V7 H44" opacity=".8" />
      <path d="M13 28 V13 H28" opacity=".6" />
    </g>
    <path d="M19 19 l5 -5 5 5 -5 5 Z" fill="var(--c-accent)" />
  </svg>
);

const Chevron = () => (
  <svg viewBox="0 0 220 20" className="orn-divider gn-div" aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1">
      <path d="M0 10 H76 M144 10 H220" />
      <path d="M84 10 l8 -8 l8 8 l-8 8 Z M120 10 l8 -8 l8 8 l-8 8 Z" opacity=".7" />
      <path d="M98 10 l12 -9 l12 9 l-12 9 Z" />
    </g>
    <path d="M105 10 l5 -4 5 4 -5 4 Z" fill="var(--c-primary)" />
  </svg>
);

const template: TemplateDef = {
  id: "gala-noir",
  name: "Gala Noir",
  occasion: "office",
  description: "Black-tie art deco for annual days and award nights: gold sunburst, stepped corners, sweeping spotlights and velvet curtains that part on tap.",
  tags: ["Dark", "Luxury", "Modern"],
  className: "tpl-gala-noir",
  heroVariant: "framed",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#ecd595", accent: "#c9a24a", background: "#0a0a0d", surface: "#15151a", text: "#ebe5d6", petal: "#e7c66b" },
    headingFont: "Bodoni Moda",
    bodyFont: "Jost",
    scriptFont: "Pinyon Script",
    opener: "curtain",
    effect: "sparkles",
    locale: "en-IN",
  },
  Decor: ({ slot, section, data }) => {
    if (slot === "page") return <div className="gn-page"><i className="gn-beam gn-beam-l" /><i className="gn-beam gn-beam-r" /></div>;
    if (slot === "opener") return (
      <div className="gn-open">
        <Fan />
        <span className="gn-open-eyebrow">{data.hero.eyebrow || "You are invited"}</span>
        <span className="gn-open-name">{data.name1}</span>
        <Chevron />
      </div>
    );
    if (slot === "hero") return (<><Fan className="gn-fan-top" /><Fan className="gn-fan-bottom" /><span className="gn-mono">{(data.monogram || data.name1 || "").trim().charAt(0)}</span></>);
    if (slot === "card") {
      const all = <><Corner pos="tl" /><Corner pos="tr" /><Corner pos="bl" /><Corner pos="br" /></>;
      return section === "hero" ? all : <>{all}<div className="gn-pin" /></>;
    }
    if (slot === "divider") return <Chevron />;
    return null;
  },
};

export default template;
