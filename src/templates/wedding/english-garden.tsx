import type { ReactNode } from "react";
import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./english-garden.css";

/* English Garden: line-and-wash botanicals. Roses and eucalyptus drawn in ink, tinted with the petal colour. */

type P = [number, number];
const LEAF = "M0 0 C3 -7 13 -8 17 0 C13 8 3 7 0 0Z";

/** A eucalyptus stem along a quadratic curve with paired round leaves. */
const Stem = ({ a, c, b, n = 7, s = 1 }: { a: P; c: P; b: P; n?: number; s?: number }) => {
  const leaves: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const t = 0.2 + (0.8 * i) / (n - 1);
    const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0];
    const y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
    const ang = (Math.atan2(2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]), 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0])) * 180) / Math.PI;
    const k = (s * (1.05 - t * 0.45)).toFixed(2);
    const at = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
    if (i === n - 1) leaves.push(<path key={i} d={LEAF} transform={`${at} rotate(${ang.toFixed(0)}) scale(${k})`} />);
    else leaves.push(
      <path key={i} d={LEAF} transform={`${at} rotate(${(ang - 58).toFixed(0)}) scale(${k})`} />,
      <path key={`m${i}`} d={LEAF} transform={`${at} rotate(${(ang + 58).toFixed(0)}) scale(${k})`} />,
    );
  }
  return (
    <g className="eg-stem">
      <path className="eg-line" d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`} />
      {leaves}
    </g>
  );
};

/** Ink rose: a loose spiral with three outer petals over a soft wash. */
const Rose = ({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} className="eg-rose">
    <path className="eg-wash" d="M-17 -6 C-16 -19 6 -23 15 -13 C24 -3 19 15 5 18 C-9 21 -19 9 -17 -6Z" />
    <path d="M0 -2 C3 -5 7 -2 5 2 C3 5 -3 5 -5 1 C-7 -5 -1 -9 4 -8 C11 -7 13 1 9 6 C5 11 -5 11 -9 6 C-14 -1 -10 -11 -2 -13 C6 -15 14 -11 16 -3" />
    <path d="M-12 8 C-20 2 -19 -10 -11 -15 M12 -14 C20 -8 21 5 13 12 M-9 12 C-3 20 9 19 14 11" />
  </g>
);

const Bud = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`} className="eg-rose">
    <path className="eg-wash" d="M0 0 C-7 -6 -6 -16 0 -20 C6 -16 7 -6 0 0Z" />
    <path d="M0 0 C-7 -6 -6 -16 0 -20 C6 -16 7 -6 0 0Z M0 -20 C-2 -13 1 -8 0 0 M-4 -3 C-9 -4 -10 -9 -9 -12 M4 -3 C9 -4 10 -9 9 -12" />
  </g>
);

const Berries = ({ pts }: { pts: P[] }) => (
  <g className="eg-berries">{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 2 : 2.6} />)}</g>
);

/** Corner spray, drawn for the top-left corner. */
const Spray = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 220 220" className={`eg-spray ${className}`} aria-hidden>
    <g className="eg-sway">
      <Stem a={[52, 56]} c={[120, 20]} b={[206, 30]} n={8} />
      <Stem a={[50, 58]} c={[24, 120]} b={[34, 204]} n={8} />
      <Stem a={[56, 60]} c={[110, 78]} b={[150, 122]} n={6} s={0.8} />
    </g>
    <path className="eg-line" d="M70 44 C92 30 104 14 108 4 M40 72 C24 92 12 100 2 104" />
    <Berries pts={[[108, 4], [100, 16], [112, 14], [2, 104], [14, 98], [8, 112]]} />
    <Bud x={96} y={86} r={128} />
    <Rose x={80} y={36} s={0.8} r={20} />
    <Rose x={34} y={78} s={0.72} r={-60} />
    <Rose x={50} y={48} s={1.22} />
  </svg>
);

const Sprig = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 220 60" className={`eg-sprig ${className}`} aria-hidden>
    <Stem a={[102, 34]} c={[60, 8]} b={[8, 26]} n={6} s={0.72} />
    <Stem a={[118, 34]} c={[160, 8]} b={[212, 26]} n={6} s={0.72} />
    <Rose x={110} y={32} s={0.74} />
  </svg>
);

const template: TemplateDef = {
  id: "english-garden",
  name: "English Garden",
  occasion: "wedding",
  description: "Sage and blush with hand-inked roses and eucalyptus, a wreathed monogram and an envelope that opens to falling petals.",
  tags: ["Christian", "Civil", "Floral", "Pastel"],
  className: "tpl-english-garden",
  heroVariant: "classic",
  order: 10,
  badge: "Bestseller",
  look: {
    palette: { primary: "#4d6650", accent: "#a8776b", background: "#e9ede0", surface: "#fcfaf4", text: "#3c4338", petal: "#e9bdb6" },
    headingFont: "Cormorant Garamond",
    bodyFont: "EB Garamond",
    scriptFont: "Parisienne",
    opener: "envelope",
    effect: "petals",
    locale: "en-GB",
    logoStyle: "botanical",
  },
  Decor: ({ slot, index, data }) => {
    if (slot === "page") return <div className="eg-page" />;
    if (slot === "hero") return (<><Spray className="eg-tl eg-big" /><Spray className="eg-br eg-big" /></>);
    if (slot === "card") {
      if (index === 0) return null;
      return index % 2 ? <Spray className="eg-tr" /> : <Spray className="eg-tl" />;
    }
    if (slot === "divider") return <Sprig />;
    if (slot === "opener") return <span className="eg-seal-mono"><Sprig /><span className="monogram">{monogramOf(data)}</span></span>;
    return null;
  },
};

export default template;
