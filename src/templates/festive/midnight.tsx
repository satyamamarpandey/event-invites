import type { TemplateDef } from "../types";
import "./midnight.css";

const Firework = ({ className, n = 16 }: { className: string; n?: number }) => (
  <svg viewBox="-60 -60 120 120" className={`mn-fw ${className}`} aria-hidden>
    {Array.from({ length: n }).map((_, i) => (
      <g key={i} transform={`rotate(${(360 / n) * i})`}>
        <path d={i % 2 ? "M0 -14 V-38" : "M0 -18 V-52"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cy={i % 2 ? -44 : -57} r={i % 2 ? 1.4 : 2} fill="currentColor" />
      </g>
    ))}
  </svg>
);

/* City skyline with lit windows */
const Skyline = () => {
  const b: [number, number, number][] = [[0, 34, 52], [36, 26, 84], [64, 40, 62], [106, 22, 104], [130, 34, 74], [166, 28, 120], [196, 40, 66], [238, 24, 96], [264, 36, 58], [302, 26, 88], [330, 30, 50]];
  return (
    <svg viewBox="0 0 360 130" preserveAspectRatio="xMidYMax slice" className="mn-sky" aria-hidden>
      <path d="M180 10 V-6" stroke="var(--mn-tower)" strokeWidth="2" />
      {b.map(([x, w, h], i) => (
        <g key={i}>
          <rect x={x} y={130 - h} width={w} height={h} fill={i % 2 ? "var(--mn-tower)" : "var(--mn-tower-2)"} />
          {Array.from({ length: Math.floor(h / 13) }).map((_, r) =>
            Array.from({ length: Math.floor(w / 9) }).map((_, c) =>
              (r * 3 + c * 5 + i * 7) % 4 === 0 ? (
                <rect key={`${r}-${c}`} x={x + 4 + c * 9} y={130 - h + 6 + r * 13} width="2.6" height="4" fill={(r + c + i) % 3 ? "var(--c-primary)" : "var(--c-petal)"} className="mn-win" style={{ animationDelay: `${((r * 5 + c * 3 + i) % 7) * 0.7}s` }} />
              ) : null,
            ),
          )}
        </g>
      ))}
      <path d="M176 10 h8 l3 12 h-14 Z" fill="var(--mn-tower)" />
    </svg>
  );
};

/* Clock a breath before twelve */
const Clock = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-60 -60 120 120" className={`mn-clock ${className}`} aria-hidden>
    <circle r="56" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
    <circle r="50" fill="none" stroke="var(--c-petal)" strokeWidth=".7" strokeDasharray="1 4.2" strokeLinecap="round" />
    {Array.from({ length: 12 }).map((_, i) => <path key={i} d={i % 3 ? "M0 -44 V-40" : "M0 -45 V-36"} transform={`rotate(${30 * i})`} stroke="var(--c-primary)" strokeWidth={i % 3 ? 1 : 2} strokeLinecap="round" />)}
    <path d="M0 4 V-26" stroke="var(--c-primary)" strokeWidth="2.6" strokeLinecap="round" transform="rotate(-4)" />
    <path className="mn-hand" d="M0 6 V-36" stroke="var(--c-accent)" strokeWidth="1.6" strokeLinecap="round" />
    <circle r="3" fill="var(--c-petal)" />
  </svg>
);

const Spark = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-10 -10 20 20" className={`mn-spark ${className}`} aria-hidden>
    <path d="M0 -10 C 1 -3, 3 -1, 10 0 C 3 1, 1 3, 0 10 C -1 3, -3 1, -10 0 C -3 -1, -1 -3, 0 -10 Z" fill="currentColor" />
  </svg>
);

const template: TemplateDef = {
  id: "midnight",
  name: "Stroke of Midnight",
  occasion: "festive",
  description: "New Year's Eve in neon and navy: fireworks bloom over a glittering skyline, a clock edges towards twelve and the countdown glows.",
  tags: ["Dark", "Modern", "Playful"],
  className: "tpl-midnight",
  heroVariant: "stacked",
  order: 3,
  badge: "New",
  look: {
    palette: { primary: "#fff1c9", accent: "#ff5fa2", background: "#060a22", surface: "#0e153d", text: "#eef0ff", petal: "#6fe3ff" },
    headingFont: "Josefin Sans",
    bodyFont: "Jost",
    scriptFont: "Sacramento",
    opener: "fade",
    effect: "confetti",
    locale: "en-GB",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="mn-page"><Firework className="mn-fw-p1" /><Firework className="mn-fw-p2" n={12} /></div>;
    if (slot === "opener") return <Clock className="mn-clock-open" />;
    if (slot === "hero") return (<><Firework className="mn-fw-1" /><Firework className="mn-fw-2" n={12} /><Firework className="mn-fw-3" n={14} /><Skyline /></>);
    if (slot === "card") {
      if (section === "hero") return <div className="mn-edge" />;
      if (section === "countdown") return (<><div className="mn-edge" /><Clock className="mn-clock-bg" /></>);
      return (<><div className="mn-edge" /><Spark className={`mn-sp-a mn-v${index % 2}`} /><Spark className={`mn-sp-b mn-v${index % 2}`} /><Spark className={`mn-sp-c mn-v${index % 2}`} /></>);
    }
    if (slot === "divider") return (
      <svg viewBox="-100 -10 200 20" className="orn-divider mn-div" aria-hidden>
        <path d="M-90 0 H-26" stroke="var(--c-accent)" strokeWidth="1.2" strokeLinecap="round" /><path d="M26 0 H90" stroke="var(--c-petal)" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M0 -9 C 1 -3, 3 -1, 9 0 C 3 1, 1 3, 0 9 C -1 3, -3 1, -9 0 C -3 -1, -1 -3, 0 -9 Z" fill="var(--c-primary)" />
        <circle cx="-16" r="1.8" fill="var(--c-accent)" /><circle cx="16" r="1.8" fill="var(--c-petal)" />
      </svg>
    );
    return null;
  },
};

export default template;
