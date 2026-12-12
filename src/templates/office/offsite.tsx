import type { TemplateDef } from "../types";
import "./offsite.css";

/* Flat landscape in a rounded window: sun, ridgelines, pines, a tent and a winding trail */
const Scene = ({ id }: { id: string }) => (
  <svg viewBox="0 0 300 170" className="os-scene" aria-hidden>
    <defs><clipPath id={id}><rect width="300" height="170" rx="85" /></clipPath></defs>
    <g clipPath={`url(#${id})`}>
      <rect width="300" height="170" fill="var(--os-sky)" />
      <g className="os-sun">
        <circle cx="206" cy="66" r="44" fill="var(--c-petal)" opacity=".3" />
        <circle cx="206" cy="66" r="30" fill="var(--c-petal)" />
      </g>
      <g className="os-cloud" fill="var(--c-surface)">
        <rect x="40" y="36" width="58" height="13" rx="6.5" /><rect x="58" y="26" width="30" height="13" rx="6.5" />
      </g>
      <g className="os-cloud os-cloud-2" fill="var(--c-surface)" opacity=".8">
        <rect x="226" y="24" width="40" height="10" rx="5" />
      </g>
      <path d="M-10 170 L60 70 L98 112 L150 48 L226 132 L262 96 L320 170 Z" fill="var(--os-ridge-2)" />
      <path d="M150 48 L168 68 L156 66 L148 76 L138 64 Z M60 70 L74 86 L62 84 L52 82 Z" fill="var(--c-surface)" opacity=".85" />
      <path d="M-10 170 L40 118 L96 150 L170 104 L240 150 L300 120 L320 170 Z" fill="var(--os-ridge-1)" />
      <path d="M0 170 Q 80 128 160 146 T 300 140 V170 Z" fill="var(--c-primary)" />
      <path d="M150 170 C 150 156, 190 158, 178 148 C 170 142, 196 140, 204 136" fill="none" stroke="var(--c-surface)" strokeWidth="2.4" strokeDasharray="1 7" strokeLinecap="round" opacity=".8" />
      <g fill="var(--os-ridge-1)" stroke="var(--c-primary)" strokeWidth="0">
        <path d="M52 150 l10 -26 l10 26 Z M68 152 l8 -20 l8 20 Z" fill="var(--os-pine)" />
        <path d="M244 146 l9 -24 l9 24 Z" fill="var(--os-pine)" />
      </g>
      <path d="M96 152 L118 122 L140 152 Z" fill="var(--c-accent)" />
      <path d="M118 122 L112 152 H124 Z" fill="var(--c-surface)" opacity=".9" />
      <path d="M118 122 V112 l10 4 l-10 4" fill="var(--c-petal)" stroke="var(--c-surface)" strokeWidth="1" />
    </g>
  </svg>
);

const Squiggle = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 120 14" className={`os-squiggle ${className}`} aria-hidden>
    <path d="M2 7 q 9 -10 18 0 t 18 0 t 18 0 t 18 0 t 18 0 t 18 0" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

const Bits = ({ v }: { v: number }) => (
  <div className={`os-bits os-bits-${v % 3}`}>
    <i className="os-dot" /><i className="os-ring" /><i className="os-tri" /><i className="os-plus" /><i className="os-grid" />
    <Squiggle className="os-sq" />
  </div>
);

const template: TemplateDef = {
  id: "offsite",
  name: "Off-site",
  occasion: "office",
  description: "Bright and friendly for team offsites and socials: a little mountain scene with a drifting sun, bold type, floating shapes and a gift box to unwrap.",
  tags: ["Modern", "Playful"],
  className: "tpl-offsite",
  heroVariant: "stacked",
  order: 2,
  look: {
    palette: { primary: "#2a2d7c", accent: "#f2583e", background: "#e7e9fb", surface: "#ffffff", text: "#272a4f", petal: "#ffc23d" },
    headingFont: "Poppins",
    bodyFont: "Jost",
    scriptFont: "Pacifico",
    opener: "box",
    effect: "confetti",
    locale: "en-US",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="os-page"><i /><i /><i /></div>;
    if (slot === "hero") return <Scene id="os-clip-h" />;
    if (slot === "card") return section === "hero" ? <Bits v={0} /> : <><div className={`os-tab os-tab-${index % 3}`} /><Bits v={index} /></>;
    if (slot === "divider") return <Squiggle className="orn-divider os-div" />;
    return null;
  },
};

export default template;
