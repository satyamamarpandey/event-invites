import type { TemplateDef } from "../types";
import "./bon-voyage.css";

/* Globe with a dotted flight path and a little plane */
const Globe = () => (
  <svg viewBox="-110 -84 220 160" className="bv-globe" aria-hidden>
    <circle r="58" fill="var(--bv-sea)" stroke="var(--c-primary)" strokeWidth="1.6" />
    <g fill="none" stroke="var(--c-primary)" strokeWidth=".8" opacity=".55">
      <ellipse rx="58" ry="20" /><ellipse rx="58" ry="42" /><ellipse rx="20" ry="58" /><ellipse rx="42" ry="58" /><path d="M-58 0 H58 M0 -58 V58" />
    </g>
    <g fill="var(--c-primary)" opacity=".85">
      <path d="M-40 -28 c 8 -10 22 -12 30 -6 c 4 6 -4 10 -2 18 c 2 8 -8 16 -16 12 c -8 -2 -16 -12 -12 -24 Z" />
      <path d="M8 -36 c 10 -6 24 -2 30 6 c 2 8 -8 8 -12 14 c -6 4 -14 -2 -16 -8 c -4 -4 -6 -8 -2 -12 Z" />
      <path d="M2 10 c 10 -4 22 2 22 12 c 0 12 -10 22 -18 20 c -8 -4 -10 -22 -4 -32 Z" />
    </g>
    <path className="bv-route" d="M-100 30 C -70 -70, 60 -100, 96 -34" fill="none" stroke="var(--c-accent)" strokeWidth="1.8" strokeDasharray="2 7" strokeLinecap="round" />
    <circle cx="-100" cy="30" r="4" fill="var(--c-accent)" /><circle cx="-100" cy="30" r="8" fill="none" stroke="var(--c-accent)" strokeWidth="1" className="bv-ping" />
    <g className="bv-plane" transform="translate(96 -34) rotate(58)">
      <path d="M0 -14 C 3 -10, 3 -4, 3 -2 L16 6 V10 L3 6 V13 L7 17 V19 L0 17 L-7 19 V17 L-3 13 V6 L-16 10 V6 L-3 -2 C -3 -4, -3 -10, 0 -14 Z" fill="var(--c-accent)" stroke="var(--c-surface)" strokeWidth="1" />
    </g>
  </svg>
);

const Stamp = ({ mono }: { mono: string }) => (
  <div className="bv-stamp"><span>{mono}</span><i>AIR MAIL</i></div>
);

const Postmark = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 150 60" className={`bv-postmark ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-primary)" strokeWidth="1.3">
      <circle cx="30" cy="30" r="26" /><circle cx="30" cy="30" r="18" strokeDasharray="2 3" />
      {[16, 24, 32, 40, 48].map((y) => <path key={y} d={`M62 ${y} q 11 -6 22 0 t 22 0 t 22 0 t 22 0`} />)}
    </g>
    <path d="M30 20 l3 7 l7.5 .5 l-5.8 4.8 l2 7.2 l-6.7 -4 l-6.7 4 l2 -7.2 l-5.8 -4.8 l7.5 -.5 Z" fill="var(--c-primary)" />
  </svg>
);

const Cloud = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 50" className={`bv-cloud ${className}`} aria-hidden>
    <path d="M20 44 a16 16 0 0 1 4 -31 a22 22 0 0 1 42 -2 a18 18 0 0 1 30 12 a11 11 0 0 1 2 21 Z" fill="var(--c-surface)" />
  </svg>
);

const template: TemplateDef = {
  id: "bon-voyage",
  name: "Bon Voyage",
  occasion: "farewell",
  description: "For send-offs and new adventures: airmail stripes, a postage stamp with their initial, a globe with a plane tracing its route, and a boarding-pass date.",
  tags: ["Vintage", "Modern", "Playful"],
  className: "tpl-bon-voyage",
  heroVariant: "split",
  order: 3,
  look: {
    palette: { primary: "#12485a", accent: "#d64b2a", background: "#cfe3e6", surface: "#fffdf6", text: "#21343a", petal: "#f3c14b" },
    headingFont: "Marcellus",
    bodyFont: "Jost",
    scriptFont: "Great Vibes",
    opener: "envelope",
    effect: "balloons",
    locale: "en-GB",
    logoStyle: "seal",
  },
  Decor: ({ slot, index, section, data }) => {
    const mono = (data.monogram || data.name1 || "").trim().replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, "").charAt(0);
    if (slot === "page") return <div className="bv-page"><Cloud className="bv-cloud-1" /><Cloud className="bv-cloud-2" /><Cloud className="bv-cloud-3" /></div>;
    if (slot === "opener") return <div className="bv-open"><Stamp mono={mono} /><Postmark /></div>;
    if (slot === "hero") return (<><Globe /><Stamp mono={mono} /><Postmark className="bv-postmark-hero" /></>);
    if (slot === "card") return section === "hero" ? <div className="bv-stripe" /> : <><div className="bv-stripe" /><Postmark className={`bv-postmark-bg bv-pm-${index % 2}`} /></>;
    if (slot === "divider") return (
      <svg viewBox="-100 -12 200 24" className="orn-divider bv-div" aria-hidden>
        <path d="M-92 0 H-22 M22 0 H92" stroke="var(--c-primary)" strokeWidth="1.2" strokeDasharray="2 6" strokeLinecap="round" />
        <path d="M0 -11 C 2 -8, 2 -3, 2 -1 L12 5 V8 L2 5 V10 L5 13 V15 L0 13 L-5 15 V13 L-2 10 V5 L-12 8 V5 L-2 -1 C -2 -3, -2 -8, 0 -11 Z" fill="var(--c-accent)" transform="rotate(90)" />
      </svg>
    );
    return null;
  },
};

export default template;
