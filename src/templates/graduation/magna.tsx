import type { TemplateDef } from "../types";
import "./magna.css";

/* Olive branch: a curved stem with paired leaves and fruit */
const Olive = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 130 150" className={`mg-olive ${className}`} aria-hidden>
    <path d="M118 146 C 96 110, 60 70, 10 8" fill="none" stroke="var(--c-accent)" strokeWidth="1.1" strokeLinecap="round" />
    <g fill="var(--c-accent)">
      {[[108, 130], [96, 112], [83, 95], [69, 78], [55, 61], [41, 44], [27, 27]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 0 C 5 -9, 20 -12, 30 -6 C 22 2, 8 4, 0 0 Z" transform={`rotate(${-88 - i * 2}) scale(${1 - i * 0.07})`} opacity=".9" />
          <path d="M0 0 C 5 -9, 20 -12, 30 -6 C 22 2, 8 4, 0 0 Z" transform={`rotate(${-170 + i * 2}) scale(${1 - i * 0.07} ${-(1 - i * 0.07)})`} opacity=".6" />
        </g>
      ))}
      <path d="M10 8 C 6 -2, 14 -6, 18 0 C 18 6, 14 9, 10 8 Z" />
    </g>
    <g fill="var(--c-primary)"><ellipse cx="94" cy="92" rx="4" ry="5.4" /><ellipse cx="52" cy="80" rx="3.6" ry="5" /><ellipse cx="62" cy="40" rx="3.4" ry="4.6" /></g>
  </svg>
);

/* Crest shield holding the graduate's initial */
const Crest = () => (
  <svg viewBox="-60 -70 120 140" className="mg-crest" aria-hidden>
    <path d="M-44 -52 H44 V4 C 44 34, 22 52, 0 62 C -22 52, -44 34, -44 4 Z" fill="var(--c-surface)" stroke="var(--c-accent)" strokeWidth="1.4" />
    <path d="M-38 -46 H38 V4 C 38 30, 19 46, 0 55 C -19 46, -38 30, -38 4 Z" fill="none" stroke="var(--c-accent)" strokeWidth=".7" opacity=".7" />
    <path d="M-44 -62 H44" stroke="var(--c-accent)" strokeWidth="1.4" /><path d="M-30 -68 H30" stroke="var(--c-accent)" strokeWidth=".8" />
    {[-30, 0, 30].map((x) => <path key={x} d="M0 -8 L1.8 -2.4 L7.6 -2.4 L2.9 1.1 L4.7 6.6 L0 3.2 L-4.7 6.6 L-2.9 1.1 L-7.6 -2.4 L-1.8 -2.4 Z" transform={`translate(${x} -60) scale(.55)`} fill="var(--c-primary)" />)}
  </svg>
);

const Tassel = () => (
  <svg viewBox="0 0 40 150" className="mg-tassel" aria-hidden>
    <path d="M20 0 V84" stroke="var(--c-accent)" strokeWidth="1.4" />
    <circle cx="20" cy="88" r="6" fill="var(--c-accent)" />
    <path d="M14 93 H26 L27 100 H13 Z" fill="var(--c-primary)" />
    {[-7, -3.5, 0, 3.5, 7].map((d) => <path key={d} d={`M${20 + d * 0.9} 100 Q ${20 + d * 1.2} 124 ${20 + d * 1.5} 146`} stroke="var(--c-accent)" strokeWidth="1.7" strokeLinecap="round" fill="none" />)}
  </svg>
);

const Curl = ({ pos }: { pos: string }) => (
  <svg viewBox="0 0 70 70" className={`mg-curl mg-curl-${pos}`} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1" strokeLinecap="round">
      <path d="M2 68 V20 C 2 8, 8 2, 20 2 H68" />
      <path d="M2 30 C 14 30, 22 24, 22 14 C 22 8, 14 6, 12 12 C 11 16, 15 18, 17 15" />
      <path d="M30 2 C 30 14, 24 22, 14 22" opacity=".6" />
    </g>
    <circle cx="26" cy="26" r="2" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "magna",
  name: "Magna Cum Laude",
  occasion: "graduation",
  description: "Quietly grand: deep emerald with champagne gold, a crest holding the graduate's initial, olive branches, a hanging tassel and a wax-sealed envelope.",
  tags: ["Dark", "Luxury", "Minimal"],
  className: "tpl-magna",
  heroVariant: "framed",
  order: 3,
  look: {
    palette: { primary: "#ecd9a6", accent: "#c3a05a", background: "#0c211b", surface: "#143026", text: "#efe8d6", petal: "#f0dca0" },
    headingFont: "Italiana",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Allura",
    opener: "envelope",
    effect: "sparkles",
    locale: "en-GB",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return <div className="mg-page" />;
    if (slot === "hero") return (<><Crest /><span className="mg-mono">{(data.monogram || data.name1 || "").trim().charAt(0)}</span><Olive className="mg-olive-l" /><Olive className="mg-olive-r" /><Tassel /></>);
    if (slot === "card") {
      const c = <><Curl pos="tl" /><Curl pos="tr" /><Curl pos="bl" /><Curl pos="br" /></>;
      if (section === "hero") return c;
      if (section === "closing") return <>{c}<Olive className="mg-olive-cl" /><Olive className="mg-olive-cr" /></>;
      return <>{c}<Olive className={index % 2 ? "mg-olive-bg mg-olive-bgr" : "mg-olive-bg"} /></>;
    }
    if (slot === "divider") return (
      <svg viewBox="-100 -10 200 20" className="orn-divider mg-div" aria-hidden>
        <path d="M-92 0 H-22 M22 0 H92" stroke="var(--c-accent)" strokeWidth=".9" />
        <path d="M0 -8 L8 0 L0 8 L-8 0 Z" fill="none" stroke="var(--c-accent)" strokeWidth="1" /><path d="M0 -4 L4 0 L0 4 L-4 0 Z" fill="var(--c-primary)" />
        <circle cx="-15" r="1.6" fill="var(--c-accent)" /><circle cx="15" r="1.6" fill="var(--c-accent)" />
        <path d="M-92 0 l-5 -3 v6 Z M92 0 l5 -3 v6 Z" fill="var(--c-accent)" />
      </svg>
    );
    return null;
  },
};

export default template;
