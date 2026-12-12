import type { TemplateDef } from "../types";
import "./peacock-royale.css";

const Eye = ({ s = 1 }: { s?: number }) => (
  <g transform={`scale(${s})`}>
    <ellipse cy="0" rx="21" ry="27" fill="var(--c-accent)" />
    <ellipse cy="0" rx="21" ry="27" fill="none" stroke="var(--c-primary)" strokeWidth=".6" opacity=".7" />
    <ellipse cy="2" rx="15.5" ry="20.5" fill="var(--c-primary)" />
    <ellipse cy="5" rx="10.5" ry="13.5" fill="var(--c-petal)" />
    <path d="M0 0 C6 -3 9 3 6 9 C4 13 0 15 0 15 C0 15 -4 13 -6 9 C-9 3 -6 -3 0 0Z" transform="translate(0 1)" fill="var(--c-bg)" />
  </g>
);

const Feather = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="-46 -32 92 232" className={className} style={style} aria-hidden>
    <path d="M0 198 Q5 110 0 20" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
    <g fill="none" stroke="color-mix(in srgb, var(--c-primary) 70%, var(--c-accent))" strokeWidth=".7" opacity=".8">
      {Array.from({ length: 30 }).map((_, i) => {
        const t = i / 29;
        const y = 180 - t * 176;
        const l = 12 + 30 * Math.sin(Math.PI * Math.pow(t, 0.75));
        const x0 = 4.5 * Math.sin(Math.PI * (1 - (y - 20) / 178)) * 0.6;
        return <path key={i} d={`M${x0.toFixed(1)} ${y.toFixed(1)} q${(l * 0.55).toFixed(1)} ${(-l * 0.1).toFixed(1)} ${l.toFixed(1)} ${(-l * 0.75).toFixed(1)} M${x0.toFixed(1)} ${y.toFixed(1)} q${(-l * 0.55).toFixed(1)} ${(-l * 0.1).toFixed(1)} ${(-l).toFixed(1)} ${(-l * 0.75).toFixed(1)}`} />;
      })}
    </g>
    <g transform="translate(0 12)"><Eye /></g>
  </svg>
);

const Fan = () => (
  <div className="pr-fan" aria-hidden>
    {[-66, -44, -22, 0, 22, 44, 66].map((a, i) => (
      <div key={a} className="pr-fan-f" style={{ transform: `rotate(${a}deg)` }}>
        <Feather className="pr-fan-svg" style={{ animationDelay: `${i * -0.6}s` }} />
      </div>
    ))}
    <svg viewBox="-60 -60 120 60" className="pr-fan-hub">
      {[52, 40, 28].map((r) => <path key={r} d={`M${-r} 0 A${r} ${r} 0 0 1 ${r} 0`} fill="none" stroke="var(--c-accent)" strokeWidth="1" strokeDasharray={r === 40 ? "1 4" : undefined} />)}
      <path d="M-18 0 A18 18 0 0 1 18 0Z" fill="var(--c-accent)" />
    </svg>
  </div>
);

const Divider = () => (
  <svg viewBox="0 0 220 26" className="pr-divider" aria-hidden>
    <path d="M0 13H80M140 13H220" stroke="var(--c-accent)" strokeWidth="1" />
    <path d="M80 13 q8 -9 16 0 q-8 9 -16 0Z M140 13 q-8 -9 -16 0 q8 9 16 0Z" fill="none" stroke="var(--c-accent)" strokeWidth="1" />
    <g transform="translate(110 13) rotate(90)"><Eye s={0.4} /></g>
    <circle cx="60" cy="13" r="1.8" fill="var(--c-accent)" /><circle cx="160" cy="13" r="1.8" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "peacock-royale",
  name: "Peacock Royale",
  occasion: "wedding",
  description: "Midnight teal and antique gold with a fan of shimmering peacock feathers, art-deco corners and drifting fireflies.",
  tags: ["Hindu", "South Indian", "Luxury", "Dark", "Royal"],
  className: "tpl-peacock-royale",
  heroVariant: "split",
  order: 6,
  look: {
    palette: { primary: "#8fe3d3", accent: "#d6b05a", background: "#03171c", surface: "#08303a", text: "#e4f0ec", petal: "#2c63d2" },
    headingFont: "Italiana",
    bodyFont: "Lora",
    scriptFont: "Alex Brush",
    opener: "envelope",
    effect: "fireflies",
    locale: "en-IN",
    logoStyle: "deco",
    logoFont: "Italiana",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index }) => {
    if (slot === "page") return <div className="pr-page" />;
    if (slot === "hero") return <Fan />;
    if (slot === "card") return (<><div className="pr-corners" />{section !== "hero" && <Feather className={`pr-feather ${index % 2 ? "pr-feather-l" : "pr-feather-r"}`} />}</>);
    if (slot === "divider") return <Divider />;
    return null;
  },
};

export default template;
