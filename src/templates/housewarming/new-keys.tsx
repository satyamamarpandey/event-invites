import type { TemplateDef } from "../types";
import "./new-keys.css";

/* A brass door key on a ribbon, with a luggage-style tag */
const Key = () => (
  <svg viewBox="0 0 90 150" className="nk-key" aria-hidden>
    <path d="M45 0 V26" stroke="var(--c-accent)" strokeWidth="1.4" />
    <g fill="none" stroke="var(--c-primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="45" cy="46" r="19" />
      <circle cx="45" cy="46" r="11" strokeWidth="1.2" />
      <path d="M45 65 V128 M45 104 H59 V112 M45 118 H55 V128 H45" />
      <path d="M41 70 H49" />
    </g>
    <circle cx="45" cy="46" r="4" fill="var(--c-accent)" />
    <g className="nk-tag">
      <path d="M45 27 Q 62 30 70 44" fill="none" stroke="var(--c-accent)" strokeWidth="1" />
      <path d="M62 44 H80 L84 50 V74 H58 V50 Z" fill="var(--c-accent)" />
      <circle cx="71" cy="50" r="2" fill="var(--c-surface)" />
      <path d="M71 59 l-7 6 h3 v5 h8 v-5 h3 Z" fill="var(--c-surface)" />
    </g>
  </svg>
);

/* A quiet street of line-drawn houses; one door is ours */
const Street = () => (
  <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice" className="nk-street" aria-hidden>
    <circle cx="262" cy="64" r="44" fill="var(--c-accent)" opacity=".16" />
    <g fill="none" stroke="var(--c-primary)" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 110 H360" />
      <path d="M18 110 V62 L48 40 L78 62 V110" opacity=".55" />
      <path d="M36 110 V84 H60 V110 M40 70 H56" opacity=".55" />
      <path d="M78 110 V52 H128 V110 M88 64 H100 V78 H88 Z M106 64 H118 V78 H106 Z M88 88 H100 V102 H88 Z" opacity=".55" />
      <path d="M128 110 V58 L172 26 L216 58 V110" strokeWidth="1.8" />
      <path d="M120 64 L172 26 L224 64" strokeWidth="1.8" />
      <path d="M192 40 V24 H202 V48" strokeWidth="1.8" />
      <path d="M140 70 H156 V86 H140 Z M148 70 V86 M140 78 H156 M166 44 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0" />
      <path d="M216 110 V70 H262 V110 M226 80 H238 V94 H226 Z M244 80 H252 V110" opacity=".55" />
      <path d="M262 110 V56 L290 38 L318 56 V110 M280 110 V86 H300 V110 M282 66 H298" opacity=".55" />
      <path d="M334 110 V84 M334 84 c-12 -4 -12 -26 0 -34 c12 8 12 30 0 34" opacity=".7" />
    </g>
    <path d="M178 110 V78 a10 10 0 0 1 20 0 V110 Z" fill="var(--c-accent)" />
    <circle cx="193" cy="96" r="1.5" fill="var(--c-surface)" />
    <rect className="nk-window" x="140" y="70" width="16" height="16" fill="var(--c-petal)" />
    <g className="nk-smoke" fill="none" stroke="var(--c-primary)" strokeWidth="1" strokeLinecap="round" opacity=".5">
      <path d="M197 20 q-5 -5 0 -9 q5 -4 0 -9" />
    </g>
  </svg>
);

const Sprig = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 120 160" className={`nk-sprig ${className}`} aria-hidden>
    <path d="M8 158 C 26 112, 58 62, 112 10" fill="none" stroke="var(--nk-sage)" strokeWidth="1.5" strokeLinecap="round" />
    <g fill="var(--nk-sage)">
      {[[18, 134, -112], [27, 116, -8], [38, 98, -108], [50, 80, -4], [63, 63, -104], [77, 46, 0], [92, 30, -98], [110, 12, -44]].map(([x, y, a], i) => (
        <path key={i} d="M0 0 C 7 -9, 22 -9, 30 0 C 22 8, 7 8, 0 0 Z" transform={`translate(${x} ${y}) rotate(${a}) scale(${1.05 - i * 0.06})`} opacity={i % 2 ? 0.95 : 0.6} />
      ))}
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "new-keys",
  name: "New Keys",
  occasion: "housewarming",
  description: "Modern and architectural: a line-drawn street with one terracotta door, a brass key on a ribbon, sage sprigs and plenty of white space.",
  tags: ["Modern", "Minimal"],
  className: "tpl-new-keys",
  heroVariant: "split",
  order: 2,
  look: {
    palette: { primary: "#2c4638", accent: "#c0633c", background: "#e6e9de", surface: "#fbfaf5", text: "#2b322d", petal: "#e9b872" },
    headingFont: "Tenor Sans",
    bodyFont: "Jost",
    scriptFont: "Sacramento",
    opener: "envelope",
    effect: "leaves",
    locale: "en-US",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="nk-page"><i /><i /></div>;
    if (slot === "opener") return <Key />;
    if (slot === "hero") return (<><Key /><Street /></>);
    if (slot === "card") {
      if (section === "hero") return <div className="nk-rule" />;
      if (section === "closing") return (<><div className="nk-rule" /><Street /></>);
      return (<><div className="nk-rule" /><Sprig className={index % 2 ? "nk-sprig-r" : "nk-sprig-l"} /></>);
    }
    if (slot === "divider") return (
      <svg viewBox="0 0 200 24" className="orn-divider nk-div" aria-hidden>
        <path d="M20 16 H84 M116 16 H180" stroke="var(--c-accent)" strokeWidth="1" />
        <path d="M90 20 V11 L100 3 L110 11 V20 Z" fill="none" stroke="var(--c-primary)" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M97 20 v-6 h6 v6" fill="var(--c-accent)" />
      </svg>
    );
    return null;
  },
};

export default template;
