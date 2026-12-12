import type { TemplateDef } from "../types";
import "./balloon-pop.css";

/* Balloon Pop: a kid's party. Bunting, bobbing balloons, a candle-lit cake and sprinkles everywhere. */

const C = ["var(--c-primary)", "var(--c-petal)", "var(--c-accent)", "color-mix(in srgb, var(--c-primary) 45%, var(--c-petal))", "color-mix(in srgb, var(--c-accent) 55%, var(--c-surface))"];

const Bunting = () => (
  <svg viewBox="0 0 360 70" className="bp-bunting" aria-hidden>
    <path d="M-4 6 Q90 50 180 16 Q270 50 364 6" fill="none" stroke="var(--c-text)" strokeWidth="1.6" />
    {Array.from({ length: 12 }).map((_, i) => {
      const t = (i + 0.5) / 12;
      const x = t * 360;
      const half = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      const y = (t < 0.5 ? 6 + 10 * half : 16 - 10 * half) + 64 * half * (1 - half) * 1.05;
      const slope = (t < 0.5 ? 1 : -1) * (0.5 - half) * 34 + (t < 0.5 ? 5 : -5);
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${slope})`}>
          <path className="bp-flag" style={{ animationDelay: `${i * 0.18}s` }} d="M-13 0 H13 L0 26 Z" fill={C[i % 5]} stroke="var(--c-text)" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      );
    })}
  </svg>
);

const Balloon = ({ x, y, c, s = 1, d = 0 }: { x: number; y: number; c: string; s?: number; d?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="bp-balloon" style={{ animationDelay: `${d}s` }}>
      <path d="M0 34 C 4 60, -8 80, 2 120" fill="none" stroke="var(--c-text)" strokeWidth="1" opacity=".55" />
      <path d="M0 -34 C 24 -34, 30 -8, 22 10 C 16 24, 6 31, 0 33 C -6 31, -16 24, -22 10 C -30 -8, -24 -34, 0 -34Z" fill={c} stroke="var(--c-text)" strokeWidth="1.6" />
      <path d="M-4 33 L0 39 L4 33Z" fill={c} stroke="var(--c-text)" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M-12 -20 C -8 -27, -2 -28, 2 -28" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" opacity=".75" />
    </g>
  </g>
);

const Balloons = ({ className }: { className: string }) => (
  <svg viewBox="0 0 110 200" className={`bp-balloons ${className}`} aria-hidden>
    <Balloon x={36} y={46} c={C[0]} d={0} />
    <Balloon x={78} y={64} c={C[1]} s={0.9} d={0.7} />
    <Balloon x={50} y={96} c={C[2]} s={0.82} d={1.3} />
  </svg>
);

const Cake = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-60 -70 120 122" className={`bp-cake ${className}`} aria-hidden>
    {[-22, 0, 22].map((x, i) => (
      <g key={x}>
        <path className="bp-flame" style={{ animationDelay: `${i * 0.3}s` }} d={`M${x} -62 C ${x + 6} -54, ${x + 4} -46, ${x} -46 C ${x - 4} -46, ${x - 6} -54, ${x} -62Z`} fill="var(--c-petal)" stroke="var(--c-text)" strokeWidth="1.2" />
        <rect x={x - 3} y="-44" width="6" height="20" rx="2" fill={C[(i + 2) % 3]} stroke="var(--c-text)" strokeWidth="1.3" />
      </g>
    ))}
    <rect x="-38" y="-24" width="76" height="32" rx="8" fill="var(--c-surface)" stroke="var(--c-text)" strokeWidth="1.8" />
    <path d="M-38 -14 q9.5 16 19 0 q9.5 16 19 0 q9.5 16 19 0 q9.5 16 19 0 V-16 a8 8 0 0 0 -8 -8 H-30 a8 8 0 0 0 -8 8Z" fill="var(--c-primary)" stroke="var(--c-text)" strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="-52" y="8" width="104" height="34" rx="8" fill={C[4]} stroke="var(--c-text)" strokeWidth="1.8" />
    <path d="M-52 20 q8.7 14 17.3 0 q8.7 14 17.3 0 q8.7 14 17.3 0 q8.7 14 17.3 0 q8.7 14 17.3 0 q8.7 14 17.3 0 V16 a8 8 0 0 0 -8 -8 H-44 a8 8 0 0 0 -8 8Z" fill="var(--c-petal)" stroke="var(--c-text)" strokeWidth="1.8" strokeLinejoin="round" />
    {[-36, -18, 0, 18, 36].map((x, i) => <circle key={x} cx={x} cy="33" r="3" fill={C[i % 3]} stroke="var(--c-text)" strokeWidth="1" />)}
    <path d="M-58 44 H58" stroke="var(--c-text)" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

const rnd = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
const Sprinkles = ({ seed, className }: { seed: number; className: string }) => (
  <svg viewBox="0 0 120 120" className={`bp-sprinkles ${className}`} aria-hidden>
    {Array.from({ length: 16 }).map((_, i) => {
      const r1 = rnd(seed * 31 + i), r2 = rnd(seed * 17 + i * 3.3), r3 = rnd(seed + i * 7.7);
      const dist = 12 + r1 * 100;
      const ang = r2 * (Math.PI / 2);
      const x = Math.cos(ang) * dist, y = Math.sin(ang) * dist;
      const c = C[i % 5];
      const rot = r3 * 180;
      return i % 4 === 0 ? <circle key={i} cx={x} cy={y} r={2.6 + r3 * 2} fill={c} />
        : i % 4 === 1 ? <rect key={i} x={x - 6} y={y - 2} width="12" height="4.4" rx="2.2" fill={c} transform={`rotate(${rot} ${x} ${y})`} />
        : i % 4 === 2 ? <path key={i} d={`M${x - 7} ${y} q3.5 -7 7 0 t7 0`} fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${rot} ${x} ${y})`} />
        : <path key={i} d={`M${x} ${y - 6} l1.8 4 4.2 .5 -3.1 3 .8 4.3 -3.7 -2.1 -3.7 2.1 .8 -4.3 -3.1 -3 4.2 -.5Z`} fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
    })}
  </svg>
);

const Squiggle = () => (
  <svg viewBox="0 0 220 22" className="bp-squiggle" aria-hidden>
    <path d="M6 11 q8 -10 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="var(--c-accent)" strokeWidth="3" strokeLinecap="round" />
    <path d="M134 11 q8 -10 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="var(--c-primary)" strokeWidth="3" strokeLinecap="round" />
    <path d="M110 1 l2.9 6.4 7 .8 -5.2 4.8 1.4 6.9 -6.1 -3.5 -6.1 3.5 1.4 -6.9 -5.2 -4.8 7 -.8Z" fill="var(--c-petal)" stroke="var(--c-text)" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

const template: TemplateDef = {
  id: "balloon-pop",
  name: "Balloon Pop",
  occasion: "birthday",
  description: "Sky-blue and candy colours for a kid's party: waving bunting, bobbing balloons, a candle-lit cake, sprinkles and a present to unwrap.",
  tags: ["Playful", "Modern", "Pastel"],
  className: "tpl-balloon-pop",
  heroVariant: "classic",
  order: 1,
  badge: "New",
  look: {
    palette: { primary: "#ef4b5f", accent: "#1c7fc4", background: "#bfe5f6", surface: "#fffdf6", text: "#27324f", petal: "#ffc531" },
    headingFont: "Fredoka",
    bodyFont: "Baloo 2",
    scriptFont: "Pacifico",
    opener: "box",
    effect: "balloons",
    logoStyle: "ring",
    logoFont: "Fredoka",
    locale: "en-IN",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="bp-page"><i /><i /><i /></div>;
    if (slot === "hero") return (<><Bunting /><Balloons className="bp-l" /><Balloons className="bp-r" /><Cake className="bp-cake-hero" /></>);
    if (slot === "card") return section === "hero" ? (<><Sprinkles seed={3} className="bp-s-bl" /><Sprinkles seed={8} className="bp-s-br" /></>) : (<><Sprinkles seed={index + 11} className="bp-s-tl" /><Sprinkles seed={index + 23} className="bp-s-br" /></>);
    if (slot === "divider") return <Squiggle />;
    if (slot === "opener") return <Cake className="bp-cake-open" />;
    return null;
  },
};

export default template;
