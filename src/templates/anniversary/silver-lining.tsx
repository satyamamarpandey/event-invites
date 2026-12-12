import type { TemplateDef } from "../types";
import "./silver-lining.css";

/* Silver Lining: a silver jubilee. Engraved guilloche rosettes, a laurel wreath and a keepsake book. */

const Laurel = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-100 -100 200 200" className={`sl-laurel ${className}`} aria-hidden>
    {[-1, 1].map((s) => (
      <g key={s} transform={`scale(${s} 1)`}>
        <path d="M6 82 A82 82 0 0 1 -46 -68" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
        {Array.from({ length: 11 }).map((_, i) => {
          const a = (96 + i * 13.5) * (Math.PI / 180);
          const x = Math.cos(a) * 82, y = Math.sin(a) * 82;
          const deg = (a * 180) / Math.PI;
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${deg + 90})`}>
              <path d="M0 0 C 5 -5, 16 -6, 22 -1 C 15 3, 6 4, 0 0Z" transform="rotate(-34)" fill="var(--c-accent)" opacity={0.95 - i * 0.03} />
              <path d="M0 0 C 5 5, 16 6, 22 1 C 15 -3, 6 -4, 0 0Z" transform="rotate(34)" fill="color-mix(in srgb, var(--c-accent) 65%, var(--c-surface))" />
            </g>
          );
        })}
      </g>
    ))}
    <path d="M-10 86 C -4 80, 4 80, 10 86 M-6 90 L0 82 L6 90" fill="none" stroke="var(--c-primary)" strokeWidth="1.3" strokeLinecap="round" />
    <path className="sl-glint" d="M0 -92 Q0 -82 10 -82 Q0 -82 0 -72 Q0 -82 -10 -82 Q0 -82 0 -92Z" fill="var(--c-primary)" />
  </svg>
);

const Rosette = ({ className }: { className: string }) => (
  <svg viewBox="-100 -100 200 200" className={`sl-rosette ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth=".6">
      {Array.from({ length: 30 }).map((_, i) => <ellipse key={i} rx="96" ry="34" transform={`rotate(${i * 6})`} />)}
      {Array.from({ length: 18 }).map((_, i) => <ellipse key={`b${i}`} rx="52" ry="16" transform={`rotate(${i * 10})`} />)}
      <circle r="98" strokeWidth="1" />
    </g>
  </svg>
);

const Knot = () => (
  <svg viewBox="0 0 220 24" className="sl-knot" aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1.2">
      <path d="M0 12 H80 M140 12 H220" />
      <path d="M110 12 C 100 0, 84 2, 84 12 C 84 22, 100 24, 110 12 C 120 0, 136 2, 136 12 C 136 22, 120 24, 110 12Z" />
    </g>
    <circle cx="110" cy="12" r="2.4" fill="var(--c-primary)" />
  </svg>
);

const template: TemplateDef = {
  id: "silver-lining",
  name: "Silver Lining",
  occasion: "anniversary",
  description: "Sterling silver and midnight ink for a 25th: engraved guilloche rosettes, a laurel-wreathed monogram, foil names and a keepsake book that opens.",
  tags: ["Luxury", "Minimal", "Vintage", "Christian", "Civil"],
  className: "tpl-silver-lining",
  heroVariant: "split",
  order: 1,
  look: {
    palette: { primary: "#1e2a47", accent: "#7a869c", background: "#d6dce6", surface: "#f8f9fc", text: "#333c4f", petal: "#c7cedb" },
    headingFont: "Libre Baskerville",
    bodyFont: "EB Garamond",
    scriptFont: "Great Vibes",
    opener: "book",
    effect: "stars",
    logoStyle: "minimal",
    logoFont: "Libre Baskerville",
    locale: "en-GB",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="sl-page" />;
    if (slot === "hero") return (<><Laurel className="sl-laurel-hero" /><span className="sl-sheen" /></>);
    if (slot === "card") return section === "hero" ? <Rosette className="sl-r-hero" /> : <Rosette className={index % 2 ? "sl-r-br" : "sl-r-tl"} />;
    if (slot === "divider") return <Knot />;
    return null;
  },
};

export default template;
