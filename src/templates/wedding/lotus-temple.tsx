import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./lotus-temple.css";

const petal = (len: number, w: number) => `M0 0 C${w} ${-len * 0.35} ${w * 0.7} ${-len * 0.82} 0 ${-len} C${-w * 0.7} ${-len * 0.82} ${-w} ${-len * 0.35} 0 0Z`;
const PETALS: [number, number, number][] = [[-82, 44, 11], [82, 44, 11], [-60, 50, 13], [60, 50, 13], [-38, 56, 14], [38, 56, 14], [-18, 60, 14], [18, 60, 14], [0, 64, 15]];

const Grad = () => (
  <defs>
    <linearGradient id="lt-pg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--c-petal)" />
      <stop offset=".75" stopColor="var(--c-surface)" />
    </linearGradient>
  </defs>
);

const Lotus = ({ className = "", bloom }: { className?: string; bloom?: boolean }) => (
  <svg viewBox="-80 -72 160 92" className={className} aria-hidden>
    <Grad />
    {PETALS.map(([a, l, w], i) => (
      <path key={i} d={petal(l, w)} className={bloom ? "lt-bloom" : undefined} style={{ transform: `rotate(${a}deg)`, ["--a" as string]: `${a}deg`, animationDelay: `${0.3 + (8 - i) * 0.07}s` }} fill="url(#lt-pg)" stroke="var(--c-accent)" strokeWidth="1" strokeLinejoin="round" />
    ))}
    <path d="M-70 6 Q-35 16 0 8 Q35 16 70 6" fill="none" stroke="var(--c-primary)" strokeWidth="1" strokeLinecap="round" />
    <path d="M-44 14 Q-22 20 0 15 Q22 20 44 14" fill="none" stroke="var(--c-primary)" strokeWidth=".8" strokeLinecap="round" opacity=".6" />
  </svg>
);

const Halo = () => (
  <svg viewBox="-150 -150 300 300" className="lt-halo" aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth=".8">
      {Array.from({ length: 24 }).map((_, i) => <path key={i} d={petal(40, 13)} transform={`rotate(${15 * i}) translate(0 -104)`} />)}
      {Array.from({ length: 16 }).map((_, i) => <path key={`b${i}`} d={petal(34, 13)} transform={`rotate(${22.5 * i + 11.25}) translate(0 -66)`} stroke="var(--c-primary)" opacity=".7" />)}
      <circle r="104" /><circle r="66" stroke="var(--c-primary)" opacity=".6" /><circle r="146" strokeDasharray="1 7" strokeWidth="2" strokeLinecap="round" />
    </g>
  </svg>
);

const Diya = ({ className = "", delay = 0 }: { className?: string; delay?: number }) => (
  <svg viewBox="-20 -34 40 46" className={`lt-diya ${className}`} aria-hidden>
    <circle className="lt-glow" cy="-14" r="15" fill="var(--c-petal)" style={{ animationDelay: `${delay}s` }} />
    <path className="lt-flame" d="M0 -26 C6 -18 5 -10 0 -8 C-5 -10 -6 -18 0 -26Z" fill="color-mix(in srgb, var(--c-primary) 45%, #ffd56b)" style={{ animationDelay: `${delay}s` }} />
    <path d="M-15 -6 Q0 14 15 -6 Q0 -2 -15 -6Z" fill="var(--c-primary)" />
    <path d="M-8 8 H8" stroke="var(--c-primary)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const Ripples = () => (
  <svg viewBox="0 0 300 40" preserveAspectRatio="none" className="lt-ripples" aria-hidden>
    {[0, 1, 2, 3].map((i) => <ellipse key={i} cx="150" cy="40" rx={60 + i * 44} ry={8 + i * 8} fill="none" stroke="var(--c-accent)" strokeWidth="1" opacity={0.5 - i * 0.1} vectorEffect="non-scaling-stroke" />)}
  </svg>
);

const Divider = () => (
  <svg viewBox="0 0 220 30" className="lt-divider" aria-hidden>
    <Grad />
    <path d="M0 22H84M136 22H220" stroke="var(--c-primary)" strokeWidth=".8" opacity=".7" />
    <g transform="translate(110 23) scale(.34)">
      {PETALS.slice(2).map(([a, l, w], i) => <path key={i} d={petal(l, w)} transform={`rotate(${a})`} fill="url(#lt-pg)" stroke="var(--c-accent)" strokeWidth="2.6" />)}
    </g>
    <circle cx="84" cy="22" r="1.8" fill="var(--c-primary)" /><circle cx="136" cy="22" r="1.8" fill="var(--c-primary)" />
  </svg>
);

const template: TemplateDef = {
  id: "lotus-temple",
  name: "Lotus Temple",
  occasion: "wedding",
  description: "Serene marble ivory with line-art lotuses that bloom on opening, a slow-turning petal halo, flickering diyas and rising lanterns.",
  tags: ["Hindu", "South Indian", "Minimal", "Pastel"],
  className: "tpl-lotus-temple",
  heroVariant: "classic",
  order: 7,
  look: {
    palette: { primary: "#8a652a", accent: "#d57d99", background: "#efe8de", surface: "#fffdf9", text: "#4a4039", petal: "#f4b9c9" },
    headingFont: "Cormorant Garamond",
    bodyFont: "Josefin Sans",
    scriptFont: "Tangerine",
    opener: "fade",
    effect: "lanterns",
    locale: "en-IN",
    logoStyle: "botanical",
    logoFont: "Cormorant Garamond",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index, data }) => {
    if (slot === "page") return <div className="lt-page" />;
    if (slot === "hero") return (<><Halo /><div className="lt-pond"><Ripples /><Diya className="lt-diya-l" /><Lotus className="lt-lotus-hero" /><Diya className="lt-diya-r" delay={-0.8} /></div></>);
    if (slot === "card") return section === "hero" ? null : (<><Lotus className="lt-crest" />{index % 2 === 0 && <Ripples />}</>);
    if (slot === "divider") return <Divider />;
    if (slot === "opener") return <div className="lt-open"><Lotus className="lt-open-lotus" bloom /><span className="monogram">{monogramOf(data)}</span></div>;
    return null;
  },
};

export default template;
