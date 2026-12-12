import type { TemplateDef } from "../types";
import "./cloud-nine.css";

/* Cloud Nine: a dreamy baby shower. A sleeping moon, a star mobile and drifting clouds. */

const Star = ({ x, y, s, c }: { x: number; y: number; s: number; c: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -10 L2.9 -3.6 L9.8 -2.9 L4.6 1.8 L6 8.6 L0 5.2 L-6 8.6 L-4.6 1.8 L-9.8 -2.9 L-2.9 -3.6Z" fill={c} stroke={c} strokeWidth="3" strokeLinejoin="round" />
);

const Mobile = () => (
  <svg viewBox="0 0 360 110" className="cn-mobile" aria-hidden>
    {[[28, 54, 1, "var(--c-petal)"], [78, 30, 0.7, "var(--c-accent)"], [122, 16, 0.55, "var(--c-petal)"], [238, 16, 0.55, "var(--c-accent)"], [282, 30, 0.7, "var(--c-petal)"], [332, 54, 1, "var(--c-accent)"]].map(([x, len, s, c], i) => (
      <g key={i} className="cn-hang" style={{ transformOrigin: `${x}px 0`, animationDelay: `${i * -0.7}s` }}>
        <line x1={x as number} y1="0" x2={x as number} y2={len as number} stroke="var(--c-primary)" strokeWidth="1" opacity=".5" strokeDasharray="2 3" />
        <Star x={x as number} y={(len as number) + 10} s={s as number} c={c as string} />
      </g>
    ))}
  </svg>
);

const Cloud = ({ className, fill = "var(--c-surface)" }: { className: string; fill?: string }) => (
  <svg viewBox="0 0 140 70" className={`cn-cloud ${className}`} aria-hidden>
    <path d="M26 62 C 8 62, 2 44, 16 36 C 12 20, 34 10, 46 22 C 54 4, 86 4, 92 24 C 110 14, 130 30, 122 44 C 136 50, 130 62, 116 62Z" fill={fill} stroke="var(--c-primary)" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const Moon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-80 -70 160 140" className={`cn-moon ${className}`} aria-hidden>
    <circle className="cn-halo" r="62" cx="2" cy="-8" fill="var(--c-petal)" opacity=".22" />
    <g className="cn-rock">
      <path d="M14 -56 C -24 -56, -48 -28, -44 4 C -40 34, -12 50, 16 44 C -2 34, -10 14, -6 -8 C -3 -28, 6 -46, 14 -56Z" fill="var(--c-petal)" stroke="var(--c-primary)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M-30 -8 q5 5 10 0" fill="none" stroke="var(--c-primary)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="-27" cy="6" r="5" fill="var(--c-accent)" opacity=".55" />
      <path d="M-20 14 q4 3 7 -1" fill="none" stroke="var(--c-primary)" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M14 -56 C 20 -66, 32 -66, 34 -58 C 28 -60, 22 -58, 14 -56Z" fill="var(--c-accent)" stroke="var(--c-primary)" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="36" cy="-58" r="4" fill="var(--c-surface)" stroke="var(--c-primary)" strokeWidth="1.3" />
    </g>
    <g className="cn-zzz" fill="var(--c-primary)" fontFamily="var(--f-heading)" fontWeight="700">
      <text x="26" y="-14" fontSize="13">z</text><text x="38" y="-28" fontSize="17">z</text><text x="54" y="-44" fontSize="21">z</text>
    </g>
    <path d="M-50 60 C -66 60, -70 44, -58 38 C -60 24, -40 18, -32 28 C -24 14, 4 14, 10 30 C 24 22, 42 34, 36 46 C 48 50, 44 60, 32 60Z" fill="var(--c-surface)" stroke="var(--c-primary)" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const Stars = () => (
  <svg viewBox="0 0 220 26" className="cn-stars" aria-hidden>
    <path d="M8 16 Q60 2 92 14 M128 14 Q160 2 212 16" fill="none" stroke="var(--c-primary)" strokeWidth="1.2" strokeDasharray="1 5" strokeLinecap="round" opacity=".7" />
    <Star x={110} y={13} s={0.8} c="var(--c-petal)" /><Star x={92} y={15} s={0.42} c="var(--c-accent)" /><Star x={128} y={15} s={0.42} c="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "cloud-nine",
  name: "Cloud Nine",
  occasion: "babyshower",
  description: "Baby blue, soft pink and buttery stars: a sleeping moon on a cloud, a swaying star mobile and clouds that drift by.",
  tags: ["Pastel", "Playful", "Modern", "Christian", "Civil"],
  className: "tpl-cloud-nine",
  heroVariant: "classic",
  order: 2,
  look: {
    palette: { primary: "#4a5f9e", accent: "#d0758f", background: "#d7e5f6", surface: "#ffffff", text: "#434d68", petal: "#f8d568" },
    headingFont: "Baloo 2",
    bodyFont: "Poppins",
    scriptFont: "Sacramento",
    opener: "fade",
    effect: "stars",
    logoStyle: "ring",
    logoFont: "Baloo 2",
    locale: "en-US",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return (<div className="cn-page"><Cloud className="cn-c1" /><Cloud className="cn-c2" /><Cloud className="cn-c3" /></div>);
    if (slot === "hero") return (<><Mobile /><Moon className="cn-moon-hero" /></>);
    if (slot === "card") return section === "hero" ? <div className="cn-puffs" /> : (<><Cloud className={index % 2 ? "cn-cc cn-cc-r" : "cn-cc cn-cc-l"} fill="var(--c-bg)" /><div className="cn-puffs" /></>);
    if (slot === "divider") return <Stars />;
    if (slot === "opener") return <Moon className="cn-moon-open" />;
    return null;
  },
};

export default template;
