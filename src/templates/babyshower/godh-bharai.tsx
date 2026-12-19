import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import "./godh-bharai.css";

/* Godh Bharai: a traditional Indian baby shower. A swinging jhula, mango-leaf toran, lotus and tiny footprints. */

const Toran = () => (
  <svg viewBox="0 0 360 58" className="gb-toran" aria-hidden>
    <path d="M0 5 H360" stroke="var(--c-primary)" strokeWidth="3" />
    {Array.from({ length: 15 }).map((_, i) => {
      const x = 12 + i * 24;
      return i % 2 === 0 ? (
        <g key={i} className="gb-leaf" style={{ animationDelay: `${(i % 4) * 0.5}s`, transformOrigin: `${x}px 6px` }}>
          <path d={`M${x} 6 C ${x + 11} 18, ${x + 9} 38, ${x} 52 C ${x - 9} 38, ${x - 11} 18, ${x} 6Z`} fill="color-mix(in srgb, var(--c-accent) 45%, #4c7a3a)" />
          <path d={`M${x} 8 V46`} stroke="var(--c-surface)" strokeWidth=".8" opacity=".6" />
        </g>
      ) : (
        <g key={i}>
          <line x1={x} y1="6" x2={x} y2="16" stroke="var(--c-primary)" strokeWidth="1" />
          <circle cx={x} cy="22" r="8" fill="var(--c-petal)" /><circle cx={x} cy="22" r="5" fill="var(--c-accent)" /><circle cx={x} cy="22" r="2" fill="var(--c-primary)" />
        </g>
      );
    })}
  </svg>
);

const Jhula = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-90 -10 180 170" className={`gb-jhula ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-primary)" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-78 156 L-62 4 M78 156 L62 4 M-86 156 H-66 M66 156 H86" strokeWidth="3" />
      <path d="M-70 4 H70" strokeWidth="4" />
      <path d="M-70 4 q-6 -10 -12 -4 M70 4 q6 -10 12 -4" strokeWidth="2" />
    </g>
    {[-44, 0, 44].map((x) => (
      <g key={x}><path d={`M${x - 6} 6 Q${x} 18 ${x + 6} 6Z`} fill="var(--c-accent)" /><circle cx={x} cy="16" r="2" fill="var(--c-primary)" /></g>
    ))}
    <g className="gb-swing">
      <path d="M-36 6 L-42 86 M36 6 L42 86" stroke="var(--c-accent)" strokeWidth="1.6" strokeDasharray="4 2.5" />
      <path d="M-52 84 H52 C 50 114, 30 130, 0 130 C -30 130, -50 114, -52 84Z" fill="var(--c-petal)" stroke="var(--c-primary)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-52 84 q8.6 12 17.3 0 q8.6 12 17.3 0 q8.6 12 17.3 0 q8.6 12 17.3 0 q8.6 12 17.3 0 q8.6 12 17.3 0" fill="var(--c-surface)" stroke="var(--c-primary)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M-30 106 q10 9 20 0 M-6 112 q6 6 12 0 M12 106 q9 8 18 0" fill="none" stroke="var(--c-primary)" strokeWidth="1.1" opacity=".7" />
      <circle cx="-14" cy="76" r="11" fill="var(--c-surface)" stroke="var(--c-primary)" strokeWidth="1.6" />
      <path d="M-19 76 q2 2 4 0 M-12 76 q2 2 4 0 M-16 80 q2 2 4 0" fill="none" stroke="var(--c-primary)" strokeWidth="1" strokeLinecap="round" />
      <path d="M-20 68 q6 -6 12 0" fill="none" stroke="var(--c-primary)" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M-4 84 C 8 70, 32 72, 40 84Z" fill="color-mix(in srgb, var(--c-accent) 35%, var(--c-surface))" stroke="var(--c-primary)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M0 130 V140" stroke="var(--c-accent)" strokeWidth="1.2" /><path d="M0 140 l4 5 -4 5 -4 -5Z" fill="var(--c-primary)" />
    </g>
  </svg>
);

const Lotus = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 70" className={`gb-lotus ${className}`} aria-hidden>
    <g stroke="var(--c-primary)" strokeWidth="1.1" strokeLinejoin="round">
      <path d="M60 62 C 26 62, 8 44, 6 30 C 24 30, 46 40, 60 62Z" fill="color-mix(in srgb, var(--c-petal) 35%, var(--c-surface))" />
      <path d="M60 62 C 94 62, 112 44, 114 30 C 96 30, 74 40, 60 62Z" fill="color-mix(in srgb, var(--c-petal) 35%, var(--c-surface))" />
      <path d="M60 62 C 36 50, 30 28, 34 12 C 48 20, 60 38, 60 62Z" fill="color-mix(in srgb, var(--c-petal) 60%, var(--c-surface))" />
      <path d="M60 62 C 84 50, 90 28, 86 12 C 72 20, 60 38, 60 62Z" fill="color-mix(in srgb, var(--c-petal) 60%, var(--c-surface))" />
      <path d="M60 62 C 46 44, 50 18, 60 4 C 70 18, 74 44, 60 62Z" fill="var(--c-petal)" />
    </g>
    <path d="M20 66 H100" stroke="var(--c-accent)" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const Foot = ({ x, flip }: { x: number; flip?: boolean }) => (
  <g transform={`translate(${x} 15) rotate(${flip ? 14 : -14}) scale(${flip ? -1 : 1} 1)`} fill="var(--c-primary)">
    <path d="M0 -3 C 5 -4, 7 2, 5 8 C 3 13, -3 13, -4 8 C -5 3, -4 -2, 0 -3Z" />
    <circle cx="-4.6" cy="-6" r="2" /><circle cx="-1" cy="-8.4" r="1.6" /><circle cx="2.4" cy="-8.4" r="1.4" /><circle cx="5.2" cy="-7" r="1.2" /><circle cx="7.2" cy="-4.6" r="1" />
  </g>
);
const Feet = () => (
  <svg viewBox="0 0 220 30" className="gb-feet" aria-hidden>
    <path d="M4 15 H78 M142 15 H216" stroke="var(--c-accent)" strokeWidth="1.2" strokeDasharray="1 5" strokeLinecap="round" />
    <Foot x={100} /><Foot x={120} flip />
    <circle cx="84" cy="15" r="2" fill="var(--c-accent)" /><circle cx="136" cy="15" r="2" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "godh-bharai",
  name: "Godh Bharai",
  occasion: "babyshower",
  description: "Haldi yellow, terracotta and marigold: a gently swinging jhula, mango-leaf toran, lotus blooms and tiny footprints.",
  tags: ["Hindu", "Playful", "Floral", "Pastel"],
  className: "tpl-godh-bharai",
  heroVariant: "framed",
  order: 1,
  look: {
    palette: { primary: "#a4432a", accent: "#c58514", background: "#fae3bd", surface: "#fffaf0", text: "#4d3324", petal: "#f4a640" },
    headingFont: "Yeseva One",
    bodyFont: "Jost",
    scriptFont: "Parisienne",
    opener: "scroll",
    effect: "marigold",
    logoStyle: "arch",
    logoFont: "Yeseva One",
    locale: "en-IN",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="gb-page" />;
    if (slot === "hero") return <Jhula className="gb-jhula-hero" />;
    if (slot === "card") {
      if (section === "hero") return <DecorBand><Toran /></DecorBand>;
      if (section === "blessing") return (<><DecorBand><Toran /></DecorBand><Lotus className="gb-lotus-b" /></>);
      return index % 2 ? <DecorBand><Toran /></DecorBand> : <Lotus className="gb-lotus-b gb-lotus-sm" />;
    }
    if (slot === "divider") return <Feet />;
    if (slot === "opener") return <Jhula className="gb-jhula-open" />;
    return null;
  },
};

export default template;
