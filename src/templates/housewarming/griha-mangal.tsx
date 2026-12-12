import type { TemplateDef } from "../types";
import "./griha-mangal.css";

const LEAF = "M0 0 C 7 9, 7 24, 0 38 C -7 24, -7 9, 0 0 Z";

const Marigold = ({ x, y, r = 8, alt = false }: { x: number; y: number; r?: number; alt?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={alt ? "var(--gm-gold)" : "var(--c-petal)"} />
    <circle r={r - 1.2} fill="none" stroke="var(--gm-deep)" strokeWidth="1" strokeDasharray="2.4 2" opacity=".55" />
    <circle r={r * 0.52} fill="var(--gm-deep)" opacity=".5" />
    <circle r={r * 0.22} fill="var(--gm-gold)" />
  </g>
);

/* Toran: marigold string with hanging mango leaves and two end strands */
const Toran = ({ small = false }: { small?: boolean }) => (
  <svg viewBox="0 0 360 96" preserveAspectRatio="xMidYMin slice" className={`gm-toran ${small ? "gm-toran-sm" : ""}`} aria-hidden>
    <g fill="var(--gm-leaf)">
      {Array.from({ length: 17 }).map((_, i) => (
        <g key={i} transform={`translate(${20 + i * 20} 14) scale(${i % 2 ? 0.82 : 1.08})`}>
          <path d={LEAF} />
          <path d="M0 3 V34" stroke="var(--gm-leaf-hi)" strokeWidth=".8" fill="none" />
        </g>
      ))}
    </g>
    {Array.from({ length: 19 }).map((_, i) => <Marigold key={i} x={i * 20} y={11} alt={i % 2 === 1} />)}
    {[14, 346].map((x) => (
      <g key={x} className="gm-strand">
        <path d={`M${x} 14 V78`} stroke="var(--gm-gold)" strokeWidth="1" />
        {[26, 39, 52, 65].map((y, j) => <Marigold key={y} x={x} y={y} r={6.5} alt={j % 2 === 0} />)}
        <path d={LEAF} transform={`translate(${x} 70) scale(.6)`} fill="var(--gm-leaf)" />
      </g>
    ))}
  </svg>
);

/* Mangal kalash with coconut and mango leaves */
const Kalash = ({ id }: { id: string }) => (
  <svg viewBox="0 0 120 142" className="gm-kalash" aria-hidden>
    <defs>
      <linearGradient id={id} x1="0" x2="1">
        <stop offset="0" style={{ stopColor: "var(--gm-deep)" }} />
        <stop offset=".38" style={{ stopColor: "var(--gm-shine)" }} />
        <stop offset="1" style={{ stopColor: "var(--gm-deep)" }} />
      </linearGradient>
    </defs>
    <g transform="translate(60 66)" fill="var(--gm-leaf)">
      {[-64, -34, 0, 34, 64].map((a) => (
        <g key={a} transform={`rotate(${a}) scale(1 -1.25)`}>
          <path d={LEAF} />
          <path d="M0 3 V34" stroke="var(--gm-leaf-hi)" strokeWidth=".8" fill="none" />
        </g>
      ))}
    </g>
    <path d="M60 22 C 74 30, 78 50, 72 64 H48 C 42 50, 46 30, 60 22 Z" fill="var(--c-primary)" />
    <path d="M60 22 C 56 34, 55 50, 57 64" fill="none" stroke="var(--gm-gold)" strokeWidth=".9" opacity=".7" />
    <path d="M60 22 C 66 34, 67 50, 65 64" fill="none" stroke="var(--gm-gold)" strokeWidth=".9" opacity=".7" />
    <circle cx="60" cy="46" r="3" fill="var(--c-petal)" />
    <rect x="44" y="62" width="32" height="9" rx="4" fill={`url(#${id})`} />
    <path d="M47 71 C 18 80, 12 114, 38 130 H82 C 108 114, 102 80, 73 71 Z" fill={`url(#${id})`} />
    <path d="M22 96 Q 60 108 98 96" fill="none" stroke="var(--c-primary)" strokeWidth="1.6" />
    <path d="M20 103 Q 60 116 100 103" fill="none" stroke="var(--c-primary)" strokeWidth=".8" strokeDasharray="1 4" strokeLinecap="round" />
    <g fill="var(--c-primary)">
      <path d="M60 78 l5 6 -5 6 -5 -6 Z" />
      <circle cx="46" cy="86" r="1.8" /><circle cx="74" cy="86" r="1.8" />
    </g>
    <path d="M30 117 Q 60 127 90 117" fill="none" stroke="var(--c-primary)" strokeWidth="1" opacity=".7" />
    <rect x="38" y="129" width="44" height="7" rx="3.5" fill="var(--gm-deep)" />
  </svg>
);

/* Rangoli: layered petals */
const Rangoli = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-100 -100 200 200" className={`gm-rangoli ${className}`} aria-hidden>
    <circle r="97" fill="none" stroke="var(--c-accent)" strokeWidth=".8" strokeDasharray="1 5" strokeLinecap="round" />
    {Array.from({ length: 16 }).map((_, i) => (
      <path key={i} d="M0 -92 C 13 -78, 13 -62, 0 -50 C -13 -62, -13 -78, 0 -92 Z" transform={`rotate(${22.5 * i})`} fill={i % 2 ? "var(--c-petal)" : "var(--c-primary)"} opacity=".8" />
    ))}
    {Array.from({ length: 16 }).map((_, i) => <circle key={`d${i}`} cx="0" cy="-70" r="2.2" fill="var(--c-surface)" transform={`rotate(${22.5 * i})`} />)}
    <circle r="50" fill="var(--c-accent)" opacity=".9" />
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={`b${i}`} d="M0 -47 C 12 -34, 12 -22, 0 -12 C -12 -22, -12 -34, 0 -47 Z" transform={`rotate(${45 * i})`} fill="var(--c-surface)" opacity=".92" />
    ))}
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={`c${i}`} d="M0 -38 C 6 -30, 6 -24, 0 -18 C -6 -24, -6 -30, 0 -38 Z" transform={`rotate(${45 * i})`} fill="var(--c-primary)" />
    ))}
    <circle r="11" fill="var(--c-primary)" />
    <circle r="5" fill="var(--c-petal)" />
  </svg>
);

const Diya = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 50 50" className={`gm-diya ${className}`} aria-hidden>
    <circle cx="25" cy="18" r="16" className="gm-glow" />
    <path className="gm-flame" d="M25 4 C 31 13, 31 20, 25 25 C 19 20, 19 13, 25 4 Z" />
    <path d="M4 27 Q 25 34 46 27 Q 42 46 25 46 Q 8 46 4 27 Z" fill="var(--c-primary)" />
    <path d="M4 27 Q 25 34 46 27" fill="none" stroke="var(--gm-gold)" strokeWidth="1.6" />
    <path d="M12 37 Q 25 42 38 37" fill="none" stroke="var(--gm-gold)" strokeWidth=".8" strokeDasharray="1 3" strokeLinecap="round" />
  </svg>
);

const template: TemplateDef = {
  id: "griha-mangal",
  name: "Mangal Pravesh",
  occasion: "housewarming",
  description: "A Griha Pravesh invite with a marigold and mango-leaf toran, a brass kalash, glowing diyas and rangoli. Carved doors swing open on tap.",
  tags: ["Hindu", "Royal", "Floral"],
  className: "tpl-griha-mangal",
  heroVariant: "arch",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#8b1e1e", accent: "#c08a1e", background: "#f3dfb8", surface: "#fffaf0", text: "#3d2415", petal: "#f08a1c" },
    headingFont: "Rozha One",
    bodyFont: "Lora",
    scriptFont: "Great Vibes",
    opener: "curtain",
    effect: "marigold",
    locale: "en-IN",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return <div className="gm-page"><Rangoli className="gm-page-r1" /><Rangoli className="gm-page-r2" /></div>;
    if (slot === "opener") return (
      <div className="gm-open">
        <Kalash id="gm-brass-o" />
        <span className="gm-open-title">{data.hero.eyebrow || "Welcome home"}</span>
        <span className="gm-open-name">{data.name1}</span>
      </div>
    );
    if (slot === "hero") return (<><div className="gm-halo" /><Kalash id="gm-brass-h" /><Diya className="gm-diya-l" /><Diya className="gm-diya-r" /></>);
    if (slot === "card") {
      if (section === "hero") return <Toran />;
      if (section === "blessing" || section === "closing") return (<><Toran small /><Rangoli className="gm-half" /></>);
      return index % 2 ? <Toran small /> : (<><Rangoli className="gm-corner gm-corner-tl" /><Rangoli className="gm-corner gm-corner-br" /></>);
    }
    if (slot === "divider") return (
      <svg viewBox="0 0 200 22" className="orn-divider gm-div" aria-hidden>
        <path d="M6 11 H74 M126 11 H194" stroke="var(--c-accent)" strokeWidth="1" />
        <circle cx="6" cy="11" r="2" fill="var(--c-accent)" /><circle cx="194" cy="11" r="2" fill="var(--c-accent)" />
        <g transform="translate(100 11)">
          {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M0 -10 C 4 -6, 4 -3, 0 0 C -4 -3, -4 -6, 0 -10 Z" transform={`rotate(${a})`} fill="var(--c-petal)" />)}
          <circle r="2.4" fill="var(--c-primary)" />
        </g>
        <path d="M82 11 l4 -4 4 4 -4 4 Z M110 11 l4 -4 4 4 -4 4 Z" fill="var(--c-accent)" />
      </svg>
    );
    return null;
  },
};

export default template;
