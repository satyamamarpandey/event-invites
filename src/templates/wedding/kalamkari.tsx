import type { TemplateDef } from "../types";
import "./kalamkari.css";

const P = "var(--c-primary)";
const A = "var(--c-accent)";
const O = "var(--c-petal)";

/* hand-blocked border: rows of triangles between ruled lines, on all four sides */
const Border = () => (
  <svg className="km-border" width="100%" height="100%" aria-hidden>
    <defs>
      <pattern id="km-tri" width="16" height="13" patternUnits="userSpaceOnUse">
        <rect width="16" height="13" fill={O} />
        <path d="M0 13 L8 1 L16 13Z" fill={A} />
        <circle cx="0" cy="4" r="1.5" fill={P} /><circle cx="16" cy="4" r="1.5" fill={P} />
      </pattern>
      <pattern id="km-tri-v" width="13" height="16" patternUnits="userSpaceOnUse">
        <rect width="13" height="16" fill={O} />
        <path d="M13 0 L1 8 L13 16Z" fill={A} />
        <circle cx="4" cy="0" r="1.5" fill={P} /><circle cx="4" cy="16" r="1.5" fill={P} />
      </pattern>
    </defs>
    <rect x="13" width="100%" height="13" fill="url(#km-tri)" />
    <rect x="13" y="100%" width="100%" height="13" fill="url(#km-tri)" transform="translate(0 -13)" style={{ transform: "translateY(-13px) scaleY(-1)", transformBox: "fill-box", transformOrigin: "center" }} />
    <rect y="0" width="13" height="100%" fill="url(#km-tri-v)" />
    <rect x="100%" width="13" height="100%" fill="url(#km-tri-v)" style={{ transform: "translateX(-13px) scaleX(-1)", transformBox: "fill-box", transformOrigin: "center" }} />
  </svg>
);

/* a Madhubani flower: ringed petals with hatched hearts */
const Phool = ({ className = "", r = 30 }: { className?: string; r?: number }) => (
  <svg viewBox="-40 -40 80 80" className={className} aria-hidden>
    <circle r={r + 6} fill="none" stroke={P} strokeWidth="1.4" />
    <circle r={r + 3} fill="none" stroke={P} strokeWidth=".8" strokeDasharray="2 3" />
    {Array.from({ length: 10 }).map((_, i) => (
      <g key={i} transform={`rotate(${36 * i})`}>
        <path d={`M0 -8 C9 -14 9 ${-r + 4} 0 ${-r} C-9 ${-r + 4} -9 -14 0 -8Z`} fill={i % 2 ? O : A} stroke={P} strokeWidth="1.3" />
        <path d={`M0 -12 V${-r + 6}`} stroke="var(--c-surface)" strokeWidth="1" />
      </g>
    ))}
    <circle r="8" fill={P} /><circle r="4.5" fill="none" stroke="var(--c-surface)" strokeWidth="1" strokeDasharray="1.5 1.5" />
  </svg>
);

const Fish = ({ flip }: { flip?: boolean }) => (
  <g transform={flip ? "rotate(180)" : undefined} className="km-fish">
    <g transform="translate(0 -30)">
      <path d="M-40 0 Q-6 -24 34 0 Q-6 24 -40 0Z" fill={flip ? A : O} stroke={P} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-30 0 Q-6 -15 22 0 Q-6 15 -30 0Z" fill="var(--c-surface)" stroke={P} strokeWidth="1.1" />
      {[-18, -9, 0, 9].map((x) => <path key={x} d={`M${x} -9 Q${x + 7} 0 ${x} 9`} fill="none" stroke={P} strokeWidth="1" />)}
      <path d="M34 0 L52 -13 Q46 0 52 13Z" fill={flip ? O : A} stroke={P} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-8 -17 Q2 -30 12 -13 M-8 17 Q2 30 12 13" fill="none" stroke={P} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="-30" cy="-2" r="3.4" fill="var(--c-surface)" stroke={P} strokeWidth="1.2" /><circle cx="-30" cy="-2" r="1.3" fill={P} />
    </g>
  </g>
);

const Medallion = () => (
  <svg viewBox="-90 -90 180 180" className="km-medallion" aria-hidden>
    <circle r="86" fill="var(--c-surface)" stroke={P} strokeWidth="2.2" />
    <circle r="80" fill="none" stroke={P} strokeWidth="1" />
    {Array.from({ length: 36 }).map((_, i) => <path key={i} d="M-5.5 -80 L0 -70 L5.5 -80Z" transform={`rotate(${10 * i})`} fill={i % 2 ? A : O} />)}
    <circle r="68" fill="none" stroke={P} strokeWidth="1.4" />
    <g className="km-swim"><Fish /><Fish flip /></g>
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d="M0 -4 C4 -8 4 -13 0 -16 C-4 -13 -4 -8 0 -4Z" transform={`rotate(${45 * i})`} fill={i % 2 ? A : O} stroke={P} strokeWidth=".9" />)}
    <circle r="3.5" fill={P} />
    {[[-62, 0], [62, 0]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.5" fill={P} />)}
  </svg>
);

const Vine = () => (
  <svg viewBox="0 0 240 30" className="km-vine" aria-hidden>
    <path d="M4 15 Q24 3 44 15 T84 15 M156 15 Q176 3 196 15 T236 15" fill="none" stroke={P} strokeWidth="1.6" strokeLinecap="round" />
    {[24, 64, 176, 216].map((x, i) => <path key={x} d="M0 0 C6 -3 10 -9 8 -15 C1 -13 -2 -7 0 0Z" transform={`translate(${x} ${i % 2 ? 20 : 10}) rotate(${i % 2 ? 150 : -20})`} fill={i % 2 ? A : O} stroke={P} strokeWidth="1" />)}
    {[92, 148].map((x) => <circle key={x} cx={x} cy="15" r="2.2" fill={P} />)}
    <g transform="translate(120 15) scale(.36)">
      {Array.from({ length: 8 }).map((_, i) => <path key={i} d="M0 -8 C9 -14 9 -26 0 -32 C-9 -26 -9 -14 0 -8Z" transform={`rotate(${45 * i})`} fill={i % 2 ? O : A} stroke={P} strokeWidth="3" />)}
      <circle r="8" fill={P} />
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "kalamkari",
  name: "Kalamkari",
  occasion: "wedding",
  description: "Hand-painted folk art on tea-dyed cotton: Madhubani fish, block-printed borders in madder, indigo and ochre, opening like a storybook.",
  tags: ["Hindu", "Bengali", "South Indian", "Boho", "Vintage"],
  className: "tpl-kalamkari",
  heroVariant: "split",
  order: 8,
  look: {
    palette: { primary: "#7c2b1c", accent: "#263f6a", background: "#d8c29b", surface: "#f5ead3", text: "#35261c", petal: "#cf8a36" },
    headingFont: "Rozha One",
    bodyFont: "Libre Baskerville",
    scriptFont: "Dancing Script",
    opener: "book",
    effect: "leaves",
    locale: "en-IN",
    logoStyle: "seal",
    logoFont: "Rozha One",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="km-page" />;
    if (slot === "hero") return <Medallion />;
    if (slot === "card") return (<><Border />{section !== "hero" && <><Phool className={`km-phool ${index % 2 ? "km-phool-l" : "km-phool-r"}`} /><Phool className={`km-phool km-phool-b ${index % 2 ? "km-phool-r" : "km-phool-l"}`} r={26} /></>}</>);
    if (slot === "divider") return <Vine />;
    if (slot === "opener") return <div className="km-open"><Phool className="km-open-phool" /></div>;
    return null;
  },
};

export default template;
