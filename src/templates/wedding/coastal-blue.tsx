import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./coastal-blue.css";

/* Coastal Blue: whitewashed walls, Aegean domes, a meander band and a sea that keeps moving. */

const wave = (amp: number, period: number, y: number) => {
  let d = `M0 ${y} Q${period / 4} ${y - amp} ${period / 2} ${y}`;
  for (let x = period; x <= 800; x += period / 2) d += ` T${x} ${y}`;
  return `${d} V60 H0Z`;
};

/** Three drifting wave layers; each svg is twice the card width and loops seamlessly. */
const Sea = ({ className = "" }: { className?: string }) => (
  <div className={`cb-sea ${className}`} aria-hidden>
    <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="cb-w cb-w1"><path d={wave(9, 200, 16)} /></svg>
    <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="cb-w cb-w2"><path d={wave(7, 160, 28)} /></svg>
    <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="cb-w cb-w3"><path d={wave(6, 100, 40)} /></svg>
  </div>
);

/** Cycladic skyline: stepped white houses, a blue dome and a bell arch. */
const Village = () => (
  <svg viewBox="0 0 360 130" className="cb-village" aria-hidden>
    <g className="cb-wall">
      <path d="M0 130 V84 H46 V66 H92 V130Z" />
      <path d="M84 130 V52 H150 V130Z" />
      <path d="M286 130 V70 H330 V88 H360 V130Z" />
      <path d="M216 130 V58 H292 V130Z" />
      <path d="M142 130 V78 H224 V130Z" />
    </g>
    <g className="cb-blue">
      <path d="M150 78 C150 46 216 46 216 78Z" />
      <rect x="181" y="40" width="4" height="10" rx="2" />
      <circle cx="183" cy="38" r="3" />
      <path d="M100 96 a9 9 0 0 1 18 0 V114 H100Z M240 84 a8 8 0 0 1 16 0 V100 H240Z M20 100 h14 v14 h-14Z M300 96 h14 v14 h-14Z M166 98 a8 8 0 0 1 16 0 V130 H166Z" />
      <path d="M264 58 V30 a12 12 0 0 1 24 0 V58 H282 V34 a6 6 0 0 0 -12 0 V58Z" />
    </g>
    <g className="cb-ink">
      <path d="M0 84 H46 V66 H92 M84 52 H150 M216 58 H292 M286 70 H330 V88 H360 M142 78 H224" />
      <circle cx="276" cy="40" r="3" />
    </g>
    <g className="cb-bloom">
      {[[56, 70], [62, 76], [52, 80], [68, 68], [60, 86], [322, 74], [328, 82], [316, 80], [334, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 3.4 : 4.4} />)}
    </g>
  </svg>
);

const Gulls = () => (
  <svg viewBox="0 0 120 50" className="cb-gulls" aria-hidden>
    <path d="M6 24 Q14 14 22 22 Q30 14 38 24 M52 12 Q58 5 64 11 Q70 5 76 12 M88 32 Q93 26 98 31 Q103 26 108 32" />
  </svg>
);

/** Greek key band. */
const Meander = ({ className = "" }: { className?: string }) => (
  <svg className={`cb-meander ${className}`} aria-hidden>
    <defs>
      <pattern id="cb-key" width="24" height="18" patternUnits="userSpaceOnUse">
        <path d="M0 15 H20 V3 H6 V11 H13 V7" fill="none" stroke="var(--c-primary)" strokeWidth="1.6" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#cb-key)" />
  </svg>
);

const Ripple = () => (
  <svg viewBox="0 0 200 22" className="cb-ripple" aria-hidden>
    <path d="M10 8 Q22 0 34 8 T58 8 T82 8 M118 8 Q130 0 142 8 T166 8 T190 8 M34 16 Q46 8 58 16 T82 16 M118 16 Q130 8 142 16 T166 16" />
    <path className="cb-star" d="M100 2 L102.6 8.4 L109 11 L102.6 13.6 L100 20 L97.4 13.6 L91 11 L97.4 8.4Z" />
  </svg>
);

const template: TemplateDef = {
  id: "coastal-blue",
  name: "Coastal Blue",
  occasion: "wedding",
  description: "Whitewash and Aegean blue: a domed island skyline, Greek key bands and a rolling sea at the foot of every card.",
  tags: ["Christian", "Civil", "Modern", "Minimal"],
  className: "tpl-coastal-blue",
  heroVariant: "arch",
  order: 14,
  look: {
    palette: { primary: "#17468a", accent: "#2f74ad", background: "#dbe8f3", surface: "#ffffff", text: "#22364c", petal: "#a9d0ea" },
    headingFont: "Italiana",
    bodyFont: "Tenor Sans",
    scriptFont: "Allura",
    opener: "fade",
    effect: "bubbles",
    locale: "en-AU",
    logoStyle: "ring",
  },
  Decor: ({ slot, index, data }) => {
    if (slot === "page") return <div className="cb-page"><i className="cb-sun" /></div>;
    if (slot === "hero") return (<><i className="cb-arch" /><Gulls /><Village /><Sea className="cb-sea-hero" /></>);
    if (slot === "card") return index === 0 ? null : (<><Meander /><Sea /></>);
    if (slot === "divider") return <Ripple />;
    if (slot === "opener") return (
      <span className="cb-porthole">
        <Sea />
        <span className="monogram">{monogramOf(data)}</span>
      </span>
    );
    return null;
  },
};

export default template;
