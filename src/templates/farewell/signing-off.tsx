import type { TemplateDef } from "../types";
import "./signing-off.css";

const Plane = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 150 70" className={`so-plane ${className}`} aria-hidden>
    <path d="M4 60 C 30 66, 44 30, 66 40 C 82 48, 70 62, 60 54 C 52 46, 74 26, 100 26" fill="none" stroke="var(--c-accent)" strokeWidth="1.6" strokeDasharray="2 6" strokeLinecap="round" />
    <g className="so-plane-body">
      <path d="M104 28 L146 6 L128 44 L120 32 Z" fill="var(--c-primary)" />
      <path d="M120 32 L146 6 L122 40 Z" fill="var(--so-ink-2)" />
    </g>
  </svg>
);

const Notes = () => (
  <div className="so-notes">
    <span className="so-note so-note-1">we’ll miss you!</span>
    <span className="so-note so-note-2">thank you<br />for everything</span>
    <span className="so-note so-note-3">good luck ♥</span>
  </div>
);

const Scribble = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 120 40" className={`so-scribble ${className}`} aria-hidden>
    <path d="M6 26 C 14 6, 22 6, 20 22 C 18 34, 30 10, 36 20 C 40 28, 46 12, 52 20 C 56 26, 62 16, 70 20 C 84 26, 96 18, 114 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M18 34 H92" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".6" />
  </svg>
);

const Doodles = ({ v }: { v: number }) => (
  <div className={`so-doodles so-v${v % 2}`}>
    <i className="so-tape so-tape-l" /><i className="so-tape so-tape-r" />
    <svg viewBox="0 0 30 30" className="so-heart" aria-hidden><path d="M15 26 C 2 16, 4 5, 10 5 C 13 5, 15 8, 15 10 C 15 8, 17 5, 20 5 C 26 5, 28 16, 15 26 Z" fill="none" stroke="var(--c-accent)" strokeWidth="2" strokeLinejoin="round" /></svg>
    <svg viewBox="0 0 30 30" className="so-star" aria-hidden><path d="M15 3 L18.5 11.5 L27.5 12 L20.5 17.8 L23 26.5 L15 21.6 L7 26.5 L9.5 17.8 L2.5 12 L11.5 11.5 Z" fill="none" stroke="var(--c-petal)" strokeWidth="2" strokeLinejoin="round" /></svg>
    <Scribble className="so-sign" />
  </div>
);

const template: TemplateDef = {
  id: "signing-off",
  name: "Signed, All of Us",
  occasion: "farewell",
  description: "An office farewell that feels like the card everyone signed: ruled paper, washi tape, sticky notes, doodled hearts and a paper plane on its way.",
  tags: ["Playful", "Modern", "Pastel"],
  className: "tpl-signing-off",
  heroVariant: "classic",
  order: 2,
  badge: "New",
  look: {
    palette: { primary: "#1f3a63", accent: "#e2643c", background: "#dce4ef", surface: "#fdfcf7", text: "#27303f", petal: "#f6c64f" },
    headingFont: "Fredoka",
    bodyFont: "Jost",
    scriptFont: "Dancing Script",
    opener: "box",
    effect: "confetti",
    locale: "en-US",
    logoStyle: "minimal",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="so-page" />;
    if (slot === "hero") return (<><Notes /><Plane className="so-plane-hero" /></>);
    if (slot === "card") return section === "closing" ? <><Doodles v={index} /><Plane className="so-plane-close" /></> : <Doodles v={index} />;
    if (slot === "divider") return <Scribble className="orn-divider so-div" />;
    return null;
  },
};

export default template;
