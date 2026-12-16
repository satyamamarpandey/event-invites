import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import { monogramOf } from "@shared/model";
import "./midnight-mandap.css";

const G = "var(--c-accent)";
const qp = (a: number[], c: number[], b: number[], t: number) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
const SWAGS = [[[0, 5], [50, 36], [100, 9]], [[100, 9], [150, 38], [200, 9]], [[200, 9], [250, 36], [300, 5]]];
const BULBS = SWAGS.flatMap(([a, c, b]) => [0.14, 0.38, 0.62, 0.86].map((t) => qp(a, c, b, t)));

const Bulb = ({ x, y, i, r = 2.2 }: { x: number; y: number; i: number; r?: number }) => (
  <g className={`mm-bulb mm-t${i % 4}`}>
    <circle cx={x} cy={y} r={r * 3.2} fill="var(--c-petal)" opacity=".22" />
    <circle cx={x} cy={y} r={r} fill="var(--c-petal)" />
  </g>
);

/* fairy lights strung across the top of every card */
const Lights = () => (
  <svg viewBox="0 0 300 46" className="mm-lights" aria-hidden>
    <path d={SWAGS.map(([a, c, b], i) => `${i ? "" : `M${a}`} Q${c} ${b}`).join(" ")} fill="none" stroke={G} strokeWidth=".7" opacity=".7" />
    {BULBS.map(([x, y], i) => <Bulb key={i} x={x} y={y + 3} i={i} />)}
  </svg>
);

/* a curtain of light strands behind the names */
const Curtain = () => (
  <svg viewBox="0 0 300 190" className="mm-curtain" aria-hidden>
    {Array.from({ length: 15 }).map((_, s) => {
      const x = 10 + s * 20;
      const len = 66 + 100 * Math.abs(Math.cos((s / 14) * Math.PI)) ** 1.4 + (s % 3) * 8;
      const n = Math.floor(len / 17);
      return (
        <g key={s}>
          <path d={`M${x} 0V${len}`} stroke={G} strokeWidth=".4" opacity=".55" />
          {Array.from({ length: n }).map((_, k) => <Bulb key={k} x={x} y={12 + k * 17 + (s % 2) * 6} i={s + k * 3} r={1.6} />)}
        </g>
      );
    })}
  </svg>
);

const Mandap = () => (
  <svg viewBox="0 0 200 128" className="mm-mandap" aria-hidden>
    <g fill="none" stroke={G} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M100 6 V12 M94 16 Q100 8 106 16 Q110 24 100 26 Q90 24 94 16Z" />
      <path d="M26 46 Q100 -6 174 46" /><path d="M36 46 Q100 6 164 46" opacity=".6" />
      <path d="M18 46 H182 M22 51 H178" />
      <path d="M30 51 V112 M36 51 V112 M164 51 V112 M170 51 V112" />
      <path d="M72 51 V112 M128 51 V112" opacity=".5" />
      <path d="M36 54 Q68 82 100 54 Q132 82 164 54" /><path d="M36 54 Q68 72 100 54 Q132 72 164 54" opacity=".55" />
      <path d="M36 56 Q52 82 38 108 M164 56 Q148 82 162 108" />
      <path d="M12 112 H188 M4 119 H196 M0 126 H200" />
      {[52, 68, 84, 100, 116, 132, 148].map((x, i) => <path key={x} d={`M${x} 51 v${i % 2 ? 6 : 10}`} strokeDasharray="1 2.5" />)}
    </g>
    <circle className="mm-agni-glow" cx="100" cy="100" r="16" fill="var(--c-petal)" />
    <path className="mm-agni" d="M100 84 C108 94 107 104 100 108 C93 104 92 94 100 84Z" fill="var(--c-petal)" />
    <path d="M90 112 L93 106 H107 L110 112Z" fill={G} />
    {[30, 170].map((x) => <circle key={x} cx={x + 3} cy="46" r="2.4" fill={G} />)}
  </svg>
);

const Spark = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <path d="M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8Z" transform={`translate(${x} ${y}) scale(${s})`} fill={G} />
);

const Divider = () => (
  <svg viewBox="0 0 220 20" className="mm-divider" aria-hidden>
    <path d="M0 10H84M136 10H220" stroke={G} strokeWidth=".8" />
    <Spark x={110} y={10} s={1.1} /><Spark x={94} y={10} s={0.45} /><Spark x={126} y={10} s={0.45} />
  </svg>
);

const template: TemplateDef = {
  id: "midnight-mandap",
  name: "Midnight Mandap",
  occasion: "wedding",
  description: "A wedding under the stars: deep navy sky, curtains of twinkling fairy lights, a glowing mandap and gold-foil lettering.",
  tags: ["Hindu", "Sikh", "Dark", "Modern", "Luxury"],
  className: "tpl-midnight-mandap",
  heroVariant: "stacked",
  order: 9,
  badge: "New",
  look: {
    palette: { primary: "#f1dba6", accent: "#cba453", background: "#050919", surface: "#0c1430", text: "#e8e4d8", petal: "#ffe6a3" },
    headingFont: "Bodoni Moda",
    bodyFont: "Montserrat",
    scriptFont: "Great Vibes",
    opener: "curtain",
    effect: "stars",
    locale: "en-IN",
    logoStyle: "diamond",
    logoFont: "Bodoni Moda",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, data }) => {
    if (slot === "page") return <div className="mm-page"><i className="mm-stars" /><i className="mm-stars mm-stars-2" /><i className="mm-moon" /></div>;
    if (slot === "hero") return (<><Curtain /><Mandap /></>);
    if (slot === "card") return section === "hero" ? null : <DecorBand><Lights /></DecorBand>;
    if (slot === "divider") return <Divider />;
    if (slot === "opener") return <div className="mm-open"><svg viewBox="-12 -12 24 24" className="mm-open-spark" aria-hidden><Spark /></svg><span className="monogram">{monogramOf(data)}</span><Divider /></div>;
    return null;
  },
};

export default template;
