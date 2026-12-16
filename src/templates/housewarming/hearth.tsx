import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import "./hearth.css";

/* Festoon lights on a drooping wire */
const Lights = ({ flip = false }: { flip?: boolean }) => {
  const pts: [number, number][] = [];
  [[0, 8, 100, 62, 200, 16], [200, 16, 285, 50, 360, 6]].forEach(([x0, y0, x1, y1, x2, y2], k) => {
    (k ? [0.2, 0.5, 0.8] : [0.1, 0.3, 0.5, 0.7, 0.9]).forEach((t) => pts.push([(1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2]));
  });
  return (
    <svg viewBox="0 0 360 70" preserveAspectRatio="xMidYMin slice" className={`ht-lights ${flip ? "ht-lights-flip" : ""}`} aria-hidden>
      <path d="M0 8 Q 100 62 200 16 Q 285 50 360 6" fill="none" stroke="var(--ht-wire)" strokeWidth="1.2" />
      {pts.map(([x, y], i) => (
        <g key={i} transform={`translate(${x.toFixed(1)} ${(y + 2).toFixed(1)})`} className="ht-bulb" style={{ animationDelay: `${(i * 0.53) % 3}s` }}>
          <circle r="13" cy="9" fill="var(--c-petal)" opacity=".2" />
          <rect x="-2.5" y="-2" width="5" height="5" rx="1" fill="var(--ht-wire)" />
          <path d="M0 3 C 6 6, 6 15, 0 17 C -6 15, -6 6, 0 3 Z" fill="var(--c-petal)" />
        </g>
      ))}
    </svg>
  );
};

/* A cottage at dusk: lit windows, chimney smoke, pines and a low moon */
const Cottage = () => (
  <svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice" className="ht-cottage" aria-hidden>
    <circle cx="286" cy="42" r="20" fill="var(--c-primary)" opacity=".85" />
    <circle cx="278" cy="38" r="20" fill="var(--c-surface)" />
    {[[40, 30], [96, 14], [150, 44], [214, 18], [330, 84], [22, 86]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="1.3" fill="var(--c-primary)" className="ht-star" style={{ animationDelay: `${i * 0.6}s` }} />
    ))}
    <path d="M0 150 Q 90 118 180 140 T 360 128 V170 H0 Z" fill="var(--ht-hill)" />
    <g fill="var(--ht-pine)">
      <path d="M48 146 l14 -30 l-7 0 l11 -24 l-6 0 l8 -20 l8 20 l-6 0 l11 24 l-7 0 l14 30 Z" />
      <path d="M292 140 l11 -24 l-6 0 l9 -20 l-5 0 l7 -16 l7 16 l-5 0 l9 20 l-6 0 l11 24 Z" />
      <path d="M322 144 l8 -18 l-4 0 l6 -14 l6 14 l-4 0 l8 18 Z" opacity=".8" />
    </g>
    <g className="ht-smoke" fill="none" stroke="var(--c-text)" strokeWidth="2.4" strokeLinecap="round">
      <path d="M214 64 q-8 -8 0 -16 q8 -8 0 -16" />
      <path d="M218 58 q8 -10 2 -20" opacity=".6" />
    </g>
    <path d="M206 100 V66 H224 V100" fill="var(--ht-wall)" />
    <path d="M203 66 H227 V61 H203 Z" fill="var(--ht-roof)" />
    <path d="M118 146 V98 H242 V146 Z" fill="var(--ht-wall)" />
    <path d="M106 102 L180 54 L254 102 L244 106 L180 66 L116 106 Z" fill="var(--ht-roof)" />
    <path d="M118 100 L180 62 L242 100 Z" fill="var(--ht-wall)" />
    <g className="ht-win" fill="var(--c-petal)">
      <rect x="132" y="112" width="26" height="22" rx="2" />
      <rect x="202" y="112" width="26" height="22" rx="2" />
      <circle cx="180" cy="84" r="7" />
    </g>
    <g stroke="var(--ht-wall)" strokeWidth="1.6">
      <path d="M145 112 V134 M132 123 H158 M215 112 V134 M202 123 H228 M180 77 V91 M173 84 H187" />
    </g>
    <path d="M170 146 V122 a10 10 0 0 1 20 0 V146 Z" fill="var(--c-accent)" />
    <circle cx="186" cy="134" r="1.4" fill="var(--c-surface)" />
    <path d="M166 146 H194 L204 160 H156 Z" fill="var(--c-petal)" opacity=".22" />
    <ellipse cx="145" cy="134" rx="30" ry="22" fill="var(--c-petal)" opacity=".1" />
    <ellipse cx="215" cy="134" rx="30" ry="22" fill="var(--c-petal)" opacity=".1" />
  </svg>
);

const Wreath = () => (
  <svg viewBox="-60 -60 120 120" className="ht-wreath" aria-hidden>
    {Array.from({ length: 20 }).map((_, i) => (
      <ellipse key={i} cx="0" cy="-46" rx="5" ry="11" transform={`rotate(${18 * i}) rotate(${i % 2 ? 34 : -34} 0 -46)`} fill="var(--ht-pine)" opacity={i % 2 ? 1 : 0.75} />
    ))}
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy="-46" r="3" fill="var(--c-accent)" transform={`rotate(${a + 20})`} />)}
  </svg>
);

const template: TemplateDef = {
  id: "hearth",
  name: "Hearth & Home",
  occasion: "housewarming",
  description: "A cosy evening invite: festoon lights that twinkle, a cottage with glowing windows and curling chimney smoke, and fireflies in the dusk.",
  tags: ["Dark", "Vintage", "Playful"],
  className: "tpl-hearth",
  heroVariant: "framed",
  order: 3,
  badge: "New",
  look: {
    palette: { primary: "#f4d7a1", accent: "#e2925a", background: "#221913", surface: "#33261d", text: "#f1e4d0", petal: "#ffc66d" },
    headingFont: "Lora",
    bodyFont: "EB Garamond",
    scriptFont: "Dancing Script",
    opener: "fade",
    effect: "fireflies",
    locale: "en-GB",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return <div className="ht-page" />;
    if (slot === "opener") return (
      <div className="ht-open">
        <Lights />
        <Cottage />
        <span className="ht-open-eyebrow">{data.hero.eyebrow || "Housewarming"}</span>
        <span className="ht-open-name">{data.name1}</span>
      </div>
    );
    if (slot === "hero") return <Cottage />;
    if (slot === "card") {
      if (section === "closing") return (<><DecorBand><Lights /></DecorBand><Wreath /></>);
      return <DecorBand><Lights flip={index % 2 === 1} /></DecorBand>;
    }
    if (slot === "divider") return (
      <svg viewBox="0 0 200 20" className="orn-divider ht-div" aria-hidden>
        <path d="M10 10 H78 M122 10 H190" stroke="var(--c-accent)" strokeWidth="1" strokeDasharray="1 5" strokeLinecap="round" />
        <path d="M100 16 c-12 -8 -9 -15 -4 -15 c2 0 4 2 4 3 c0 -1 2 -3 4 -3 c5 0 8 7 -4 15 Z" fill="var(--c-accent)" />
        <circle cx="84" cy="10" r="1.8" fill="var(--c-petal)" /><circle cx="116" cy="10" r="1.8" fill="var(--c-petal)" />
      </svg>
    );
    return null;
  },
};

export default template;
