import type { ReactNode } from "react";
import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./tuscan-olive.css";

/* Tuscan Olive: sun-washed plaster, olive branches heavy with fruit, Amalfi lemons and a painted tile band. */

type P = [number, number];
const LEAF = "M0 0 C7 -5 19 -5 27 0 C19 4 7 4 0 0Z";

/** Olive branch along a quadratic curve: slender two-tone leaves and a few olives. */
const Branch = ({ a, c, b, n = 8, s = 1, olives = [] as number[] }: { a: P; c: P; b: P; n?: number; s?: number; olives?: number[] }) => {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (0.88 * i) / (n - 1);
    const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0];
    const y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
    const ang = (Math.atan2(2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]), 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0])) * 180) / Math.PI;
    const k = (s * (1.05 - t * 0.35)).toFixed(2);
    const at = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
    const side = i % 2 ? 1 : -1;
    if (i === n - 1) out.push(<path key={i} d={LEAF} transform={`${at} rotate(${ang.toFixed(0)}) scale(${k})`} />);
    else {
      out.push(<path key={i} className={i % 3 === 1 ? "to-pale" : undefined} d={LEAF} transform={`${at} rotate(${(ang + side * 38).toFixed(0)}) scale(${k})`} />);
      out.push(<path key={`b${i}`} className={i % 3 === 0 ? "to-pale" : undefined} d={LEAF} transform={`${at} rotate(${(ang - side * 52).toFixed(0)}) scale(${(+k * 0.8).toFixed(2)})`} />);
    }
    if (olives.includes(i)) out.push(<ellipse key={`o${i}`} className="to-olive" cx={x + 4} cy={y + 11 * s} rx={4.6 * s} ry={6.2 * s} transform={`rotate(${side * 14} ${x.toFixed(1)} ${y.toFixed(1)})`} />);
  }
  return (
    <g className="to-branch">
      <path className="to-twig" d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} />
      {out}
    </g>
  );
};

const Lemon = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} className="to-lemon">
    <path d="M-16 0 C-16 -11 -5 -15 5 -13 C11 -12 15 -8 21 -7 C21 -1 18 5 13 9 C6 15 -6 15 -12 8 C-14 6 -16 3 -16 0Z" />
    <path className="to-shine" d="M-10 -3 C-8 -8 -2 -10 4 -9" />
  </g>
);

/** Lemon bough for the top-right corner. */
const Bough = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 200 170" className={`to-bough ${className}`} aria-hidden>
    <g className="to-sway">
      <Branch a={[200, 6]} c={[120, 10]} b={[40, 60]} n={7} s={1.15} />
      <Branch a={[190, 0]} c={[170, 70]} b={[150, 140]} n={6} s={1.05} />
      <path className="to-twig" d="M130 22 C128 40 122 50 118 58 M96 34 C94 48 90 54 84 62" />
      <Lemon x={110} y={72} r={62} s={1.15} />
      <Lemon x={76} y={74} r={98} s={0.95} />
      <Lemon x={160} y={82} r={78} s={1.05} />
    </g>
  </svg>
);

const Sprig = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 170 120" className={`to-sprig ${className}`} aria-hidden>
    <g className="to-sway">
      <Branch a={[0, 4]} c={[70, 10]} b={[160, 62]} n={8} olives={[2, 4, 5]} />
      <Branch a={[4, 0]} c={[20, 50]} b={[58, 112]} n={6} s={0.85} olives={[3]} />
    </g>
  </svg>
);

/** Two branches crossing into an open wreath. */
const Wreath = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 200 190" className={`to-wreath ${className}`} aria-hidden>
    <Branch a={[108, 182]} c={[2, 170]} b={[40, 24]} n={10} s={0.8} olives={[3, 6]} />
    <Branch a={[92, 182]} c={[198, 170]} b={[160, 24]} n={10} s={0.8} olives={[2, 5, 7]} />
  </svg>
);

/** Painted maiolica tile band. */
const Tiles = () => (
  <svg className="to-tiles" aria-hidden>
    <defs>
      <pattern id="to-tile" width="28" height="28" patternUnits="userSpaceOnUse">
        <rect width="28" height="28" fill="var(--c-surface)" />
        <path d="M14 2 C18 8 20 10 26 14 C20 18 18 20 14 26 C10 20 8 18 2 14 C8 10 10 8 14 2Z" fill="none" stroke="var(--c-accent)" strokeWidth="1.3" />
        <circle cx="14" cy="14" r="3.4" fill="var(--c-petal)" stroke="var(--c-accent)" strokeWidth=".8" />
        <path d="M0 0 Q7 0 7 7 M28 0 Q21 0 21 7 M0 28 Q7 28 7 21 M28 28 Q21 28 21 21" fill="none" stroke="var(--c-primary)" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="2.4" fill="var(--c-primary)" /><circle cx="28" cy="0" r="2.4" fill="var(--c-primary)" /><circle cx="0" cy="28" r="2.4" fill="var(--c-primary)" /><circle cx="28" cy="28" r="2.4" fill="var(--c-primary)" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#to-tile)" />
  </svg>
);

const Divider = () => (
  <svg viewBox="0 0 220 40" className="to-divider" aria-hidden>
    <Branch a={[104, 22]} c={[60, 6]} b={[8, 22]} n={6} s={0.6} olives={[1]} />
    <Branch a={[116, 22]} c={[160, 6]} b={[212, 22]} n={6} s={0.6} olives={[2]} />
    <Lemon x={110} y={22} r={-8} s={0.5} />
  </svg>
);

const template: TemplateDef = {
  id: "tuscan-olive",
  name: "Tuscan Olive",
  occasion: "wedding",
  description: "Sun-washed olive and terracotta with fruiting olive branches, Amalfi lemons and a painted tile band. Made for destination weddings.",
  tags: ["Christian", "Civil", "Floral", "Vintage"],
  className: "tpl-tuscan-olive",
  heroVariant: "split",
  order: 13,
  badge: "New",
  look: {
    palette: { primary: "#55632f", accent: "#b65c36", background: "#efe2c9", surface: "#fbf6e9", text: "#453d2c", petal: "#eac34f" },
    headingFont: "Marcellus",
    bodyFont: "Lora",
    scriptFont: "Alex Brush",
    opener: "scroll",
    effect: "leaves",
    locale: "en-GB",
    logoStyle: "wreath",
  },
  Decor: ({ slot, index, data, section }) => {
    if (slot === "page") return <div className="to-page"><i className="to-sun" /></div>;
    if (slot === "hero") return (<><Bough /><Sprig className="to-sprig-hero" /></>);
    if (slot === "card") return (<><Tiles />{index > 0 && (index % 3 === 2 && section !== "closing" ? <Bough className="to-bough-sm" /> : <Sprig className={index % 2 ? "to-right" : ""} />)}</>);
    if (slot === "divider") return <Divider />;
    if (slot === "opener") return <span className="to-crest"><Wreath /><span className="monogram">{monogramOf(data)}</span></span>;
    return null;
  },
};

export default template;
