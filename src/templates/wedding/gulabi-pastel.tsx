import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./gulabi-pastel.css";

/* soft watercolour edge: displaced + slightly blurred translucent shapes */
const Wc = () => (
  <defs>
    <filter id="gp-wc" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="6" />
      <feGaussianBlur stdDeviation=".5" />
    </filter>
    <radialGradient id="gp-pg" cx="50%" cy="100%" r="100%">
      <stop offset="0" stopColor="var(--c-primary)" stopOpacity=".75" />
      <stop offset=".45" stopColor="var(--c-petal)" stopOpacity=".7" />
      <stop offset="1" stopColor="var(--c-petal)" stopOpacity=".3" />
    </radialGradient>
    <linearGradient id="gp-lg" x1="0" x2="1">
      <stop offset="0" stopColor="var(--c-accent)" stopOpacity=".8" />
      <stop offset="1" stopColor="var(--c-accent)" stopOpacity=".3" />
    </linearGradient>
  </defs>
);

const Bloom = ({ x, y, r, rot = 0 }: { x: number; y: number; r: number; rot?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cy={-r * 0.52} rx={r * 0.47} ry={r * 0.6} transform={`rotate(${72 * i})`} fill="url(#gp-pg)" />)}
    {[0, 1, 2, 3, 4].map((i) => <ellipse key={`i${i}`} cy={-r * 0.3} rx={r * 0.27} ry={r * 0.4} transform={`rotate(${72 * i + 36})`} fill="color-mix(in srgb, var(--c-primary) 60%, var(--c-petal))" opacity=".42" />)}
    <circle r={r * 0.17} fill="var(--c-primary)" opacity=".55" />
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={`s${i}`} cx={r * 0.26 * Math.cos(i * 1.05)} cy={r * 0.26 * Math.sin(i * 1.05)} r={r * 0.035 + 0.5} fill="var(--c-surface)" />)}
  </g>
);

const Leaf = ({ x, y, l, a, w = 0.24 }: { x: number; y: number; l: number; a: number; w?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}>
    <path d={`M0 0 C${l * 0.3} ${-l * w} ${l * 0.75} ${-l * w} ${l} 0 C${l * 0.75} ${l * w} ${l * 0.3} ${l * w} 0 0Z`} fill="url(#gp-lg)" />
    <path d={`M0 0H${l * 0.9}`} stroke="var(--c-accent)" strokeWidth=".7" opacity=".7" />
  </g>
);

const Sprig = ({ x, y, a, n = 5 }: { x: number; y: number; a: number; n?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`} stroke="var(--c-primary)" strokeWidth=".7" fill="var(--c-primary)" opacity=".55">
    <path d={`M0 0 Q${n * 6} -6 ${n * 12} 0`} fill="none" />
    {Array.from({ length: n }).map((_, i) => <circle key={i} cx={(i + 1) * 12} cy={(i % 2 ? 5 : -7) - 2} r="2.2" stroke="none" />)}
  </g>
);

const Bouquet = ({ className }: { className: string }) => (
  <svg viewBox="0 0 220 180" className={className} aria-hidden>
    <Wc />
    <g filter="url(#gp-wc)">
      <Leaf x={70} y={62} l={96} a={-8} /><Leaf x={70} y={62} l={78} a={26} /><Leaf x={66} y={64} l={84} a={66} /><Leaf x={60} y={60} l={70} a={104} />
      <Leaf x={64} y={60} l={56} a={150} /><Leaf x={110} y={40} l={62} a={-34} /><Leaf x={40} y={100} l={50} a={128} w={0.2} />
      <Sprig x={96} y={74} a={34} /><Sprig x={120} y={34} a={-12} n={4} /><Sprig x={44} y={104} a={84} n={4} />
      <Bloom x={38} y={110} r={22} rot={20} /><Bloom x={122} y={40} r={27} rot={8} /><Bloom x={66} y={60} r={40} /><Bloom x={160} y={66} r={13} rot={30} />
    </g>
  </svg>
);

const Wreath = () => (
  <svg viewBox="-110 -110 220 220" className="gp-wreath" aria-hidden>
    <Wc />
    <g filter="url(#gp-wc)">
      {Array.from({ length: 22 }).map((_, i) => {
        const a = (i * 360) / 22;
        return <g key={i} transform={`rotate(${a}) translate(0 -84) rotate(${i % 2 ? 62 : 118})`}><Leaf x={0} y={0} l={i % 2 ? 30 : 24} a={0} w={0.26} /></g>;
      })}
      <Bloom x={-52} y={62} r={24} /><Bloom x={-78} y={24} r={15} rot={30} /><Bloom x={-16} y={84} r={14} rot={12} />
      <Bloom x={58} y={-58} r={22} rot={40} /><Bloom x={80} y={-22} r={13} /><Bloom x={22} y={-82} r={12} rot={20} />
    </g>
    <circle r="66" fill="none" stroke="var(--c-accent)" strokeWidth=".8" opacity=".6" />
  </svg>
);

const Divider = () => (
  <svg viewBox="0 0 200 30" className="gp-divider" aria-hidden>
    <Wc />
    <path d="M10 15 Q55 9 84 15 M116 15 Q145 21 190 15" fill="none" stroke="var(--c-accent)" strokeWidth=".9" />
    <g filter="url(#gp-wc)">
      <Leaf x={84} y={15} l={22} a={196} /><Leaf x={116} y={15} l={22} a={-16} /><Leaf x={62} y={13} l={16} a={160} /><Leaf x={138} y={17} l={16} a={20} />
      <Bloom x={100} y={15} r={11} />
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "gulabi-pastel",
  name: "Gulabi Pastel",
  occasion: "wedding",
  description: "Blush and sage watercolour blooms on soft paper, a floral wreath opener and a shower of petals.",
  tags: ["Hindu", "Sikh", "Floral", "Pastel", "Modern"],
  className: "tpl-gulabi-pastel",
  heroVariant: "framed",
  order: 3,
  look: {
    palette: { primary: "#a2485f", accent: "#7c9570", background: "#f7e4e2", surface: "#fffaf6", text: "#4d3f43", petal: "#efa5b3" },
    headingFont: "Playfair Display",
    bodyFont: "Jost",
    scriptFont: "Parisienne",
    opener: "fade",
    effect: "petals",
    locale: "en-IN",
    logoStyle: "floral",
    logoFont: "Playfair Display",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index, data }) => {
    if (slot === "page") return <div className="gp-page"><i /><i /><i /></div>;
    if (slot === "hero") return (<><div className="gp-frame" /><Bouquet className="gp-bq gp-bq-tl" /><Bouquet className="gp-bq gp-bq-br" /></>);
    if (slot === "card") return section === "hero" ? null : (<><div className="gp-wash" /><Bouquet className={`gp-bq gp-bq-sm ${index % 2 ? "gp-bq-tr" : "gp-bq-tl"}`} /></>);
    if (slot === "divider") return <Divider />;
    if (slot === "opener") return <div className="gp-open"><Wreath /><span className="monogram">{monogramOf(data)}</span></div>;
    return null;
  },
};

export default template;
