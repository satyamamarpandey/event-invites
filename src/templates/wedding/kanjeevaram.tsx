import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./kanjeevaram.css";

/* Kanjeevaram: a silk saree in card form. Temple (korvai) borders in maroon and zari gold, a mango-leaf thoranam,
   jasmine strings, a gopuram rising behind the names and brass kuthuvilakku lamps. */

const Border = ({ className }: { className: string }) => (
  <svg className={className} aria-hidden>
    <defs>
      <pattern id="kj-border" width="22" height="46" patternUnits="userSpaceOnUse">
        <rect width="22" height="30" fill="var(--c-primary)" />
        <path d="M0 30 H22 L11 45 Z" fill="var(--c-primary)" />
        <path d="M0 3.5 H22 M0 26 H22" stroke="var(--c-accent)" strokeWidth="1.6" />
        <path d="M0 7 H22 M0 22.5 H22" stroke="var(--c-accent)" strokeWidth=".6" />
        <path d="M11 9.5 L15.5 14.7 L11 20 L6.5 14.7 Z" fill="var(--c-accent)" />
        <path d="M11 12.4 L13 14.7 L11 17 L9 14.7 Z" fill="var(--c-primary)" />
        <circle cx="0" cy="14.7" r="1.5" fill="var(--c-accent)" /><circle cx="22" cy="14.7" r="1.5" fill="var(--c-accent)" />
        <path d="M11 33 L14 37 L11 41 L8 37 Z" fill="var(--c-accent)" opacity=".85" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#kj-border)" />
  </svg>
);

const Silk = () => (
  <svg className="kj-silk" aria-hidden>
    <defs>
      <pattern id="kj-butta" width="54" height="54" patternUnits="userSpaceOnUse">
        <g fill="var(--c-accent)">
          {[[13, 13], [40, 40]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              {[0, 90, 180, 270].map((r) => (<path key={r} d="M0 -1.5 Q3 -5 0 -8 Q-3 -5 0 -1.5 Z" transform={`rotate(${r})`} />))}
              <circle r="1.2" />
            </g>
          ))}
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#kj-butta)" />
  </svg>
);

const Thoranam = () => (
  <svg viewBox="0 0 300 54" preserveAspectRatio="xMidYMin meet" className="kj-thoranam" aria-hidden>
    <path d="M0 3 H300" stroke="var(--c-accent)" strokeWidth="1.5" />
    {Array.from({ length: 15 }).map((_, i) => {
      const x = 10 + i * 20;
      const long = i % 2 === 0;
      return (
        <g key={i} className="kj-leaf" style={{ animationDelay: `${-(i % 5) * 0.6}s`, transformOrigin: `${x}px 3px` }}>
          <path d={`M${x} 3 C${x - 7} 12 ${x - 6} ${long ? 30 : 22} ${x} ${long ? 44 : 32} C${x + 6} ${long ? 30 : 22} ${x + 7} 12 ${x} 3 Z`} fill="var(--c-bg)" />
          <path d={`M${x} 6 V${long ? 38 : 27}`} stroke="var(--c-surface)" strokeWidth=".6" opacity=".55" />
        </g>
      );
    })}
    {Array.from({ length: 16 }).map((_, i) => (<circle key={i} cx={i * 20} cy="4" r="3.4" fill="var(--c-petal)" stroke="var(--c-accent)" strokeWidth=".6" />))}
  </svg>
);

const Jasmine = ({ className, n, delay }: { className: string; n: number; delay: number }) => (
  <svg viewBox={`0 0 16 ${n * 11 + 14}`} className={`kj-jasmine ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden>
    <path d={`M8 0 V${n * 11}`} stroke="var(--c-bg)" strokeWidth=".7" opacity=".6" />
    {Array.from({ length: n }).map((_, i) => (
      <g key={i} transform={`translate(8 ${6 + i * 11})`}>
        {i % 4 === 3 ? (<circle r="4.2" fill="var(--c-petal)" stroke="var(--c-accent)" strokeWidth=".6" />) : (
          <>
            <ellipse cx="-3.2" cy="0" rx="3.6" ry="2.3" fill="#fff" stroke="var(--c-accent)" strokeWidth=".45" transform="rotate(-24)" />
            <ellipse cx="3.2" cy="0" rx="3.6" ry="2.3" fill="#fff" stroke="var(--c-accent)" strokeWidth=".45" transform="rotate(24)" />
          </>
        )}
      </g>
    ))}
    <path d={`M8 ${n * 11} l-4 5 l4 8 l4 -8 Z`} fill="var(--c-primary)" />
  </svg>
);

const TIERS = [62, 53, 45, 38, 32];
const Gopuram = () => (
  <svg viewBox="0 0 200 170" preserveAspectRatio="xMidYMax meet" className="kj-gopuram" aria-hidden>
    <g fill="var(--c-primary)">
      <path d="M70 46 Q70 24 100 22 Q130 24 130 46 Z" />
      {[78, 89, 100, 111, 122].map((x) => (<path key={x} d={`M${x - 2.4} 24 Q${x - 3.4} 18 ${x} 11 Q${x + 3.4} 18 ${x + 2.4} 24 Z`} fill="var(--c-accent)" />))}
      {TIERS.map((w, i) => {
        const y = 124 - i * 19.5;
        return (
          <g key={i}>
            <path d={`M${100 - w} ${y} L${100 - w + 5} ${y - 16} H${100 + w - 5} L${100 + w} ${y} Z`} />
            <path d={`M${100 - w - 4} ${y} H${100 + w + 4} V${y + 3.5} H${100 - w - 4} Z`} fill="var(--c-accent)" />
            {Array.from({ length: 5 - Math.floor(i / 2) }).map((_, k, a) => {
              const x = 100 + (k - (a.length - 1) / 2) * ((w * 1.5) / a.length);
              return <path key={k} d={`M${x - 3.2} ${y - 2} V${y - 9} Q${x} ${y - 14} ${x + 3.2} ${y - 9} V${y - 2} Z`} fill="var(--c-surface)" opacity=".75" />;
            })}
          </g>
        );
      })}
      <path d="M30 170 V128 H170 V170 H112 V146 Q100 134 88 146 V170 Z" />
      <path d="M26 128 H174 V132 H26 Z" fill="var(--c-accent)" />
    </g>
  </svg>
);

const Lamp = ({ className }: { className: string }) => (
  <svg viewBox="0 0 44 130" className={`kj-lamp ${className}`} aria-hidden>
    <ellipse className="kj-halo" cx="22" cy="18" rx="20" ry="18" fill="var(--c-petal)" />
    <path className="kj-flame" d="M22 4 C28 13 27 20 22 24 C17 20 16 13 22 4 Z" fill="var(--c-petal)" stroke="var(--c-accent)" strokeWidth=".6" />
    <g fill="var(--c-accent)">
      <path d="M6 26 H38 Q36 36 22 37 Q8 36 6 26 Z" />
      <path d="M19 37 H25 V46 Q32 50 25 55 V74 Q31 78 25 83 V98 H19 V83 Q13 78 19 74 V55 Q12 50 19 46 Z" />
      <path d="M12 104 Q22 94 32 104 L38 116 H6 Z" /><path d="M2 118 H42 V124 Q22 130 2 124 Z" />
    </g>
    <path d="M6 26 H38 M9 110 H35" stroke="var(--c-surface)" strokeWidth=".8" opacity=".6" />
  </svg>
);

const Mango = () => (
  <svg viewBox="0 0 220 22" className="orn-divider kj-divider" aria-hidden>
    <path d="M6 11 H72 M148 11 H214" stroke="var(--c-accent)" strokeWidth="1.1" />
    {[1, -1].map((s) => (
      <g key={s} transform={`translate(${110 - s * 15} 11) scale(${s} 1)`}>
        <path d="M2 8 C-8 8 -11 -3 -4 -7 C2 -10 9 -6 8 0 C7.4 4 5 5 3 3.4 C1.6 2.2 2.6 0 4.4 .6" fill="color-mix(in srgb, var(--c-primary) 85%, transparent)" stroke="var(--c-accent)" strokeWidth="1" />
        <circle cx="-2" cy="-1" r="1.5" fill="var(--c-accent)" />
      </g>
    ))}
    <path d="M110 4 L113.5 11 L110 18 L106.5 11 Z" fill="var(--c-accent)" />
    <circle cx="80" cy="11" r="2.2" fill="var(--c-primary)" /><circle cx="140" cy="11" r="2.2" fill="var(--c-primary)" />
  </svg>
);

const template: TemplateDef = {
  id: "kanjeevaram",
  name: "Kanjeevaram",
  occasion: "wedding",
  description: "Woven like a silk saree: maroon temple borders with zari gold on bottle green, a mango-leaf thoranam, jasmine strings, a gopuram and glowing brass lamps.",
  tags: ["South Indian", "Hindu", "Royal", "Luxury"],
  className: "tpl-kanjeevaram",
  heroVariant: "classic",
  order: 21,
  badge: "Bestseller",
  look: {
    palette: { primary: "#7b1230", accent: "#b3852a", background: "#143d2b", surface: "#fcf3dc", text: "#3a2317", petal: "#f0a81e" },
    headingFont: "Rozha One",
    bodyFont: "Lora",
    scriptFont: "Parisienne",
    opener: "curtain",
    logoStyle: "crest",
    effect: "petals",
    locale: "en-IN",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, data }) => {
    if (slot === "page") return (<div className="kj-page"><Silk /></div>);
    if (slot === "hero")
      return (
        <>
          <Gopuram />
          <Thoranam />
          <Jasmine className="kj-j1" n={13} delay={0} /><Jasmine className="kj-j2" n={9} delay={-1.2} />
          <Jasmine className="kj-j3" n={13} delay={-2.1} /><Jasmine className="kj-j4" n={9} delay={-0.6} />
          <Lamp className="kj-lamp-l" /><Lamp className="kj-lamp-r" />
        </>
      );
    if (slot === "card") return (<><Border className={`kj-border kj-border-t ${section === "hero" ? "" : "kj-slim"}`} /><Border className={`kj-border kj-border-b ${section === "hero" ? "" : "kj-slim"}`} /></>);
    if (slot === "divider") return <Mango />;
    if (slot === "opener")
      return (
        <div className="kj-opener">
          <span className="monogram">{monogramOf(data)}</span>
          <Mango />
        </div>
      );
    return null;
  },
};

export default template;
