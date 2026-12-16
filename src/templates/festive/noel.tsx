import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import "./noel.css";

const needles = (pts: [number, number, number][], len = 13) =>
  pts.map(([x, y, a], i) => {
    const r = (a * Math.PI) / 180;
    const k = len * (0.8 + ((i * 7) % 5) / 10);
    return `M${x.toFixed(1)} ${y.toFixed(1)} l${(Math.cos(r) * k).toFixed(1)} ${(Math.sin(r) * k).toFixed(1)}`;
  }).join(" ");

/* Pine garland swag with baubles and berries */
const Garland = () => {
  const pts: [number, number, number][] = [];
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = 360 * t, y = 4 + 150 * t * (1 - t), slope = Math.atan2(150 * (1 - 2 * t), 360) * (180 / Math.PI);
    pts.push([x, y, slope + 118 + (i % 3) * 12], [x, y, slope + 62 - (i % 4) * 9], [x, y, slope - 58 + (i % 3) * 10]);
  }
  const at = (t: number): [number, number] => [360 * t, 4 + 150 * t * (1 - t)];
  return (
    <svg viewBox="0 0 360 76" preserveAspectRatio="xMidYMin slice" className="nl-garland" aria-hidden>
      <path d="M0 4 Q180 79 360 4" fill="none" stroke="var(--nl-pine-d)" strokeWidth="2.4" />
      <path d={needles(pts)} stroke="var(--nl-pine)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d={needles(pts.filter((_, i) => i % 4 === 1), 9)} stroke="var(--nl-pine-l)" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      {[0.12, 0.3, 0.5, 0.7, 0.88].map((t, i) => {
        const [x, y] = at(t);
        return (
          <g key={t} className="nl-bauble" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-i * 0.8}s` }}>
            <path d={`M${x} ${y} v10`} stroke="var(--c-accent)" strokeWidth=".8" />
            <rect x={x - 2.5} y={y + 9} width="5" height="3.5" rx="1" fill="var(--c-accent)" />
            <circle cx={x} cy={y + 20} r="8.5" fill={i % 2 ? "var(--c-accent)" : "var(--c-primary)"} />
            <circle cx={x - 3} cy={y + 17} r="2.2" fill="#fff" opacity=".45" />
          </g>
        );
      })}
      {[0.21, 0.4, 0.6, 0.79].map((t) => {
        const [x, y] = at(t);
        return <g key={t} fill="var(--c-primary)"><circle cx={x - 3} cy={y + 3} r="2.6" /><circle cx={x + 3} cy={y + 4} r="2.6" /><circle cx={x} cy={y - 1} r="2.6" /></g>;
      })}
    </svg>
  );
};

/* Evergreen wreath with berries, a bow and a star at its heart */
const Wreath = () => {
  const pts: [number, number, number][] = [];
  for (let i = 0; i < 72; i++) {
    const a = i * 5, r = (a * Math.PI) / 180, R = 50 + (i % 3) * 3 - 3;
    pts.push([Math.cos(r) * R, Math.sin(r) * R, a + 50 + (i % 4) * 14], [Math.cos(r) * R, Math.sin(r) * R, a + 150 - (i % 3) * 16], [Math.cos(r) * R, Math.sin(r) * R, a + 100]);
  }
  return (
    <svg viewBox="-75 -75 150 150" className="nl-wreath" aria-hidden>
      <circle r="51" fill="none" stroke="var(--nl-pine-d)" strokeWidth="15" />
      <path d={needles(pts, 15)} stroke="var(--nl-pine)" strokeWidth="2.3" strokeLinecap="round" fill="none" />
      <path d={needles(pts.filter((_, i) => i % 3 !== 1), 10)} stroke="var(--nl-pine-l)" strokeWidth="1.1" opacity=".8" strokeLinecap="round" fill="none" />
      {[20, 70, 115, 160, 205, 250, 300, 340].map((a, i) => {
        const r = (a * Math.PI) / 180;
        return <circle key={a} cx={Math.cos(r) * (48 + (i % 2) * 7)} cy={Math.sin(r) * (48 + (i % 2) * 7)} r={i % 3 ? 3 : 3.8} fill="var(--c-primary)" />;
      })}
      <g className="nl-star">
        <path d="M0 -20 L5 -6.5 L19.5 -6 L8 3 L12 17 L0 8.8 L-12 17 L-8 3 L-19.5 -6 L-5 -6.5 Z" fill="var(--c-accent)" />
        <path d="M0 -20 L0 8.8 M-19.5 -6 L8 3 M19.5 -6 L-8 3" stroke="var(--c-surface)" strokeWidth=".6" opacity=".6" />
      </g>
      <g fill="var(--c-primary)" transform="translate(0 52)">
        <path d="M0 0 C -10 -14, -26 -12, -24 0 C -26 12, -10 12, 0 0 Z M0 0 C 10 -14, 26 -12, 24 0 C 26 12, 10 12, 0 0 Z" />
        <path d="M-3 2 L-12 24 L-5 20 L-1 26 L2 4 Z M3 2 L12 24 L5 20 L1 26 L-2 4 Z" opacity=".88" />
        <circle r="4.6" fill="var(--nl-bow-d)" />
      </g>
    </svg>
  );
};

/* Snowy hills with a few firs */
const Snowscape = () => (
  <svg viewBox="0 0 360 90" preserveAspectRatio="xMidYMax slice" className="nl-snow" aria-hidden>
    <path d="M0 52 Q 70 20 150 46 T 360 30 V90 H0 Z" fill="var(--nl-drift-2)" />
    <g fill="var(--nl-pine)">
      <path d="M40 54 l10 -22 l-5 0 l8 -16 l8 16 l-5 0 l10 22 Z" />
      <path d="M296 44 l12 -26 l-6 0 l9 -18 l9 18 l-6 0 l12 26 Z" />
      <path d="M270 50 l8 -17 l-4 0 l6 -12 l6 12 l-4 0 l8 17 Z" opacity=".75" />
      <path d="M78 58 l7 -15 l-3 0 l5 -11 l5 11 l-3 0 l7 15 Z" opacity=".75" />
    </g>
    <path d="M0 66 Q 90 40 190 62 T 360 54 V90 H0 Z" fill="var(--nl-drift-1)" />
  </svg>
);

const Holly = () => (
  <svg viewBox="-100 -14 200 28" className="orn-divider nl-div" aria-hidden>
    <path d="M-92 0 H-30 M30 0 H92" stroke="var(--c-accent)" strokeWidth="1" />
    {[1, -1].map((s) => (
      <path key={s} transform={`scale(${s} 1)`} d="M4 1 C 8 -8, 12 -3, 14 -9 C 17 -4, 22 -8, 26 -1 C 22 2, 23 7, 17 6 C 14 10, 9 5, 4 1 Z" fill="var(--nl-pine)" />
    ))}
    <circle cx="-3" cy="-2" r="3.4" fill="var(--c-primary)" /><circle cx="3" cy="-2" r="3.4" fill="var(--c-primary)" /><circle cx="0" cy="3.5" r="3.4" fill="var(--c-primary)" />
  </svg>
);

const template: TemplateDef = {
  id: "noel",
  name: "Noël",
  occasion: "festive",
  description: "A classic Christmas card: an evergreen wreath with a ribbon bow, pine garlands hung with swaying baubles, snowy hills and gentle snowfall. Unwraps like a present.",
  tags: ["Christian", "Vintage", "Floral"],
  className: "tpl-noel",
  heroVariant: "classic",
  order: 2,
  look: {
    palette: { primary: "#a01f2b", accent: "#b08a3a", background: "#16382a", surface: "#fbf6ea", text: "#2c2a24", petal: "#ffffff" },
    headingFont: "Playfair Display",
    bodyFont: "EB Garamond",
    scriptFont: "Pinyon Script",
    opener: "box",
    effect: "snow",
    locale: "en-US",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="nl-page" />;
    if (slot === "opener") return <span className="nl-open-star">✦</span>;
    if (slot === "hero") return (<><Wreath /><Snowscape /></>);
    if (slot === "card") {
      if (section === "hero") return <div className="nl-rule" />;
      if (section === "closing") return (<><div className="nl-rule" /><DecorBand><Garland /></DecorBand><Snowscape /></>);
      return (<><div className="nl-rule" />{index % 2 === 0 ? <DecorBand><Garland /></DecorBand> : <div className="nl-flakes" />}</>);
    }
    if (slot === "divider") return <Holly />;
    return null;
  },
};

export default template;
