import type { TemplateDef } from "../types";
import "./class-of.css";

const MiniCap = ({ className, style }: { className: string; style?: React.CSSProperties }) => (
  <svg viewBox="-30 -18 60 44" className={`co-cap ${className}`} style={style} aria-hidden>
    <path d="M-14 4 V14 Q 0 22 14 14 V4 L0 10 Z" fill="var(--co-ink-2)" />
    <path d="M0 -12 L28 0 L0 12 L-28 0 Z" fill="var(--c-primary)" />
    <path d="M0 0 L20 4 V18" fill="none" stroke="var(--c-petal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="20" cy="19" r="2.6" fill="var(--c-petal)" />
  </svg>
);

const Star = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-12 -12 24 24" className={`co-star ${className}`} aria-hidden>
    <path d="M0 -12 C 1.5 -4, 4 -1.5, 12 0 C 4 1.5, 1.5 4, 0 12 C -1.5 4, -4 1.5, -12 0 C -4 -1.5, -1.5 -4, 0 -12 Z" fill="currentColor" />
  </svg>
);

const Ticker = ({ text, rev = false }: { text: string; rev?: boolean }) => (
  <div className={`co-ticker ${rev ? "co-ticker-rev" : ""}`}>
    <div className="co-ticker-run">
      {Array.from({ length: 8 }).map((_, i) => <span key={i}>{text} <b>★</b></span>)}
    </div>
  </div>
);

const template: TemplateDef = {
  id: "class-of",
  name: "Class Of",
  occasion: "graduation",
  description: "Loud, proud and modern: cobalt and sunshine yellow, the year set huge, a scrolling ticker, caps tossed in the air and chunky poster type.",
  tags: ["Modern", "Playful"],
  className: "tpl-class-of",
  heroVariant: "stacked",
  order: 2,
  badge: "New",
  look: {
    palette: { primary: "#12143a", accent: "#2740ff", background: "#2740ff", surface: "#ffffff", text: "#1b1d3a", petal: "#ffd43b" },
    headingFont: "Montserrat",
    bodyFont: "Jost",
    scriptFont: "Pacifico",
    opener: "curtain",
    effect: "balloons",
    locale: "en-US",
  },
  Decor: ({ slot, index, section, data }) => {
    const year = (data.date || "").slice(0, 4);
    const label = (data.hero.eyebrow || `Class of ${year}`).toUpperCase();
    if (slot === "page") return <div className="co-page"><span>{year}</span></div>;
    if (slot === "opener") return (
      <div className="co-open">
        <MiniCap className="co-open-cap" />
        <span className="co-open-year">’{year.slice(2)}</span>
        <span className="co-open-name">{data.name1}</span>
      </div>
    );
    if (slot === "hero") return (
      <>
        <Ticker text={label} />
        <span className="co-year">’{year.slice(2)}</span>
        {[0, 1, 2, 3, 4].map((i) => <MiniCap key={i} className={`co-toss co-toss-${i}`} />)}
        <Star className="co-s1" /><Star className="co-s2" />
        <Ticker text={label} rev />
      </>
    );
    if (slot === "card") {
      if (section === "hero") return null;
      return (<><div className={`co-tab co-tab-${index % 2}`}><span>{String(index).padStart(2, "0")}</span></div><Star className={`co-sc co-sc-${index % 2}`} /></>);
    }
    if (slot === "divider") return (
      <svg viewBox="-100 -10 200 20" className="orn-divider co-div" aria-hidden>
        <rect x="-90" y="-2" width="62" height="4" fill="var(--c-primary)" /><rect x="28" y="-2" width="62" height="4" fill="var(--c-primary)" />
        <path d="M0 -10 C 1.2 -3.4, 3.4 -1.2, 10 0 C 3.4 1.2, 1.2 3.4, 0 10 C -1.2 3.4, -3.4 1.2, -10 0 C -3.4 -1.2, -1.2 -3.4, 0 -10 Z" fill="var(--c-accent)" />
        <circle cx="-18" r="3" fill="var(--c-petal)" /><circle cx="18" r="3" fill="var(--c-petal)" />
      </svg>
    );
    return null;
  },
};

export default template;
