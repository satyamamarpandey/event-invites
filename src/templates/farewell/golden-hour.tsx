import type { TemplateDef } from "../types";
import "./golden-hour.css";

/* Sun going down over layered hills and still water */
const Sunset = ({ id }: { id: string }) => (
  <svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMax slice" className="gh-sunset" aria-hidden>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--gh-sky-1)" }} />
        <stop offset=".62" style={{ stopColor: "var(--gh-sky-2)" }} />
        <stop offset="1" style={{ stopColor: "var(--c-petal)" }} />
      </linearGradient>
    </defs>
    <rect width="320" height="240" fill={`url(#${id})`} />
    <g className="gh-rays" style={{ transformOrigin: "160px 150px" }}>
      {Array.from({ length: 18 }).map((_, i) => <path key={i} d="M160 150 L150 -60 L170 -60 Z" transform={`rotate(${20 * i} 160 150)`} fill="var(--c-surface)" opacity={i % 2 ? 0.16 : 0.08} />)}
    </g>
    <circle cx="160" cy="150" r="62" fill="var(--c-surface)" opacity=".25" className="gh-pulse" />
    <circle cx="160" cy="150" r="46" fill="var(--c-surface)" opacity=".92" />
    <g className="gh-birds" fill="none" stroke="var(--c-primary)" strokeWidth="1.6" strokeLinecap="round">
      <path d="M78 74 q 6 -7 12 0 q 6 -7 12 0" /><path d="M108 56 q 4 -5 8 0 q 4 -5 8 0" opacity=".8" /><path d="M56 92 q 3.5 -4 7 0 q 3.5 -4 7 0" opacity=".7" />
    </g>
    <path d="M0 158 Q 50 132 104 150 T 210 142 T 320 152 V240 H0 Z" fill="var(--gh-hill-3)" />
    <path d="M0 176 Q 70 150 150 172 T 320 164 V240 H0 Z" fill="var(--gh-hill-2)" />
    <path d="M0 198 Q 90 176 190 196 T 320 190 V240 H0 Z" fill="var(--gh-hill-1)" />
    <g fill="var(--gh-hill-1)">
      <path d="M252 168 c -8 -4 -10 -16 -2 -24 c 4 -12 16 -12 20 0 c 8 8 6 20 -2 24 l -6 0 v 22 h -4 v -22 Z" />
    </g>
    <g stroke="var(--c-surface)" strokeLinecap="round" opacity=".55">
      <path d="M132 206 H188" strokeWidth="2" /><path d="M142 216 H178" strokeWidth="1.6" /><path d="M150 226 H170" strokeWidth="1.2" />
    </g>
  </svg>
);

const Horizon = () => (
  <svg viewBox="0 0 360 70" preserveAspectRatio="none" className="gh-horizon" aria-hidden>
    <circle cx="180" cy="62" r="36" fill="var(--c-petal)" opacity=".4" />
    <path d="M0 40 Q 60 18 130 36 T 260 28 T 360 38 V70 H0 Z" fill="var(--gh-hill-3)" opacity=".5" />
    <path d="M0 54 Q 90 34 190 52 T 360 46 V70 H0 Z" fill="var(--gh-hill-2)" opacity=".5" />
  </svg>
);

const HalfSun = () => (
  <svg viewBox="-60 -44 120 48" className="gh-half" aria-hidden>
    {Array.from({ length: 9 }).map((_, i) => <path key={i} d="M0 -26 V-38" transform={`rotate(${-80 + i * 20})`} stroke="var(--c-accent)" strokeWidth={i % 2 ? 1 : 1.6} strokeLinecap="round" />)}
    <path d="M-18 0 A 18 18 0 0 1 18 0 Z" fill="var(--c-accent)" />
    <path d="M-56 0 H56" stroke="var(--c-accent)" strokeWidth="1" />
  </svg>
);

const template: TemplateDef = {
  id: "golden-hour",
  name: "Golden Hour",
  occasion: "farewell",
  description: "A retirement send-off bathed in sunset: slow-turning rays behind a low sun, hills, drifting birds, and a memory book that opens on tap.",
  tags: ["Vintage", "Pastel", "Luxury"],
  className: "tpl-golden-hour",
  heroVariant: "arch",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#7a3519", accent: "#c9702a", background: "#f1d6b3", surface: "#fff7ea", text: "#3e2b22", petal: "#f4b24a" },
    headingFont: "Cormorant Garamond",
    bodyFont: "Lora",
    scriptFont: "Parisienne",
    opener: "book",
    effect: "fireflies",
    locale: "en-IN",
    logoStyle: "ring",
  },
  Decor: ({ slot, section }) => {
    if (slot === "page") return <div className="gh-page" />;
    if (slot === "hero") return <div className="gh-window"><Sunset id="gh-sky-h" /></div>;
    if (slot === "card") {
      if (section === "hero") return null;
      return (<><HalfSun /><Horizon /></>);
    }
    if (slot === "divider") return (
      <svg viewBox="-100 -16 200 22" className="orn-divider gh-div" aria-hidden>
        <path d="M-94 0 H94" stroke="var(--c-accent)" strokeWidth="1" />
        <path d="M-12 0 A 12 12 0 0 1 12 0 Z" fill="var(--c-accent)" />
        {[-60, -30, 0, 30, 60].map((a) => <path key={a} d="M0 -15 V-20" transform={`rotate(${a})`} stroke="var(--c-accent)" strokeWidth="1.2" strokeLinecap="round" />)}
      </svg>
    );
    return null;
  },
};

export default template;
