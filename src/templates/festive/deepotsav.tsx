import type { TemplateDef } from "../types";
import "./deepotsav.css";

/* Akash kandil: a paper lantern with tassels */
const Kandil = ({ x, len, c, s = 1, i }: { x: number; len: number; c: string; s?: number; i: number }) => (
  <g className="dp-kandil" style={{ transformOrigin: `${x}px 0px`, animationDelay: `${-i * 1.1}s` }}>
    <path d={`M${x} 0 V${len}`} stroke="var(--c-primary)" strokeWidth=".8" opacity=".7" />
    <g transform={`translate(${x} ${len}) scale(${s})`}>
      <circle cy="22" r="30" fill={c} opacity=".18" className="dp-glow" />
      <path d="M-9 0 H9 L11 6 H-11 Z" fill="var(--c-primary)" />
      <path d="M-11 6 L-18 20 L-11 36 H11 L18 20 L11 6 Z" fill={c} />
      <path d="M-11 6 L-5 20 L-11 36 M11 6 L5 20 L11 36 M-18 20 H18" fill="none" stroke="var(--c-surface)" strokeWidth=".9" opacity=".55" />
      <path d="M-5 20 L0 13 L5 20 L0 27 Z" fill="var(--c-primary)" />
      <path d="M-11 36 H11 L9 41 H-9 Z" fill="var(--c-primary)" />
      <path d="M-7 41 V58 M-2.5 41 V64 M2.5 41 V64 M7 41 V58" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  </g>
);

const Kandils = ({ small = false }: { small?: boolean }) => (
  <svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMin slice" className={`dp-kandils ${small ? "dp-kandils-sm" : ""}`} aria-hidden>
    {small ? (<>
      <Kandil x={34} len={10} c="var(--c-petal)" s={0.7} i={0} />
      <Kandil x={326} len={16} c="var(--c-accent)" s={0.7} i={1} />
    </>) : (<>
      <Kandil x={36} len={26} c="var(--c-petal)" s={0.9} i={0} />
      <Kandil x={96} len={8} c="var(--c-accent)" s={0.66} i={1} />
      <Kandil x={264} len={10} c="var(--c-petal)" s={0.66} i={2} />
      <Kandil x={324} len={34} c="var(--c-accent)" s={0.9} i={3} />
    </>)}
  </svg>
);

const Diya = ({ x, y = 0, s = 1, i = 0 }: { x: number; y?: number; s?: number; i?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cy="-14" r="20" className="dp-glow" fill="var(--c-primary)" opacity=".28" style={{ animationDelay: `${-i * 0.4}s` }} />
    <path className="dp-flame" style={{ animationDelay: `${-i * 0.37}s` }} d="M0 -26 C 6 -17, 6 -10, 0 -5 C -6 -10, -6 -17, 0 -26 Z" fill="var(--c-primary)" />
    <path d="M0 -17 C 2.6 -13, 2.6 -10, 0 -7 C -2.6 -10, -2.6 -13, 0 -17 Z" fill="var(--c-surface)" opacity=".7" />
    <path d="M-20 -4 Q 0 3 20 -4 Q 17 13 0 13 Q -17 13 -20 -4 Z" fill="var(--c-accent)" />
    <path d="M-20 -4 Q 0 3 20 -4" fill="none" stroke="var(--c-primary)" strokeWidth="1.5" />
    <path d="M-12 5 Q 0 9 12 5" fill="none" stroke="var(--c-petal)" strokeWidth="1.2" strokeDasharray="1 3.2" strokeLinecap="round" />
  </g>
);

const DiyaRow = () => (
  <svg viewBox="0 0 360 70" preserveAspectRatio="xMidYMax meet" className="dp-diyas" aria-hidden>
    <Diya x={60} y={50} s={0.8} i={0} /><Diya x={120} y={54} s={0.95} i={1} /><Diya x={180} y={56} s={1.15} i={2} /><Diya x={240} y={54} s={0.95} i={3} /><Diya x={300} y={50} s={0.8} i={4} />
  </svg>
);

/* Rangoli drawn in fine gold line with jewel fills */
const Rangoli = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-100 -100 200 200" className={`dp-rangoli ${className}`} aria-hidden>
    <g fill="none" stroke="var(--c-primary)" strokeWidth=".9">
      <circle r="96" strokeDasharray="1 5" strokeLinecap="round" />
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d="M0 -90 C 20 -74, 20 -54, 0 -40 C -20 -54, -20 -74, 0 -90 Z" transform={`rotate(${30 * i})`} fill={i % 2 ? "var(--c-petal)" : "var(--c-accent)"} fillOpacity=".5" />
      ))}
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={`m${i}`} d="M0 -62 C 11 -52, 11 -40, 0 -30 C -11 -40, -11 -52, 0 -62 Z" transform={`rotate(${30 * i + 15})`} fill="var(--c-surface)" />
      ))}
      <circle r="30" /><circle r="24" strokeDasharray="2 3" />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={`c${i}`} d="M0 -22 C 6 -16, 6 -10, 0 -5 C -6 -10, -6 -16, 0 -22 Z" transform={`rotate(${45 * i})`} fill="var(--c-primary)" fillOpacity=".75" />
      ))}
    </g>
    {Array.from({ length: 12 }).map((_, i) => <circle key={`d${i}`} cy="-94" r="2.2" fill="var(--c-primary)" transform={`rotate(${30 * i + 15})`} />)}
  </svg>
);

const Burst = ({ className }: { className: string }) => (
  <svg viewBox="-50 -50 100 100" className={`dp-burst ${className}`} aria-hidden>
    {Array.from({ length: 14 }).map((_, i) => (
      <g key={i} transform={`rotate(${(360 / 14) * i})`}>
        <path d="M0 -16 V-40" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray={i % 2 ? "1 5" : undefined} />
        <circle cy="-46" r="1.6" fill="currentColor" />
      </g>
    ))}
  </svg>
);

const template: TemplateDef = {
  id: "deepotsav",
  name: "Deepotsav",
  occasion: "festive",
  description: "Diwali night in aubergine and gold: swaying kandil lanterns, a row of flickering diyas, a slow-turning rangoli and fireworks blooming behind the cards.",
  tags: ["Hindu", "Dark", "Royal", "Luxury"],
  className: "tpl-deepotsav",
  heroVariant: "classic",
  order: 1,
  badge: "Bestseller",
  look: {
    palette: { primary: "#f6c765", accent: "#ee8434", background: "#150821", surface: "#241036", text: "#f5e8d3", petal: "#f0568f" },
    headingFont: "Yeseva One",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Alex Brush",
    opener: "scroll",
    effect: "lanterns",
    locale: "en-IN",
    blessingSymbol: "श्री",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return <div className="dp-page"><Burst className="dp-burst-1" /><Burst className="dp-burst-2" /><Burst className="dp-burst-3" /></div>;
    if (slot === "opener") return (
      <div className="dp-open">
        <svg viewBox="-30 -34 60 52" className="dp-open-diya" aria-hidden><Diya x={0} y={0} s={1.15} /></svg>
        <span className="dp-open-eyebrow">{data.hero.eyebrow || "Shubh Deepavali"}</span>
        <span className="dp-open-name">{data.name1}</span>
      </div>
    );
    if (slot === "hero") return (<><Rangoli className="dp-rangoli-hero" /><Kandils /><DiyaRow /></>);
    if (slot === "card") {
      if (section === "hero") return <div className="dp-lace" />;
      if (section === "blessing" || section === "closing") return (<><div className="dp-lace" /><Rangoli className="dp-rangoli-half" /></>);
      return (<><div className="dp-lace" />{index % 2 ? <Kandils small /> : <><Rangoli className="dp-rangoli-c dp-rangoli-tl" /><Rangoli className="dp-rangoli-c dp-rangoli-br" /></>}</>);
    }
    if (slot === "divider") return (
      <svg viewBox="-100 -30 200 46" className="orn-divider dp-div" aria-hidden>
        <path d="M-96 4 H-34 M34 4 H96" stroke="var(--c-primary)" strokeWidth="1" opacity=".8" />
        <circle cx="-96" cy="4" r="2" fill="var(--c-primary)" /><circle cx="96" cy="4" r="2" fill="var(--c-primary)" />
        <Diya x={0} y={0} s={0.8} />
      </svg>
    );
    return null;
  },
};

export default template;
