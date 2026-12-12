import type { TemplateDef } from "../types";
import "./the-yes.css";

/* The Yes: garden-party engagement. Eucalyptus wreath, clinking flutes, a ribboned box. */

const Wreath = () => (
  <svg viewBox="-100 -100 200 200" className="ty-wreath" aria-hidden>
    <circle r="70" fill="none" stroke="var(--c-primary)" strokeWidth="1" opacity=".5" />
    {Array.from({ length: 34 }).map((_, i) => {
      const a = (i / 34) * 360;
      const out = i % 2 === 0;
      const big = i % 3 !== 0;
      return (
        <g key={i} transform={`rotate(${a}) translate(0 -70) rotate(${out ? 52 : 128})`}>
          <path d={big ? "M0 0 C 6 -7, 16 -7, 22 0 C 16 7, 6 7, 0 0Z" : "M0 0 C 4 -4.5, 11 -4.5, 15 0 C 11 4.5, 4 4.5, 0 0Z"} fill={i % 4 === 1 ? "color-mix(in srgb, var(--c-primary) 55%, var(--c-surface))" : "var(--c-primary)"} opacity={out ? 0.92 : 0.7} />
          <path d={big ? "M2 0 H19" : "M2 0 H12"} stroke="var(--c-surface)" strokeWidth=".6" opacity=".6" />
        </g>
      );
    })}
    {[20, 75, 140, 200, 255, 320].map((a, i) => (
      <g key={a} transform={`rotate(${a}) translate(0 -${i % 2 ? 84 : 58})`}>
        <circle r="3.4" fill="var(--c-accent)" /><circle cx="6" cy="3" r="2.4" fill="var(--c-petal)" /><circle cx="-4" cy="5" r="2" fill="var(--c-accent)" opacity=".7" />
      </g>
    ))}
  </svg>
);

const Flutes = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-50 -62 100 96" className={`ty-flutes ${className}`} aria-hidden>
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${s * 15} 0) rotate(${s * -15})`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-6.2 -22 Q-5 -4 0 0 Q5 -4 6.2 -22Z" fill="var(--c-petal)" stroke="none" opacity=".85" />
        <path d="M-7 -36 H7 Q7.5 -6 0 0 Q-7.5 -6 -7 -36Z M0 0 V24 M-8 25 H8" />
      </g>
    ))}
    {[[-3, -44, 2.2, 0], [4, -52, 1.6, 0.8], [-1, -58, 1.2, 1.5], [9, -42, 1.4, 2.1], [-9, -50, 1.3, 1.1]].map(([x, y, r, d], i) => (
      <circle key={i} className="ty-bubble" style={{ animationDelay: `${d}s` }} cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth=".9" />
    ))}
    <path d="M0 -36 l-5 -7 M0 -36 l5 -7 M0 -37 v-8" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" opacity=".7" />
  </svg>
);

const Sprig = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 150" className={`ty-sprig ${className}`} aria-hidden>
    <path d="M6 146 C 30 110, 60 60, 112 8" fill="none" stroke="var(--c-primary)" strokeWidth="1.2" />
    {Array.from({ length: 9 }).map((_, i) => {
      const t = (i + 1) / 10;
      const x = 6 + 106 * t ** 1.15, y = 146 - 138 * t ** 0.9;
      const side = i % 2 ? 1 : -1;
      const sc = 1.15 - t * 0.5;
      return <path key={i} transform={`translate(${x} ${y}) rotate(${-52 + side * 58}) scale(${sc})`} d="M0 0 C 7 -8, 19 -8, 26 0 C 19 8, 7 8, 0 0Z" fill={i % 3 === 0 ? "color-mix(in srgb, var(--c-primary) 50%, var(--c-surface))" : "var(--c-primary)"} opacity=".8" />;
    })}
    <circle cx="112" cy="8" r="3" fill="var(--c-accent)" /><circle cx="104" cy="4" r="2.2" fill="var(--c-petal)" />
  </svg>
);

const HeartRule = () => (
  <svg viewBox="0 0 220 22" className="ty-rule" aria-hidden>
    <path d="M10 11 C 40 3, 60 19, 92 11 M128 11 C 160 3, 180 19, 210 11" fill="none" stroke="var(--c-primary)" strokeWidth="1" opacity=".7" />
    <path d="M110 19 C 96 9, 102 1, 110 7 C 118 1, 124 9, 110 19Z" fill="var(--c-accent)" />
    <path d="M92 11 q4 -6 9 -2 M128 11 q-4 -6 -9 -2" fill="none" stroke="var(--c-primary)" strokeWidth="1" opacity=".7" />
  </svg>
);

const template: TemplateDef = {
  id: "the-yes",
  name: "The Yes",
  occasion: "engagement",
  description: "Sage, cream and rosy terracotta: a hand-drawn eucalyptus wreath, clinking champagne flutes and a ribboned box to unwrap.",
  tags: ["Floral", "Boho", "Pastel", "Christian", "Civil"],
  className: "tpl-the-yes",
  heroVariant: "stacked",
  order: 3,
  look: {
    palette: { primary: "#3f5a47", accent: "#b96a5b", background: "#e3eadc", surface: "#fdfbf5", text: "#3b473e", petal: "#eaa79d" },
    headingFont: "Playfair Display",
    bodyFont: "Josefin Sans",
    scriptFont: "Allura",
    opener: "box",
    effect: "hearts",
    logoStyle: "minimal",
    logoFont: "Playfair Display",
    locale: "en-US",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="ty-page" />;
    if (slot === "hero") return <Wreath />;
    if (slot === "card") {
      if (section === "hero") return (<><Sprig className="ty-bl" /><Sprig className="ty-br" /></>);
      if (section === "closing") return <Flutes className="ty-flutes-close" />;
      return <Sprig className={index % 2 ? "ty-tr" : "ty-tl"} />;
    }
    if (slot === "divider") return <HeartRule />;
    if (slot === "opener") return <Flutes className="ty-flutes-open" />;
    return null;
  },
};

export default template;
