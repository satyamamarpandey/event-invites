import type { ReactNode } from "react";
import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./winter-frost.css";

/* Winter Frost: pale ice cards against a deep winter dusk. Cut-crystal snowflakes, icicles and frosted pine. */

/** Six-armed snowflake. `v` picks one of three crystal shapes. */
const Flake = ({ className = "", v = 0 }: { className?: string; v?: number }) => {
  const arm = [
    "M0 0 V-46 M0 -16 L-9 -25 M0 -16 L9 -25 M0 -30 L-11 -41 M0 -30 L11 -41 M0 -46 L-4 -50 M0 -46 L4 -50",
    "M0 0 V-46 M0 -12 L-7 -19 M0 -12 L7 -19 M-8 -30 L0 -38 L8 -30 L0 -22Z M0 -46 L-5 -41 M0 -46 L5 -41",
    "M0 0 V-44 M0 -22 L-12 -34 M0 -22 L12 -34 M0 -34 L-6 -40 M0 -34 L6 -40 M-3 -8 L0 -11 L3 -8",
  ][v % 3];
  return (
    <svg viewBox="-52 -52 104 104" className={`wf-flake ${className}`} aria-hidden>
      {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d={arm} transform={`rotate(${a})`} />)}
      <path d="M0 -7 L6 -3.5 V3.5 L0 7 L-6 3.5 V-3.5Z" />
    </svg>
  );
};

/** Icicle fringe along the top edge of a card. */
const Icicles = () => {
  const lens = [22, 40, 16, 30, 54, 20, 34, 14, 46, 24, 18, 38, 28, 50, 16, 32, 22, 42, 14, 26];
  const w = 400 / lens.length;
  let d = "M0 0";
  lens.forEach((l, i) => { d += ` Q${(i * w + w * 0.3).toFixed(1)} 6 ${(i * w + w / 2).toFixed(1)} ${l} Q${(i * w + w * 0.7).toFixed(1)} 6 ${((i + 1) * w).toFixed(1)} 0`; });
  return (
    <svg viewBox="0 0 400 56" preserveAspectRatio="none" className="wf-icicles" aria-hidden>
      <defs><linearGradient id="wf-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c-petal)" /><stop offset="1" stopColor="var(--c-petal)" stopOpacity=".15" /></linearGradient></defs>
      <path d={`${d}Z`} fill="url(#wf-ice)" />
      <path d={d} className="wf-ice-line" />
    </svg>
  );
};

/** Frosted pine bough growing from the bottom-left corner. */
const Pine = ({ className = "" }: { className?: string }) => {
  const twig = (x0: number, y0: number, x1: number, y1: number, k: string): ReactNode => {
    const n = 20, out: ReactNode[] = [];
    const ang = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, L = 14 - t * 6;
      for (const s of [-1, 1]) {
        const a = ang + s * 0.55;
        out.push(<line key={`${i}${s}`} x1={x.toFixed(1)} y1={y.toFixed(1)} x2={(x + Math.cos(a) * L).toFixed(1)} y2={(y + Math.sin(a) * L).toFixed(1)} />);
      }
    }
    return <g key={k}><line className="wf-twig" x1={x0} y1={y0} x2={x1} y2={y1} />{out}</g>;
  };
  return (
    <svg viewBox="0 0 180 150" className={`wf-pine ${className}`} aria-hidden>
      {twig(0, 150, 150, 54, "a")}
      {twig(40, 124, 74, 30, "b")}
      {twig(70, 105, 160, 122, "c")}
      {twig(0, 150, 26, 60, "d")}
      <g className="wf-berries"><circle cx="46" cy="118" r="4.2" /><circle cx="56" cy="124" r="3.4" /><circle cx="50" cy="129" r="3" /></g>
    </svg>
  );
};

const Rule = () => (
  <span className="wf-rule" aria-hidden><i /><Flake v={1} /><i /></span>
);

const template: TemplateDef = {
  id: "winter-frost",
  name: "Winter Frost",
  occasion: "wedding",
  description: "Ice-pale cards on a winter dusk: cut-crystal snowflakes, an icicle fringe, frosted pine and a silver-ribboned box that opens to snowfall.",
  tags: ["Christian", "Civil", "Luxury", "Pastel"],
  className: "tpl-winter-frost",
  heroVariant: "split",
  order: 16,
  look: {
    palette: { primary: "#234566", accent: "#4f7494", background: "#1c3352", surface: "#f5fafe", text: "#25374b", petal: "#c3dcee" },
    headingFont: "Playfair Display",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Tangerine",
    opener: "box",
    effect: "snow",
    locale: "en-GB",
    logoStyle: "diamond",
  },
  Decor: ({ slot, index, data }) => {
    if (slot === "page") return (
      <div className="wf-page">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <Flake key={i} v={i} className={`wf-drift wf-d${i}`} />)}
      </div>
    );
    if (slot === "hero") return (<><Icicles /><Flake className="wf-halo" v={0} /><Flake className="wf-s1 wf-twinkle" v={0} /><Flake className="wf-s2 wf-twinkle" v={2} /><Pine className="wf-pine-l" /><Pine className="wf-pine-r" /></>);
    if (slot === "card") {
      if (index === 0) return null;
      return (<><Icicles /><Flake className="wf-c1 wf-twinkle" v={index} /><Flake className="wf-c2 wf-twinkle" v={index + 1} />{index % 3 === 0 && <Pine className="wf-pine-r wf-pine-sm" />}</>);
    }
    if (slot === "divider") return <Rule />;
    if (slot === "opener") return <span className="monogram">{monogramOf(data)}</span>;
    return null;
  },
};

export default template;
