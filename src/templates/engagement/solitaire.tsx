import type { TemplateDef } from "../types";
import "./solitaire.css";

/* Solitaire: midnight and champagne, a brilliant-cut diamond under an art-deco sunburst. */

const Diamond = ({ className = "", rays = true }: { className?: string; rays?: boolean }) => (
  <svg viewBox="-120 -96 240 150" className={`so-diamond ${className}`} aria-hidden>
    {rays && (
      <g stroke="var(--c-accent)" strokeLinecap="round">
        {Array.from({ length: 25 }).map((_, i) => {
          const a = Math.PI + (i / 24) * Math.PI;
          const r1 = 58, r2 = i % 4 === 0 ? 116 : i % 2 === 0 ? 96 : 78;
          return <line key={i} className="so-ray" style={{ animationDelay: `${(i % 6) * 0.35}s` }} x1={Math.cos(a) * r1} y1={Math.sin(a) * r1 + 4} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2 + 4} strokeWidth={i % 4 === 0 ? 1.2 : 0.7} opacity={i % 2 ? 0.45 : 0.85} />;
        })}
      </g>
    )}
    <g strokeLinejoin="round" stroke="var(--c-primary)" strokeWidth="1.3">
      <path className="so-f so-f1" d="M-22 -34 H22 L12 -14 H-12 Z" fill="var(--c-primary)" fillOpacity=".5" />
      <path className="so-f so-f2" d="M-22 -34 L-40 -14 H-12 Z" fill="var(--c-primary)" fillOpacity=".22" />
      <path className="so-f so-f3" d="M22 -34 L40 -14 H12 Z" fill="var(--c-primary)" fillOpacity=".3" />
      <path className="so-f so-f3" d="M-40 -14 H-12 L0 38 Z" fill="var(--c-primary)" fillOpacity=".12" />
      <path className="so-f so-f2" d="M40 -14 H12 L0 38 Z" fill="var(--c-primary)" fillOpacity=".34" />
      <path className="so-f so-f1" d="M-12 -14 H12 L0 38 Z" fill="var(--c-primary)" fillOpacity=".2" />
    </g>
    <path className="so-glint" d="M30 -44 Q30 -36 38 -36 Q30 -36 30 -28 Q30 -36 22 -36 Q30 -36 30 -44Z" fill="var(--c-text)" />
    <path className="so-glint so-glint2" d="M-36 -4 Q-36 0 -32 0 Q-36 0 -36 4 Q-36 0 -40 0 Q-36 0 -36 -4Z" fill="var(--c-text)" />
  </svg>
);

const Corner = ({ className }: { className: string }) => (
  <svg viewBox="0 0 70 70" className={`so-corner ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1">
      <path d="M1 70 V1 H70" /><path d="M7 52 V7 H52" opacity=".7" /><path d="M13 34 V13 H34" opacity=".45" />
      <path d="M1 1 L24 24" opacity=".6" />
    </g>
    <path d="M24 18 L30 24 L24 30 L18 24Z" fill="var(--c-accent)" />
  </svg>
);

const Rule = () => (
  <svg viewBox="0 0 220 18" className="so-rule" aria-hidden>
    <g stroke="var(--c-accent)" fill="none" strokeWidth="1">
      <path d="M0 9 H88 M132 9 H220" /><path d="M30 5 H84 M136 5 H190 M30 13 H84 M136 13 H190" opacity=".5" />
      <path d="M100 4 H120 L126 9 L110 17 L94 9 Z M94 9 H126 M105 4 L102 9 L110 17 L118 9 L115 4" strokeLinejoin="round" />
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "solitaire",
  name: "Solitaire",
  occasion: "engagement",
  description: "Midnight navy and champagne foil: a glinting brilliant-cut diamond, art-deco sunburst and velvet curtains that part on tap.",
  tags: ["Modern", "Dark", "Luxury", "Civil", "Christian"],
  className: "tpl-solitaire",
  heroVariant: "split",
  order: 2,
  look: {
    palette: { primary: "#ecd9ab", accent: "#c8a25a", background: "#090d1c", surface: "#121a31", text: "#e9e5db", petal: "#f4e3b5" },
    headingFont: "Bodoni Moda",
    bodyFont: "Jost",
    scriptFont: "Pinyon Script",
    opener: "curtain",
    effect: "sparkles",
    logoStyle: "diamond",
    logoFont: "Bodoni Moda",
    locale: "en-US",
  },
  Decor: ({ slot, section }) => {
    if (slot === "page") return <div className="so-page" />;
    if (slot === "hero") return <Diamond className="so-diamond-hero" />;
    if (slot === "card") return section === "hero" ? (<><Corner className="so-bl" /><Corner className="so-br" /></>) : (<><Corner className="so-tl" /><Corner className="so-br" /></>);
    if (slot === "divider") return <Rule />;
    if (slot === "opener") return <Diamond className="so-diamond-open" rays={false} />;
    return null;
  },
};

export default template;
