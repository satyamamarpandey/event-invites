import type { TemplateDef } from "../types";
import "./laureate.css";

const Cap = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-56 -30 112 84" className={`lr-cap ${className}`} aria-hidden>
    <path d="M-25 6 V26 Q 0 40 25 26 V6 L0 17 Z" fill="var(--lr-ink-2)" />
    <path d="M-25 22 Q 0 35 25 22" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
    <path d="M0 -20 L52 0 L0 20 L-52 0 Z" fill="var(--c-primary)" />
    <path d="M0 -15 L40 0 L0 15 L-40 0 Z" fill="none" stroke="var(--c-accent)" strokeWidth=".7" opacity=".7" />
    <g className="lr-tassel">
      <path d="M0 0 Q 22 2 36 8 V30" fill="none" stroke="var(--c-accent)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="36" cy="31" r="3" fill="var(--c-accent)" />
      <path d="M32 33 L31 50 M34.5 34 L34 52 M37.5 34 L38 52 M40 33 L41 50" stroke="var(--c-accent)" strokeWidth="1.5" strokeLinecap="round" />
    </g>
    <circle r="3.4" fill="var(--c-accent)" />
  </svg>
);

/* Laurel wreath, open at the top */
const Laurel = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-80 -80 160 160" className={`lr-laurel ${className}`} aria-hidden>
    {[1, -1].map((s) => (
      <g key={s} transform={`scale(${s} 1)`}>
        <path d="M-6 66 A 66 66 0 0 1 -50 -43" fill="none" stroke="var(--c-accent)" strokeWidth="1.3" strokeLinecap="round" />
        {Array.from({ length: 9 }).map((_, i) => {
          const a = ((100 + i * 15) * Math.PI) / 180;
          const x = Math.cos(a) * 66, y = Math.sin(a) * 66, rot = 100 + i * 15;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})`}>
              <path d="M0 0 C 6 -7, 17 -7, 22 -1 C 15 3, 6 4, 0 0 Z" transform="rotate(58)" fill="var(--c-accent)" />
              <path d="M0 0 C 6 -7, 17 -7, 22 -1 C 15 3, 6 4, 0 0 Z" transform="rotate(122) scale(1 -1)" fill="var(--c-accent)" opacity=".72" />
            </g>
          );
        })}
      </g>
    ))}
    <path d="M-10 68 Q 0 62 10 68 Q 0 74 -10 68 Z" fill="var(--c-primary)" />
  </svg>
);

/* Wax-seal style rosette with ribbons */
const Rosette = () => (
  <svg viewBox="-40 -40 80 110" className="lr-rosette" aria-hidden>
    <path d="M-16 18 L-24 64 L-12 54 L-4 66 L2 20 Z M16 18 L24 64 L12 54 L4 66 L-2 20 Z" fill="var(--c-primary)" />
    {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx="0" cy="-27" r="7" fill="var(--c-accent)" transform={`rotate(${22.5 * i})`} />)}
    <circle r="26" fill="var(--c-accent)" /><circle r="20" fill="none" stroke="var(--c-surface)" strokeWidth="1" strokeDasharray="1 3.4" strokeLinecap="round" />
    <path d="M0 -12 L3.5 -4 L12 -3.6 L5.2 1.8 L7.6 10 L0 5.4 L-7.6 10 L-5.2 1.8 L-12 -3.6 L-3.5 -4 Z" fill="var(--c-surface)" />
  </svg>
);

const Flourish = ({ pos }: { pos: string }) => (
  <svg viewBox="0 0 60 60" className={`lr-fl lr-fl-${pos}`} aria-hidden>
    <path d="M2 58 V14 Q 2 2 14 2 H58 M10 58 V22 Q 10 10 22 10 H58" fill="none" stroke="var(--c-accent)" strokeWidth="1" />
    <path d="M22 22 l5 -9 l5 9 l-5 9 Z" fill="var(--c-accent)" transform="rotate(45 27 22)" />
  </svg>
);

const template: TemplateDef = {
  id: "laureate",
  name: "Laureate",
  occasion: "graduation",
  description: "The classic cap and gown: navy and old gold, a laurel wreath around the graduate's initial, a mortarboard with a swinging tassel and a diploma that unrolls.",
  tags: ["Royal", "Vintage", "Luxury"],
  className: "tpl-laureate",
  heroVariant: "classic",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#1b2a4a", accent: "#ad8936", background: "#e6dfcd", surface: "#fbf8ef", text: "#232838", petal: "#d4af37" },
    headingFont: "Libre Baskerville",
    bodyFont: "EB Garamond",
    scriptFont: "Great Vibes",
    opener: "scroll",
    effect: "confetti",
    locale: "en-IN",
  },
  Decor: ({ slot, section, data }) => {
    if (slot === "page") return <div className="lr-page" />;
    if (slot === "opener") return (
      <div className="lr-open">
        <Cap />
        <span className="lr-open-eyebrow">{data.hero.eyebrow || "Graduation"}</span>
        <span className="lr-open-name">{data.name1}</span>
      </div>
    );
    if (slot === "hero") return (<><Laurel /><span className="lr-mono">{(data.monogram || data.name1 || "").trim().charAt(0)}</span><Cap className="lr-cap-hero" /><Rosette /></>);
    if (slot === "card") {
      const fl = <><Flourish pos="tl" /><Flourish pos="tr" /><Flourish pos="bl" /><Flourish pos="br" /></>;
      if (section === "hero") return fl;
      if (section === "closing") return <>{fl}<Laurel className="lr-laurel-bg" /></>;
      return <>{fl}<Cap className="lr-cap-sm" /></>;
    }
    if (slot === "divider") return (
      <svg viewBox="-100 -12 200 24" className="orn-divider lr-div" aria-hidden>
        <path d="M-94 0 H-40 M40 0 H94" stroke="var(--c-accent)" strokeWidth="1" />
        {[1, -1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`} fill="var(--c-accent)">
            {[12, 22, 32].map((x, i) => <path key={x} d="M0 0 C 3 -6, 9 -7, 12 -3 C 8 0, 4 1, 0 0 Z" transform={`translate(${x} ${2 - i}) rotate(${-18 - i * 6})`} />)}
            <path d="M8 4 Q 24 4 40 0" fill="none" stroke="var(--c-accent)" strokeWidth=".8" />
          </g>
        ))}
        <path d="M0 -8 L2.3 -2.6 L8 -2.4 L3.5 1.2 L5 6.6 L0 3.6 L-5 6.6 L-3.5 1.2 L-8 -2.4 L-2.3 -2.6 Z" fill="var(--c-primary)" />
      </svg>
    );
    return null;
  },
};

export default template;
