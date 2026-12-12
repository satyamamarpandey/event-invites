import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./black-tie.css";

/* Black Tie: Art Deco in black and champagne. Sunburst fans, stepped corners, chevrons. */

/** Half sunburst. Rays alternate long and short, bounded by concentric arcs. */
const Fan = ({ className = "", rays = 13 }: { className?: string; rays?: number }) => (
  <svg viewBox="-104 -104 208 108" className={`bt-fan ${className}`} aria-hidden>
    <g fill="none" stroke="currentColor">
      <path d="M-100 0 A100 100 0 0 1 100 0" strokeWidth="1.4" />
      <path d="M-92 0 A92 92 0 0 1 92 0" strokeWidth=".6" />
      <path d="M-34 0 A34 34 0 0 1 34 0" strokeWidth="1" />
      <path d="M-22 0 A22 22 0 0 1 22 0" strokeWidth=".6" />
      {Array.from({ length: rays }).map((_, i) => {
        const a = (Math.PI * i) / (rays - 1);
        const c = -Math.cos(a), s = -Math.sin(a);
        const r = i % 2 ? 70 : 92;
        return <line key={i} className={i % 2 ? "bt-ray-s" : "bt-ray"} x1={(c * 34).toFixed(1)} y1={(s * 34).toFixed(1)} x2={(c * r).toFixed(1)} y2={(s * r).toFixed(1)} strokeWidth={i % 2 ? 0.6 : 1.1} />;
      })}
      <path d="M-104 0 H104" strokeWidth="1.4" />
    </g>
    {Array.from({ length: (rays - 1) / 2 }).map((_, i) => {
      const a = (Math.PI * (2 * i + 1)) / (rays - 1);
      return <circle key={i} cx={(-Math.cos(a) * 78).toFixed(1)} cy={(-Math.sin(a) * 78).toFixed(1)} r="1.8" fill="currentColor" />;
    })}
    <path d="M0 -14 L8 0 H-8 Z" fill="currentColor" />
  </svg>
);

/** Stepped deco corner, drawn for top-left. */
const Corner = ({ className }: { className: string }) => (
  <svg viewBox="0 0 70 70" className={`bt-corner ${className}`} aria-hidden>
    <g fill="none" stroke="currentColor">
      <path d="M1 70 V1 H70" strokeWidth="1.4" />
      <path d="M7 58 V7 H58" strokeWidth=".7" />
      <path d="M13 40 V26 H26 V13 H40" strokeWidth="1" />
      <path d="M19 19 L31 31" strokeWidth=".7" />
    </g>
    <path d="M31 27 L35 31 L31 35 L27 31 Z" fill="currentColor" />
  </svg>
);

const Rule = () => (
  <svg viewBox="0 0 220 22" className="bt-rule" aria-hidden>
    <g fill="none" stroke="currentColor">
      <path d="M0 11 H78 M142 11 H220" strokeWidth="1" />
      <path d="M20 7 H70 M150 7 H200 M20 15 H70 M150 15 H200" strokeWidth=".5" />
      <path d="M84 11 L94 3 L104 11 L94 19 Z M116 11 L126 3 L136 11 L126 19 Z" strokeWidth="1" />
      <path d="M99 11 L110 1 L121 11 L110 21 Z" strokeWidth="1.2" />
    </g>
    <path d="M105 11 L110 6 L115 11 L110 16 Z" fill="currentColor" />
  </svg>
);

const Corners = () => (<><Corner className="bt-c1" /><Corner className="bt-c2" /><Corner className="bt-c3" /><Corner className="bt-c4" /></>);

const template: TemplateDef = {
  id: "black-tie",
  name: "Black Tie",
  occasion: "wedding",
  description: "Jet black and champagne gold Art Deco: sunburst fans, stepped corners, shimmering names and a velvet curtain that parts.",
  tags: ["Civil", "Christian", "Luxury", "Dark", "Modern"],
  className: "tpl-black-tie",
  heroVariant: "framed",
  order: 11,
  look: {
    palette: { primary: "#dcc08a", accent: "#b9965a", background: "#08080a", surface: "#131316", text: "#ebe5d6", petal: "#f0dcae" },
    headingFont: "Josefin Sans",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Great Vibes",
    opener: "curtain",
    effect: "sparkles",
    locale: "en-US",
    logoStyle: "deco",
    logoFont: "Josefin Sans",
  },
  Decor: ({ slot, index, data }) => {
    if (slot === "page") return <div className="bt-page" />;
    if (slot === "hero") return (<><Fan className="bt-fan-hero" rays={17} /><Fan className="bt-fan-foot" rays={17} /></>);
    if (slot === "card") return index === 0 ? <Corners /> : (<><Corners /><Fan className="bt-fan-head" /></>);
    if (slot === "divider") return <Rule />;
    if (slot === "opener") return (
      <span className="bt-plaque">
        <Fan className="bt-fan-plaque" rays={9} />
        <span className="monogram">{monogramOf(data)}</span>
        <Rule />
      </span>
    );
    return null;
  },
};

export default template;
