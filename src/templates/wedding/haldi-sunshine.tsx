import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import "./haldi-sunshine.css";

const LEAF = "#5f8f3e";

/* genda phool: a pom of layered petals */
const Genda = ({ x = 0, y = 0, r = 9, alt = false }: { x?: number; y?: number; r?: number; alt?: boolean }) => {
  const a = alt ? "var(--c-accent)" : "var(--c-petal)";
  const b = alt ? "var(--c-petal)" : "var(--c-accent)";
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r * 0.8} fill="color-mix(in srgb, var(--c-primary) 70%, var(--c-petal))" />
      {Array.from({ length: 11 }).map((_, i) => <circle key={i} cx={r * 0.72 * Math.cos((i * 6.283) / 11)} cy={r * 0.72 * Math.sin((i * 6.283) / 11)} r={r * 0.34} fill={a} />)}
      {Array.from({ length: 8 }).map((_, i) => <circle key={`m${i}`} cx={r * 0.4 * Math.cos((i * 6.283) / 8 + 0.4)} cy={r * 0.4 * Math.sin((i * 6.283) / 8 + 0.4)} r={r * 0.3} fill={b} />)}
      <circle r={r * 0.24} fill={a} />
    </g>
  );
};

const Leaf = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 C7 8 8 22 0 34 C-8 22 -7 8 0 0Z" fill={LEAF} />
    <path d="M0 2V30" stroke="color-mix(in srgb, var(--c-surface) 60%, transparent)" strokeWidth=".8" />
  </g>
);

/* toran: mango leaves and marigold strings hung across the top of every card */
const Toran = ({ long }: { long?: boolean }) => (
  <svg viewBox={`0 0 300 ${long ? 96 : 66}`} className="hs-toran" aria-hidden>
    <path d="M0 5 Q37 13 75 5 Q112 13 150 5 Q187 13 225 5 Q262 13 300 5" fill="none" stroke="var(--c-primary)" strokeWidth="1.4" />
    {Array.from({ length: 11 }).map((_, i) => {
      const x = 15 + i * 27;
      const y = 7 + 3 * Math.abs(Math.sin((i * Math.PI) / 2.78 + 0.6));
      const edge = long && (i < 2 || i > 8);
      return (
        <g key={i} className="hs-hang" style={{ animationDelay: `${(i % 4) * -0.7}s` }}>
          {i % 2 ? <Leaf x={x} y={y} s={0.95} /> : (
            <>
              <path d={`M${x} ${y}V${y + (edge ? 70 : 34)}`} stroke="var(--c-primary)" strokeWidth=".8" />
              <Genda x={x} y={y + 12} r={8.5} alt={i % 4 === 0} />
              <Genda x={x} y={y + 28} r={7.5} alt={i % 4 !== 0} />
              {(edge || i === 4 || i === 6) && <Genda x={x} y={y + 43} r={6.5} alt={i % 4 === 0} />}
              {edge && <><Genda x={x} y={y + 56} r={6} alt /><Genda x={x} y={y + 68} r={5.5} /><Leaf x={x} y={y + 72} s={0.45} /></>}
            </>
          )}
        </g>
      );
    })}
  </svg>
);

const Sun = () => (
  <div className="hs-sun">
    <svg viewBox="-100 -100 200 200" className="hs-rays" aria-hidden>
      {Array.from({ length: 24 }).map((_, i) => <path key={i} d={i % 2 ? "M-3 -62 L0 -84 L3 -62Z" : "M-5 -62 L0 -98 L5 -62Z"} transform={`rotate(${15 * i})`} fill="var(--c-accent)" />)}
      <circle r="58" fill="none" stroke="var(--c-accent)" strokeWidth="1.5" strokeDasharray="1 6" strokeLinecap="round" />
    </svg>
  </div>
);

const Divider = () => (
  <svg viewBox="0 0 200 30" className="hs-divider" aria-hidden>
    <path d="M6 15 Q40 5 74 15 M126 15 Q160 25 194 15" fill="none" stroke="var(--c-accent)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="1 5" />
    <g transform="translate(78 15) rotate(-110) scale(.5)"><Leaf x={0} y={0} /></g>
    <g transform="translate(122 15) rotate(110) scale(.5)"><Leaf x={0} y={0} /></g>
    <Genda x={100} y={15} r={11} /><Genda x={82} y={15} r={5.5} alt /><Genda x={118} y={15} r={5.5} alt />
  </svg>
);

const template: TemplateDef = {
  id: "haldi-sunshine",
  name: "Haldi Sunshine",
  occasion: "wedding",
  description: "Turmeric yellow and marigold orange with swaying genda-phool torans, a spinning sun and a gift box that pops open.",
  tags: ["Hindu", "Playful", "Floral", "Modern"],
  className: "tpl-haldi-sunshine",
  heroVariant: "stacked",
  order: 5,
  look: {
    palette: { primary: "#b23a0e", accent: "#e8930c", background: "#fbc634", surface: "#fffaea", text: "#4b2a0c", petal: "#ff8b1f" },
    headingFont: "Yeseva One",
    bodyFont: "Poppins",
    scriptFont: "Sacramento",
    opener: "box",
    effect: "marigold",
    locale: "en-IN",
    logoStyle: "wreath",
    logoFont: "Yeseva One",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="hs-page"><i /></div>;
    if (slot === "hero") return <Sun />;
    if (slot === "card") return (<><div className={`hs-splash hs-splash-${index % 3}`} /><DecorBand><Toran long={section === "hero"} /></DecorBand></>);
    if (slot === "divider") return <Divider />;
    return null;
  },
};

export default template;
