import type { ReactNode } from "react";
import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./boho-desert.css";

/* Boho Desert: pampas plumes, clay arches, a low sun and dried palm fans. */

/** One pampas plume: a bowed stem feathered with soft drooping strokes. Deterministic, no randomness. */
const plume = (x0: number, y0: number, x1: number, y1: number, bow: number, key: string): ReactNode => {
  const cx = (x0 + x1) / 2 + bow, cy = (y0 + y1) / 2;
  const strokes: ReactNode[] = [];
  const N = 34;
  for (let i = 0; i < N; i++) {
    const t = 0.34 + (0.66 * i) / (N - 1);
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    const len = 30 * Math.sin(Math.PI * Math.min(1, (t - 0.3) / 0.7 + 0.12)) + 6;
    const wob = ((i * 37) % 11) - 5;
    for (const side of [-1, 1]) {
      const ex = x + side * (len * 0.4 + wob * 0.5), ey = y + len * 1.05 + wob;
      strokes.push(<path key={`${i}${side}`} className={(i + side) % 3 === 0 ? "bd-f2" : undefined} d={`M${x.toFixed(1)} ${y.toFixed(1)} Q${(x + side * len * 0.5).toFixed(1)} ${(y + len * 0.2).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`} />);
    }
  }
  return (
    <g key={key} className="bd-plume">
      <path className="bd-stalk" d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} />
      {strokes}
    </g>
  );
};

const Pampas = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 200 300" className={`bd-pampas ${className}`} aria-hidden>
    <g className="bd-sway">{plume(60, 300, 118, 26, -34, "a")}</g>
    <g className="bd-sway bd-sway2">{plume(52, 300, 44, 70, -26, "b")}</g>
    <g className="bd-sway bd-sway3">{plume(70, 300, 172, 96, -10, "c")}</g>
  </svg>
);

/** Dried palm fan. */
const Palm = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-100 -110 200 130" className={`bd-palm ${className}`} aria-hidden>
    {Array.from({ length: 13 }).map((_, i) => (
      <path key={i} d="M0 0 C-5 -34 -4 -72 0 -100 C4 -72 5 -34 0 0Z" transform={`rotate(${-78 + i * 13}) scale(${1 - Math.abs(i - 6) * 0.035})`} />
    ))}
    <path className="bd-stalk" d="M0 0 V20" />
  </svg>
);

/** Clay rainbow arch with a sun resting inside. */
const Arches = ({ className = "", sun = true }: { className?: string; sun?: boolean }) => (
  <svg viewBox="-100 -100 200 102" className={`bd-arches ${className}`} aria-hidden>
    <path className="bd-a1" d="M-90 0 V-6 A90 90 0 0 1 90 -6 V0" />
    <path className="bd-a2" d="M-70 0 V-6 A70 70 0 0 1 70 -6 V0" />
    <path className="bd-a3" d="M-50 0 V-6 A50 50 0 0 1 50 -6 V0" />
    {sun && <circle className="bd-sun" cx="0" cy="-4" r="22" />}
  </svg>
);

const Rule = () => (
  <svg viewBox="0 0 200 34" className="bd-rule" aria-hidden>
    <path className="bd-ln" d="M6 28 H70 M130 28 H194" />
    <path className="bd-disc" d="M82 28 A18 18 0 0 1 118 28Z" />
    <path className="bd-ln" d="M100 5 V1 M84 10 L81 7 M116 10 L119 7 M76 22 L72 21 M124 22 L128 21" />
  </svg>
);

const template: TemplateDef = {
  id: "boho-desert",
  name: "Boho Desert",
  occasion: "wedding",
  description: "Rust, clay and sand with swaying pampas plumes, layered arches and a low desert sun. Opens like a linen-bound journal.",
  tags: ["Civil", "Boho", "Modern"],
  className: "tpl-boho-desert",
  heroVariant: "stacked",
  order: 15,
  look: {
    palette: { primary: "#8a4528", accent: "#a8623a", background: "#e6d3bc", surface: "#f9f0e3", text: "#4b3424", petal: "#dba878" },
    headingFont: "DM Serif Display",
    bodyFont: "Josefin Sans",
    scriptFont: "Sacramento",
    opener: "book",
    effect: "fireflies",
    locale: "en-US",
    logoStyle: "minimal",
  },
  Decor: ({ slot, index, data }) => {
    if (slot === "page") return <div className="bd-page"><i className="bd-blob bd-b1" /><i className="bd-blob bd-b2" /><i className="bd-blob bd-b3" /></div>;
    if (slot === "hero") return (<><Arches className="bd-arches-hero" /><Pampas className="bd-pl" /><Pampas className="bd-pr" /></>);
    if (slot === "card") {
      if (index === 0) return null;
      return (<><Arches className="bd-arches-head" sun={false} />{index % 2 ? <Pampas className="bd-pr bd-small" /> : <Palm className="bd-palm-corner" />}</>);
    }
    if (slot === "divider") return <Rule />;
    if (slot === "opener") return <span className="bd-crest"><Arches /><span className="monogram">{monogramOf(data)}</span></span>;
    return null;
  },
};

export default template;
