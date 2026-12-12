import type { TemplateDef } from "../types";
import "./sagai.css";

/* Sagai: Indian ring ceremony. Jasmine toran, interlocked rings, paisley corners. */

const Toran = () => (
  <svg viewBox="0 0 360 96" className="sg-toran" aria-hidden>
    <path d="M0 6 H360" stroke="var(--c-accent)" strokeWidth="2" />
    {Array.from({ length: 6 }).map((_, i) => (
      <path key={`s${i}`} d={`M${i * 60} 6 Q${i * 60 + 30} 34 ${i * 60 + 60} 6`} fill="none" stroke="var(--c-accent)" strokeWidth="1" opacity=".7" />
    ))}
    {Array.from({ length: 19 }).map((_, i) => {
      const x = 9 + i * 19;
      const len = 26 + Math.abs(Math.sin((i / 18) * Math.PI * 3)) * 40 + (i % 2) * 6;
      const n = Math.floor(len / 8);
      return (
        <g key={i} className="sg-string" style={{ animationDelay: `${(i % 5) * 0.4}s`, transformOrigin: `${x}px 6px` }}>
          <line x1={x} y1="6" x2={x} y2={len} stroke="var(--c-accent)" strokeWidth=".6" opacity=".6" />
          {Array.from({ length: n }).map((_, k) => (
            <circle key={k} cx={x} cy={12 + k * 8} r="2.6" fill={k === n - 1 ? "var(--c-petal)" : "var(--c-surface)"} stroke="var(--c-accent)" strokeWidth=".7" />
          ))}
          <path d={`M${x} ${len + 2} q-4.5 6 0 12 q4.5 -6 0 -12Z`} fill={i % 2 ? "var(--c-primary)" : "var(--c-accent)"} />
        </g>
      );
    })}
  </svg>
);

const Rings = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-60 -52 120 96" className={`sg-rings ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)">
      <circle cx="-15" cy="10" r="24" strokeWidth="3.4" />
      <circle cx="-15" cy="10" r="24" strokeWidth=".8" stroke="var(--c-surface)" opacity=".8" />
      <circle cx="15" cy="10" r="24" strokeWidth="3.4" />
      <circle cx="15" cy="10" r="24" strokeWidth=".8" stroke="var(--c-surface)" opacity=".8" />
      <path d="M6.5 21.5 A24 24 0 0 1 -7 32.6" strokeWidth="6.5" stroke="var(--c-surface)" />
      <path d="M8.2 19 A24 24 0 0 1 -9.5 33.4" strokeWidth="3.4" />
    </g>
    <g transform="translate(-15 -21)">
      <path d="M-9 -6 L-5 -12 H5 L9 -6 L0 6 Z" fill="var(--c-surface)" stroke="var(--c-primary)" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-9 -6 H9 M-5 -12 L-2.5 -6 L0 6 L2.5 -6 L5 -12 M0 -12 L-2.5 -6 M0 -12 L2.5 -6" fill="none" stroke="var(--c-primary)" strokeWidth=".7" />
    </g>
    {[[-42, -30, 5], [38, -34, 4], [46, 26, 3], [-48, 22, 3]].map(([x, y, s], i) => (
      <path key={i} className="sg-twinkle" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`} fill="var(--c-accent)" />
    ))}
  </svg>
);

const Paisley = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1.1" strokeLinecap="round">
      <path d="M8 8 C 60 6, 96 30, 92 66 C 90 88, 62 96, 50 78 C 40 62, 56 46, 68 54 C 78 61, 70 74, 62 70" />
      <path d="M16 16 C 56 16, 84 36, 82 64 C 80 80, 62 84, 56 74" opacity=".6" />
      <path d="M8 8 C 6 50, 20 84, 44 104" opacity=".7" />
      <path d="M8 8 C 40 20, 30 44, 12 40 M8 8 C 22 38, 44 34, 40 14" opacity=".55" />
    </g>
    <g fill="var(--c-petal)" opacity=".8">
      <circle cx="62" cy="64" r="3" /><circle cx="44" cy="104" r="2.4" /><circle cx="12" cy="40" r="2" /><circle cx="40" cy="14" r="2" />
    </g>
    {[0, 1, 2, 3, 4].map((i) => (
      <ellipse key={i} cx={24 + i * 5} cy={58 + i * 10} rx="5" ry="2.4" transform={`rotate(${-40 + i * 6} ${24 + i * 5} ${58 + i * 10})`} fill="var(--c-accent)" opacity=".45" />
    ))}
  </svg>
);

const Lotus = () => (
  <svg viewBox="0 0 220 30" className="sg-divider" aria-hidden>
    <path d="M0 18 H78 M142 18 H220" stroke="var(--c-accent)" strokeWidth="1" />
    <circle cx="84" cy="18" r="2" fill="var(--c-accent)" /><circle cx="136" cy="18" r="2" fill="var(--c-accent)" />
    <g fill="color-mix(in srgb, var(--c-petal) 45%, var(--c-surface))" stroke="var(--c-primary)" strokeWidth="1" strokeLinejoin="round">
      <path d="M110 24 C 92 24, 90 14, 92 10 C 100 12, 106 16, 110 24Z" /><path d="M110 24 C 128 24, 130 14, 128 10 C 120 12, 114 16, 110 24Z" />
      <path d="M110 24 C 98 18, 100 8, 103 4 C 108 8, 111 14, 110 24Z" /><path d="M110 24 C 122 18, 120 8, 117 4 C 112 8, 109 14, 110 24Z" />
      <path d="M110 24 C 104 16, 106 6, 110 1 C 114 6, 116 16, 110 24Z" />
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "sagai",
  name: "Sagai",
  occasion: "engagement",
  description: "Blush and rani pink with a swaying jasmine toran, interlocked gold rings, paisley corners and a wax-sealed envelope.",
  tags: ["Hindu", "Sikh", "Floral", "Royal", "Pastel"],
  className: "tpl-sagai",
  heroVariant: "classic",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#8a2748", accent: "#b8863a", background: "#f6dcd6", surface: "#fff9f3", text: "#4a2a33", petal: "#e4809c" },
    headingFont: "Rozha One",
    bodyFont: "Lora",
    scriptFont: "Parisienne",
    opener: "envelope",
    effect: "petals",
    logoStyle: "floral",
    logoFont: "Rozha One",
    locale: "en-IN",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="sg-page" />;
    if (slot === "hero") return (<><Toran /><Rings className="sg-rings-hero" /></>);
    if (slot === "card") {
      if (section === "hero") return (<><Paisley className="sg-paisley sg-bl" /><Paisley className="sg-paisley sg-br" /></>);
      return index % 2 ? (<><Paisley className="sg-paisley sg-tl" /><Paisley className="sg-paisley sg-br" /></>) : (<><Paisley className="sg-paisley sg-tr" /><Paisley className="sg-paisley sg-bl" /></>);
    }
    if (slot === "divider") return <Lotus />;
    if (slot === "opener") return <Rings className="sg-rings-open" />;
    return null;
  },
};

export default template;
