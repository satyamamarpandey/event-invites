import type { TemplateDef } from "../types";
import "./deco-soiree.css";

/* Deco Soirée: an elegant milestone. Emerald and gold, fan arches, a champagne coupe and a stepped frame. */

const Fan = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-150 -150 300 152" className={`ds-fan ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)">
      {[146, 124, 102, 80, 58].map((r, i) => <path key={r} d={`M${-r} 0 A${r} ${r} 0 0 1 ${r} 0`} strokeWidth={i === 0 ? 1.6 : 0.9} opacity={1 - i * 0.12} />)}
      {Array.from({ length: 17 }).map((_, i) => {
        const a = Math.PI + (i / 16) * Math.PI;
        return <line key={i} className="ds-ray" style={{ animationDelay: `${Math.abs(i - 8) * 0.18}s` }} x1={Math.cos(a) * 58} y1={Math.sin(a) * 58} x2={Math.cos(a) * 146} y2={Math.sin(a) * 146} strokeWidth={i % 2 ? 0.7 : 1.2} />;
      })}
    </g>
    {Array.from({ length: 8 }).map((_, i) => {
      const a = Math.PI + ((i * 2 + 1) / 16) * Math.PI;
      return <circle key={i} cx={Math.cos(a) * 135} cy={Math.sin(a) * 135} r="2.6" fill="var(--c-accent)" />;
    })}
    <path d="M-58 0 A58 58 0 0 1 58 0Z" fill="var(--c-primary)" />
    <path d="M-50 0 A50 50 0 0 1 50 0" fill="none" stroke="var(--c-accent)" strokeWidth=".8" />
  </svg>
);

const Coupe = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-30 -40 60 72" className={`ds-coupe ${className}`} aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-20 -16 H20 C 20 -2, 10 6, 0 6 C -10 6, -20 -2, -20 -16Z" />
      <path d="M-17.5 -9 H17.5" opacity=".6" />
      <path d="M0 6 V24 M-11 26 Q0 21 11 26" />
    </g>
    {[[-6, -22, 1.6, 0], [3, -28, 1.3, 0.7], [8, -21, 1.1, 1.4], [-1, -34, 1, 2]].map(([x, y, r, d], i) => (
      <circle key={i} className="ds-fizz" style={{ animationDelay: `${d}s` }} cx={x} cy={y} r={r} fill="currentColor" />
    ))}
  </svg>
);

const Step = ({ className }: { className: string }) => (
  <svg viewBox="0 0 60 60" className={`ds-step ${className}`} aria-hidden>
    <path d="M2 60 V26 H14 V14 H26 V2 H60" fill="none" stroke="var(--c-accent)" strokeWidth="1.4" />
    <path d="M8 60 V32 H20 V20 H32 V8 H60" fill="none" stroke="var(--c-accent)" strokeWidth=".8" opacity=".65" />
    <path d="M8 8 l5 5 -5 5 -5 -5Z" fill="var(--c-accent)" />
  </svg>
);

const Rule = () => (
  <svg viewBox="0 0 220 22" className="ds-rule" aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1">
      <path d="M0 11 H76 M144 11 H220" />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${86 + i * 12} 16 A12 12 0 0 1 ${110 + (i - 2) * 6} 4`} opacity={i === 2 ? 0 : 0.8} />)}
      <path d="M92 17 A18 18 0 0 1 128 17 Z" /><path d="M100 17 A10 10 0 0 1 120 17" /><path d="M110 17 V-1 M110 17 L97 4 M110 17 L123 4" />
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "deco-soiree",
  name: "Deco Soirée",
  occasion: "birthday",
  description: "Emerald and antique gold for a milestone birthday: radiating fan arches, stepped art-deco frames and a fizzing champagne coupe.",
  tags: ["Luxury", "Vintage", "Royal"],
  className: "tpl-deco-soiree",
  heroVariant: "framed",
  order: 2,
  look: {
    palette: { primary: "#0f3d30", accent: "#a47f2c", background: "#0b2a21", surface: "#f8f2e2", text: "#23342d", petal: "#dcbb62" },
    headingFont: "Italiana",
    bodyFont: "Tenor Sans",
    scriptFont: "Alex Brush",
    opener: "fade",
    effect: "sparkles",
    logoStyle: "deco",
    logoFont: "Italiana",
    locale: "en-GB",
  },
  Decor: ({ slot, section }) => {
    if (slot === "page") return <div className="ds-page" />;
    if (slot === "hero") return (<><Fan className="ds-fan-hero" /><Coupe className="ds-coupe-hero" /></>);
    if (slot === "card") return section === "hero" ? null : (<><Step className="ds-tl" /><Step className="ds-tr" /><Step className="ds-bl" /><Step className="ds-br" /></>);
    if (slot === "divider") return <Rule />;
    if (slot === "opener") return (<div className="ds-open"><Fan /><Coupe /></div>);
    return null;
  },
};

export default template;
