import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import "./oh-baby.css";

/* Oh Baby: a gender-neutral boho shower. A painted rainbow, a tiny clothesline and stitched edges. */

const Rainbow = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-110 -100 220 112" className={`ob-rainbow ${className}`} aria-hidden>
    {[["var(--c-primary)", 84], ["var(--c-petal)", 66], ["var(--c-accent)", 48], ["color-mix(in srgb, var(--c-primary) 45%, var(--c-surface))", 30]].map(([c, r], i) => (
      <path key={i} className="ob-arc" style={{ animationDelay: `${i * 0.18}s` }} pathLength={100} d={`M${-(r as number)} 0 A${r} ${r} 0 0 1 ${r} 0`} fill="none" stroke={c as string} strokeWidth="13" strokeLinecap="round" />
    ))}
    {[-1, 1].map((s) => (
      <g key={s} transform={`translate(${s * 84} 0)`}>
        <path d="M-24 8 C -36 8, -36 -8, -24 -8 C -24 -22, -2 -24, 2 -12 C 12 -22, 30 -10, 22 0 C 30 4, 26 8, 18 8Z" fill="var(--c-surface)" stroke="var(--c-text)" strokeWidth="1.3" strokeLinejoin="round" />
      </g>
    ))}
    <path className="ob-sun" d="M0 -2 C -13 -12, -6 -20, 0 -13 C 6 -20, 13 -12, 0 -2Z" fill="var(--c-accent)" />
  </svg>
);

const Line = () => (
  <svg viewBox="0 0 360 86" className="ob-line" aria-hidden>
    <path d="M-4 10 Q180 44 364 10" fill="none" stroke="var(--c-text)" strokeWidth="1.3" opacity=".7" />
    {/* onesie */}
    <g className="ob-peg" style={{ transformOrigin: "86px 24px" }}>
      <g transform="translate(86 26)">
        <path d="M-12 0 L-24 8 L-18 18 L-12 14 V34 Q-6 42 0 36 Q6 42 12 34 V14 L18 18 L24 8 L12 0 Q0 10 -12 0Z" fill="var(--c-petal)" stroke="var(--c-text)" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M0 22 C -7 16, -3 11, 0 15 C 3 11, 7 16, 0 22Z" fill="var(--c-accent)" />
        <rect x="-11" y="-5" width="4" height="10" rx="1.5" fill="var(--c-accent)" /><rect x="7" y="-5" width="4" height="10" rx="1.5" fill="var(--c-accent)" />
      </g>
    </g>
    {/* socks */}
    <g className="ob-peg" style={{ transformOrigin: "158px 34px", animationDelay: "-1.2s" }}>
      {[150, 168].map((x, i) => (
        <g key={x} transform={`translate(${x} 34)`}>
          <path d="M-5 0 H5 V16 Q5 24 -4 24 H-10 Q-14 24 -14 20 Q-14 16 -8 15 Q-5 14 -5 10Z" fill={i ? "var(--c-surface)" : "color-mix(in srgb, var(--c-primary) 40%, var(--c-surface))"} stroke="var(--c-text)" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M-5 5 H5" stroke="var(--c-text)" strokeWidth="1" /><rect x="-2" y="-6" width="4" height="10" rx="1.5" fill="var(--c-accent)" />
        </g>
      ))}
    </g>
    {/* bib */}
    <g className="ob-peg" style={{ transformOrigin: "232px 32px", animationDelay: "-2.1s" }}>
      <g transform="translate(232 32)">
        <path d="M-14 0 Q-16 30 0 32 Q16 30 14 0 Q10 -2 8 2 Q0 12 -8 2 Q-10 -2 -14 0Z" fill="var(--c-surface)" stroke="var(--c-text)" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M0 15 l1.9 3.9 4.3 .6 -3.1 3 .7 4.3 -3.8 -2 -3.8 2 .7 -4.3 -3.1 -3 4.3 -.6Z" fill="var(--c-petal)" />
        <rect x="-12" y="-6" width="4" height="10" rx="1.5" fill="var(--c-accent)" /><rect x="8" y="-6" width="4" height="10" rx="1.5" fill="var(--c-accent)" />
      </g>
    </g>
    {/* hat */}
    <g className="ob-peg" style={{ transformOrigin: "296px 24px", animationDelay: "-.6s" }}>
      <g transform="translate(296 26)">
        <path d="M-14 22 Q-14 0 0 0 Q14 0 14 22Z" fill="color-mix(in srgb, var(--c-accent) 45%, var(--c-surface))" stroke="var(--c-text)" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="-16" y="20" width="32" height="7" rx="3.5" fill="var(--c-surface)" stroke="var(--c-text)" strokeWidth="1.3" />
        <circle cy="-2" r="4.5" fill="var(--c-surface)" stroke="var(--c-text)" strokeWidth="1.3" />
      </g>
    </g>
  </svg>
);

const Hearts = () => (
  <svg viewBox="0 0 220 22" className="ob-hearts" aria-hidden>
    <path d="M6 11 H80 M140 11 H214" stroke="var(--c-primary)" strokeWidth="1.3" strokeDasharray="6 5" strokeLinecap="round" opacity=".7" />
    {[[94, 0.7, "var(--c-petal)"], [110, 1, "var(--c-accent)"], [126, 0.7, "var(--c-petal)"]].map(([x, s, c], i) => (
      <path key={i} transform={`translate(${x} 11) scale(${s})`} d="M0 8 C -12 -1, -6 -9, 0 -3 C 6 -9, 12 -1, 0 8Z" fill={c as string} />
    ))}
  </svg>
);

const template: TemplateDef = {
  id: "oh-baby",
  name: "Oh Baby",
  occasion: "babyshower",
  description: "Sage, clay and oat for a gender-neutral shower: a painted boho rainbow, a swaying clothesline of tiny clothes and stitched edges.",
  tags: ["Boho", "Pastel", "Minimal", "Playful"],
  className: "tpl-oh-baby",
  heroVariant: "arch",
  order: 3,
  look: {
    palette: { primary: "#55705a", accent: "#bf7648", background: "#e6ebd9", surface: "#fffdf6", text: "#46473a", petal: "#f0c49f" },
    headingFont: "Josefin Sans",
    bodyFont: "Lora",
    scriptFont: "Pacifico",
    opener: "box",
    effect: "bubbles",
    logoStyle: "wreath",
    logoFont: "Josefin Sans",
    locale: "en-US",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="ob-page" />;
    if (slot === "hero") return <Rainbow className="ob-rainbow-hero" />;
    if (slot === "card") return section === "hero" ? null : index % 2 ? <DecorBand><Line /></DecorBand> : <div className="ob-dots" />;
    if (slot === "divider") return <Hearts />;
    if (slot === "opener") return <Rainbow className="ob-rainbow-open" />;
    return null;
  },
};

export default template;
