import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./chuppah-modern.css";

/* Chuppah Modern: blue and silver. A tallit-striped chuppah canopy with florals over the names, and a ketubah-style
   papercut border of vines and pomegranates. */

const P = "var(--c-primary)", A = "var(--c-accent)", T = "var(--c-petal)";
const mix = (c: string, n: number) => `color-mix(in srgb, ${c} ${n}%, var(--c-surface))`;

const Posy = ({ x, y, flip }: { x: number; y: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    {[[-22, 10, -50], [-12, 22, -20], [16, 20, 30], [26, 6, 60], [-26, -4, -90], [4, 28, 5]].map(([lx, ly, r], i) => (
      <path key={i} d="M0 0 C5 -8 16 -9 22 0 C16 7 5 7 0 0 Z" transform={`translate(${lx} ${ly}) rotate(${r})`} fill={i % 2 ? mix(P, 35) : mix(A, 45)} stroke={P} strokeWidth=".6" />
    ))}
    {[[0, 0, 13, T], [-15, 6, 8.5, mix(P, 22)], [14, 9, 9.5, "var(--c-surface)"], [2, 17, 7, mix(T, 60)]].map(([cx, cy, r, f], i) => (
      <g key={i} transform={`translate(${cx} ${cy})`}>
        <circle r={r as number} fill={f as string} stroke={P} strokeWidth=".9" />
        <path d={`M${-(r as number) * 0.5} 0 A${(r as number) * 0.5} ${(r as number) * 0.5} 0 1 1 ${(r as number) * 0.3} ${(r as number) * 0.4} M${-(r as number) * 0.15} ${-(r as number) * 0.1} A${(r as number) * 0.2} ${(r as number) * 0.2} 0 1 1 ${(r as number) * 0.15} ${(r as number) * 0.1}`} fill="none" stroke={P} strokeWidth=".7" strokeLinecap="round" />
      </g>
    ))}
  </g>
);

const Canopy = () => (
  <div className="cm-chuppah">
    <i className="cm-pole cm-pole-bl" /><i className="cm-pole cm-pole-br" />
    <i className="cm-pole cm-pole-l" /><i className="cm-pole cm-pole-r" />
    <svg viewBox="0 0 300 150" className="cm-canopy" aria-hidden>
      <path d="M18 44 L52 14 H248 L282 44 Z" fill={mix(P, 14)} stroke={P} strokeWidth="1" strokeLinejoin="round" />
      <path d="M52 14 L60 44 M248 14 L240 44 M110 14 L104 44 M190 14 L196 44" stroke={P} strokeWidth=".5" opacity=".5" />
      <g className="cm-cloth">
        <path d="M18 44 H282 V66 Q271 82 260 66 Q249 82 238 66 Q227 82 216 66 Q205 82 194 66 Q183 82 172 66 Q161 82 150 66 Q139 82 128 66 Q117 82 106 66 Q95 82 84 66 Q73 82 62 66 Q51 82 40 66 Q29 82 18 66 Z" fill="var(--c-surface)" stroke={P} strokeWidth="1" strokeLinejoin="round" />
        <path d="M18 50 H282" stroke={P} strokeWidth="3.4" />
        <path d="M18 56 H282 M18 60 H282" stroke={P} strokeWidth="1" />
        {Array.from({ length: 12 }).map((_, i) => (<path key={i} d={`M${29 + i * 22} 76 v9`} stroke={A} strokeWidth="1" strokeLinecap="round" />))}
        <path d="M20 46 C34 70 30 104 20 146 C14 120 10 80 20 46 Z" fill={mix(T, 55)} stroke={P} strokeWidth=".8" opacity=".9" />
        <path d="M280 46 C266 70 270 104 280 146 C286 120 290 80 280 46 Z" fill={mix(T, 55)} stroke={P} strokeWidth=".8" opacity=".9" />
        <path d="M20 46 C60 66 100 62 150 44 C200 62 240 66 280 46" fill="none" stroke={A} strokeWidth=".8" opacity=".8" />
      </g>
      <Posy x={34} y={36} /><Posy x={266} y={36} flip />
    </svg>
    <p className="cm-kol" lang="he" dir="rtl">קול ששון וקול שמחה · קול חתן וקול כלה</p>
    <span className="cm-bsd" lang="he" dir="rtl">בס״ד</span>
    <i className="cm-ground" />
  </div>
);

const Vine = ({ className }: { className: string }) => (
  <svg className={className} aria-hidden>
    <defs>
      <pattern id="cm-vine" width="44" height="18" patternUnits="userSpaceOnUse">
        <path d="M0 9 C11 0 11 0 22 9 C33 18 33 18 44 9" fill="none" stroke={P} strokeWidth="1" />
        <path d="M11 4.5 C13 -1 20 0 21 3 C17 6 14 6 11 4.5 Z M33 13.5 C35 19 42 18 43 15 C39 12 36 12 33 13.5 Z" fill={mix(P, 45)} />
        <circle cx="22" cy="9" r="1.6" fill={A} /><circle cx="0" cy="9" r="1.6" fill={A} /><circle cx="44" cy="9" r="1.6" fill={A} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#cm-vine)" />
  </svg>
);

const Pomegranate = ({ className }: { className: string }) => (
  <svg viewBox="0 0 56 56" className={className} aria-hidden>
    <path d="M6 50 C10 38 16 30 26 26" fill="none" stroke={P} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M10 42 C2 40 0 32 4 28 C10 30 12 36 10 42 Z M16 34 C12 26 16 20 22 19 C24 25 22 31 16 34 Z" fill={mix(P, 40)} stroke={P} strokeWidth=".7" />
    <g transform="translate(36 22)">
      <path d="M0 -13 C10 -13 15 -5 15 2 C15 10 8 15 0 15 C-8 15 -15 10 -15 2 C-15 -5 -10 -13 0 -13 Z" fill={mix(T, 70)} stroke={P} strokeWidth="1.1" />
      <path d="M-5 -13 L-7 -20 L-2.5 -16 L0 -21 L2.5 -16 L7 -20 L5 -13 Z" fill={P} />
      <path d="M-6 -2 A7 9 0 0 0 6 -2 M0 -6 V10" fill="none" stroke={P} strokeWidth=".7" opacity=".7" />
      {[[-5, 4], [5, 4], [0, -1], [-3, 9], [3, 9]].map(([x, y], i) => (<circle key={i} cx={x} cy={y} r="1.5" fill={P} />))}
    </g>
  </svg>
);

const StarLine = () => (
  <svg viewBox="0 0 220 24" className="orn-divider cm-divider" aria-hidden>
    <path d="M10 12 H90 M130 12 H210" stroke={A} strokeWidth="1" />
    <path d="M110 2 L118.7 17 H101.3 Z M110 22 L101.3 7 H118.7 Z" fill="none" stroke={P} strokeWidth="1.2" strokeLinejoin="round" />
    <circle cx="94" cy="12" r="1.8" fill={P} /><circle cx="126" cy="12" r="1.8" fill={P} />
    <circle cx="10" cy="12" r="1.4" fill={A} /><circle cx="210" cy="12" r="1.4" fill={A} />
  </svg>
);

const template: TemplateDef = {
  id: "chuppah-modern",
  name: "Chuppah Modern",
  occasion: "wedding",
  description: "A modern Jewish wedding in blue and silver: your names beneath a tallit-striped chuppah with florals, framed by a ketubah-style border of vines and pomegranates.",
  tags: ["Jewish", "Modern", "Minimal"],
  className: "tpl-chuppah-modern",
  heroVariant: "split",
  order: 24,
  look: {
    palette: { primary: "#1f3d8a", accent: "#73829f", background: "#e6ecf6", surface: "#ffffff", text: "#1e2a44", petal: "#bccbee" },
    headingFont: "Tenor Sans",
    bodyFont: "Jost",
    scriptFont: "Tangerine",
    opener: "scroll",
    logoStyle: "minimal",
    effect: "stars",
    locale: "en-US",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return <div className="cm-page" />;
    if (slot === "hero") return <Canopy />;
    if (slot === "card") {
      if (section === "hero") return null;
      return (
        <>
          <Vine className="cm-vine cm-vine-t" /><Vine className="cm-vine cm-vine-b" />
          {index % 2 === 0 ? (<><Pomegranate className="cm-pom cm-pom-bl" /><Pomegranate className="cm-pom cm-pom-br" /></>) : null}
        </>
      );
    }
    if (slot === "divider") return <StarLine />;
    if (slot === "opener")
      return (
        <div className="cm-opener">
          <span className="monogram">{monogramOf(data)}</span>
          <StarLine />
        </div>
      );
    return null;
  },
};

export default template;
