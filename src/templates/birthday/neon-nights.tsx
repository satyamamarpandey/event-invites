import type { TemplateDef } from "../types";
import "./neon-nights.css";

/* Neon Nights: a late-night party. Disco ball, glowing tube signs, a synth horizon and a live equaliser. */

const Disco = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-110 -70 220 190" className={`nn-disco ${className}`} aria-hidden>
    <g className="nn-beams">
      {[-62, -34, -8, 20, 46, 70].map((a, i) => (
        <path key={a} d="M0 52 L-9 190 L9 190Z" transform={`rotate(${a} 0 52)`} fill={i % 2 ? "var(--c-accent)" : "var(--c-primary)"} opacity=".16" />
      ))}
    </g>
    <line x1="0" y1="-70" x2="0" y2="6" stroke="var(--c-text)" strokeWidth="1.2" opacity=".6" />
    <clipPath id="nn-ball"><circle cx="0" cy="52" r="44" /></clipPath>
    <circle cx="0" cy="52" r="44" fill="color-mix(in srgb, var(--c-petal) 35%, var(--c-surface))" />
    <g clipPath="url(#nn-ball)">
      {Array.from({ length: 7 }).map((_, r) =>
        Array.from({ length: 9 }).map((_, c) => {
          const k = (r * 3 + c * 5) % 7;
          return <rect key={`${r}-${c}`} className={k < 2 ? "nn-tile" : undefined} style={k < 2 ? { animationDelay: `${(r + c) * 0.23}s` } : undefined} x={-49.5 + c * 11} y={8 + r * 12.6} width="10" height="11.6" rx="1" fill={k === 0 ? "var(--c-text)" : k === 1 ? "var(--c-accent)" : k < 4 ? "var(--c-primary)" : "var(--c-petal)"} opacity={k < 2 ? 0.95 : 0.28 + k * 0.07} />;
        }),
      )}
      <circle cx="-16" cy="34" r="30" fill="#fff" opacity=".14" />
      <circle cx="0" cy="52" r="44" fill="none" stroke="#000" strokeWidth="16" opacity=".25" />
    </g>
    <circle cx="0" cy="52" r="44" fill="none" stroke="var(--c-text)" strokeWidth="1" opacity=".7" />
    <rect x="-7" y="2" width="14" height="7" rx="2" fill="var(--c-text)" opacity=".8" />
    {[[-70, 20, 7, 0], [72, 40, 5, 0.9], [-58, 86, 4, 1.6], [60, 96, 6, 0.4]].map(([x, y, s, d], i) => (
      <path key={i} className="nn-star" style={{ animationDelay: `${d}s` }} d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`} fill={i % 2 ? "var(--c-accent)" : "var(--c-primary)"} />
    ))}
  </svg>
);

const Eq = () => (
  <div className="nn-eq" aria-hidden>
    {Array.from({ length: 28 }).map((_, i) => <i key={i} style={{ animationDelay: `-${((i * 7) % 11) * 0.13}s`, animationDuration: `${0.7 + ((i * 5) % 7) * 0.12}s` }} />)}
  </div>
);

const Tube = () => (
  <svg viewBox="0 0 220 20" className="nn-rule" aria-hidden>
    <path d="M4 10 H84" stroke="var(--c-primary)" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M136 10 H216" stroke="var(--c-accent)" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M110 2 l2.6 5.4 5.9 .8 -4.3 4.1 1.1 5.9 -5.3 -2.9 -5.3 2.9 1.1 -5.9 -4.3 -4.1 5.9 -.8Z" fill="none" stroke="var(--c-text)" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const template: TemplateDef = {
  id: "neon-nights",
  name: "Neon Nights",
  occasion: "birthday",
  description: "Hot pink and electric cyan on midnight: a glittering disco ball, flickering neon-tube names, a synth-grid horizon and a live equaliser.",
  tags: ["Dark", "Modern", "Playful"],
  className: "tpl-neon-nights",
  heroVariant: "stacked",
  order: 3,
  look: {
    palette: { primary: "#ff4fa3", accent: "#3fe3ea", background: "#0a0919", surface: "#14122c", text: "#efeaff", petal: "#a97bff" },
    headingFont: "Montserrat",
    bodyFont: "Poppins",
    scriptFont: "Sacramento",
    opener: "curtain",
    effect: "confetti",
    logoStyle: "minimal",
    logoFont: "Montserrat",
    locale: "en-US",
  },
  Decor: ({ slot, section }) => {
    if (slot === "page") return <div className="nn-page"><div className="nn-grid" /></div>;
    if (slot === "hero") return <Disco className="nn-disco-hero" />;
    if (slot === "card") return section === "hero" || section === "closing" ? <Eq /> : <div className="nn-edge" />;
    if (slot === "divider") return <Tube />;
    if (slot === "opener") return <Disco className="nn-disco-open" />;
    return null;
  },
};

export default template;
