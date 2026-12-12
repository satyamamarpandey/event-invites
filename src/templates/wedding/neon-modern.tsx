import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./neon-modern.css";

/* Neon Modern: a loud, happy city wedding. Drifting gradient blobs, sticker shapes, a ticker tape, a lit skyline and pop-colour type. */

const P = "var(--c-primary)", A = "var(--c-accent)", T = "var(--c-petal)";

const Spark = ({ className, fill = T }: { className: string; fill?: string }) => (
  <svg viewBox="-20 -20 40 40" className={className} aria-hidden>
    <path d="M0 -20 C2 -6 6 -2 20 0 C6 2 2 6 0 20 C-2 6 -6 2 -20 0 C-6 -2 -2 -6 0 -20 Z" fill={fill} />
  </svg>
);

const Squiggle = ({ className, stroke = A }: { className: string; stroke?: string }) => (
  <svg viewBox="0 0 120 20" className={className} aria-hidden>
    <path d="M4 10 Q14 -4 24 10 T44 10 T64 10 T84 10 T104 10 T116 10" fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
  </svg>
);

const Burst = () => (
  <div className="nm-burst">
    <svg viewBox="-50 -50 100 100" className="nm-burst-spin" aria-hidden>
      <path d={Array.from({ length: 28 }, (_, i) => { const a = (Math.PI * i) / 14; const r = i % 2 ? 37 : 48; return `${i ? "L" : "M"}${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`; }).join(" ") + " Z"} fill={T} />
      <circle r="30" fill="none" stroke="var(--c-bg)" strokeWidth="1.2" strokeDasharray="2 4" />
    </svg>
    <svg viewBox="-50 -50 100 100" className="nm-burst-heart" aria-hidden>
      <path d="M0 16 C-24 0 -20 -18 -8 -18 C-3 -18 0 -14 0 -10 C0 -14 3 -18 8 -18 C20 -18 24 0 0 16 Z" fill={P} stroke="var(--c-bg)" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  </div>
);

const Tape = () => (
  <div className="nm-tape">
    <div className="nm-tape-run">
      {Array.from({ length: 2 }).map((_, k) => (
        <svg key={k} viewBox="0 0 480 24" className="nm-tape-svg" aria-hidden>
          {Array.from({ length: 12 }).map((_, i) => {
            const x = 20 + i * 40;
            if (i % 3 === 0) return <path key={i} d={`M${x} 18 C${x - 10} 11 ${x - 8} 4 ${x - 3.5} 4 C${x - 1} 4 ${x} 6 ${x} 8 C${x} 6 ${x + 1} 4 ${x + 3.5} 4 C${x + 8} 4 ${x + 10} 11 ${x} 18 Z`} fill="var(--c-bg)" />;
            if (i % 3 === 1) return <path key={i} d={`M${x} 3 C${x + 1} 9 ${x + 3} 11 ${x + 9} 12 C${x + 3} 13 ${x + 1} 15 ${x} 21 C${x - 1} 15 ${x - 3} 13 ${x - 9} 12 C${x - 3} 11 ${x - 1} 9 ${x} 3 Z`} fill="var(--c-bg)" />;
            return (<g key={i} fill="none" stroke="var(--c-bg)" strokeWidth="2.4"><circle cx={x - 4} cy="12" r="6" /><circle cx={x + 4} cy="12" r="6" /></g>);
          })}
        </svg>
      ))}
    </div>
  </div>
);

const TOWERS = [[0, 38, 26], [28, 62, 22], [52, 46, 30], [84, 84, 24], [110, 56, 28], [140, 100, 26], [168, 70, 30], [200, 50, 24], [226, 78, 28], [256, 44, 22], [280, 60, 20]];
const Skyline = () => (
  <svg viewBox="0 0 300 100" preserveAspectRatio="xMidYMax slice" className="nm-skyline" aria-hidden>
    {TOWERS.map(([x, h, w], i) => (
      <g key={x}>
        <rect x={x} y={100 - h} width={w} height={h} rx="2" fill={`color-mix(in srgb, ${i % 3 === 0 ? P : i % 3 === 1 ? A : T} 26%, var(--c-bg))`} />
        {Array.from({ length: Math.floor(h / 12) }).map((_, r) =>
          [0, 1, 2].map((c) => ((i + r * 2 + c) % 3 === 0 ? null : (<rect key={`${r}-${c}`} x={x + 4 + c * ((w - 8) / 3)} y={100 - h + 6 + r * 12} width={(w - 8) / 3 - 2.5} height="5" rx="1" fill={(r + c + i) % 4 === 0 ? T : A} opacity={(r + c) % 2 ? 0.85 : 0.4} className={(r + c + i) % 5 === 0 ? "nm-blink" : undefined} style={{ animationDelay: `${-(r + c + i) * 0.37}s` }} />))),
        )}
      </g>
    ))}
    <path d="M152 0 v-10 M96 16 v-8" stroke={A} strokeWidth="1.5" transform="translate(0 0)" />
  </svg>
);

const Wave = () => (
  <svg viewBox="0 0 220 24" className="orn-divider nm-divider" aria-hidden>
    <path d="M6 12 Q16 2 26 12 T46 12 T66 12 T86 12" fill="none" stroke={A} strokeWidth="3" strokeLinecap="round" />
    <path d="M134 12 Q144 2 154 12 T174 12 T194 12 T214 12" fill="none" stroke={T} strokeWidth="3" strokeLinecap="round" />
    <path d="M110 21 C96 12 98 3 104.5 3 C108 3 110 6 110 8 C110 6 112 3 115.5 3 C122 3 124 12 110 21 Z" fill={P} />
  </svg>
);

const template: TemplateDef = {
  id: "neon-modern",
  name: "Neon Modern",
  occasion: "wedding",
  description: "A loud, happy city wedding: drifting neon gradients, sticker shapes, a ticker tape, a skyline lighting up and big pop-colour type.",
  tags: ["Modern", "Civil", "Dark", "Playful"],
  className: "tpl-neon-modern",
  heroVariant: "stacked",
  order: 25,
  badge: "New",
  look: {
    palette: { primary: "#ff5fa8", accent: "#52e8c8", background: "#0e0a24", surface: "#19133a", text: "#f2eeff", petal: "#ffd43b" },
    headingFont: "Montserrat",
    bodyFont: "Poppins",
    scriptFont: "Pacifico",
    opener: "box",
    logoStyle: "interlock",
    effect: "confetti",
    locale: "en-IN",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return (<div className="nm-page"><i className="nm-blob nm-blob-1" /><i className="nm-blob nm-blob-2" /><i className="nm-blob nm-blob-3" /><i className="nm-grid" /></div>);
    if (slot === "hero") return (<><Skyline /><Tape /><Burst /></>);
    if (slot === "card") {
      const v = index % 3;
      return (
        <>
          <i className={`nm-wash nm-wash-${v}`} />
          {section !== "hero" && v === 0 && (<><Spark className="nm-st nm-st-a nm-twinkle" /><Squiggle className="nm-st nm-st-b" /></>)}
          {section !== "hero" && v === 1 && (<><i className="nm-st nm-ring" /><Spark className="nm-st nm-st-c nm-twinkle" fill={A} /></>)}
          {section !== "hero" && v === 2 && (<><Squiggle className="nm-st nm-st-d" stroke={P} /><Spark className="nm-st nm-st-e nm-twinkle" fill={P} /></>)}
          {section === "hero" && (<><Spark className="nm-st nm-h1 nm-twinkle" fill={A} /><Spark className="nm-st nm-h2 nm-twinkle" /></>)}
        </>
      );
    }
    if (slot === "divider") return <Wave />;
    if (slot === "opener") return <span className="monogram nm-mono">{monogramOf(data)}</span>;
    return null;
  },
};

export default template;
