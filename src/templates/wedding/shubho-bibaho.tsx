import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./shubho-bibaho.css";

/* Shubho Bibaho: Bengali red and white. Hand-drawn alpona, a shola topor, paan leaves and the projapoti (butterfly) of marriage. */

const Alpona = ({ className, tone = "var(--c-primary)" }: { className: string; tone?: string }) => (
  <svg viewBox="-108 -108 216 216" className={className} aria-hidden>
    <g fill="none" stroke={tone} strokeWidth="1.6" strokeLinecap="round">
      {Array.from({ length: 24 }).map((_, i) => (<path key={`s${i}`} d="M-12.4 -94 A12.5 12.5 0 0 1 12.4 -94" transform={`rotate(${15 * i})`} />))}
      <circle r="88" />
      <circle r="82" strokeDasharray=".1 6" strokeWidth="2.6" />
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={`p${i}`} transform={`rotate(${30 * i})`}>
          <path d="M0 -76 C13 -62 13 -48 0 -36 C-13 -48 -13 -62 0 -76 Z" />
          <path d="M0 -66 C5 -58 5 -52 0 -46 C-5 -52 -5 -58 0 -66 Z" fill={tone} stroke="none" opacity=".85" />
        </g>
      ))}
      <circle r="34" />
      {Array.from({ length: 8 }).map((_, i) => (<path key={`q${i}`} d="M0 -32 C8 -24 8 -16 0 -10 C-8 -16 -8 -24 0 -32 Z" transform={`rotate(${45 * i + 22.5})`} />))}
      <circle r="9" /><circle r="3" fill={tone} />
    </g>
  </svg>
);

const Scallops = ({ className }: { className: string }) => (
  <svg className={className} aria-hidden>
    <defs>
      <pattern id="sb-scallop" width="24" height="22" patternUnits="userSpaceOnUse">
        <path d="M0 0 H24 V4 H0 Z" fill="var(--c-primary)" />
        <path d="M1 4 A11 11 0 0 0 23 4" fill="none" stroke="var(--c-primary)" strokeWidth="1.5" />
        <path d="M6 4 A6 6 0 0 0 18 4" fill="color-mix(in srgb, var(--c-primary) 22%, transparent)" stroke="var(--c-primary)" strokeWidth="1" />
        <circle cx="12" cy="18.5" r="1.5" fill="var(--c-primary)" /><circle cx="0" cy="8" r="1.4" fill="var(--c-accent)" /><circle cx="24" cy="8" r="1.4" fill="var(--c-accent)" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#sb-scallop)" />
  </svg>
);

const Paan = ({ className }: { className: string }) => (
  <svg viewBox="0 0 90 90" className={className} aria-hidden>
    {[0, 52].map((r, k) => (
      <g key={r} transform={`rotate(${r} 8 8) translate(${k ? 2 : 0} 0)`}>
        <path d="M8 8 C30 -4 62 6 70 40 C76 62 62 70 58 78 C50 64 26 66 14 46 C6 32 6 18 8 8 Z" fill={k ? "color-mix(in srgb, var(--c-primary) 10%, var(--c-surface))" : "color-mix(in srgb, var(--c-primary) 16%, var(--c-surface))"} stroke="var(--c-primary)" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M8 8 C26 28 44 52 58 78 M22 27 C34 22 46 22 58 28 M34 43 C46 40 56 42 66 48 M22 27 C20 38 22 46 26 54 M34 43 C34 52 38 60 44 66" fill="none" stroke="var(--c-accent)" strokeWidth=".9" strokeLinecap="round" />
      </g>
    ))}
    <circle cx="8" cy="8" r="3.4" fill="var(--c-primary)" />
  </svg>
);

const Topor = () => (
  <svg viewBox="0 0 140 170" className="sb-topor" aria-hidden>
    <g stroke="var(--c-primary)" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M70 20 L110 132 H30 Z" fill="var(--c-surface)" />
      {[44, 66, 88, 110].map((y, i) => {
        const w = ((y - 20) / 112) * 40;
        const n = 3 + i * 2;
        const r = w / n;
        return (
          <g key={y}>
            <path d={`M${70 - w} ${y} H${70 + w}`} strokeWidth="2" />
            {Array.from({ length: n }).map((_, k) => {
              const x = 70 - w + (2 * k + 1) * r;
              return <path key={k} d={`M${x - r} ${y} A${r} ${r} 0 0 0 ${x + r} ${y} Z`} fill={k % 2 === i % 2 ? "var(--c-primary)" : "color-mix(in srgb, var(--c-accent) 55%, var(--c-surface))"} strokeWidth=".8" />;
            })}
            <circle cx="70" cy={y - 9} r="2" fill="var(--c-accent)" stroke="none" />
          </g>
        );
      })}
      <path d="M24 132 H116 L120 144 H20 Z" fill="var(--c-primary)" />
      <path d="M28 138 H112" stroke="var(--c-surface)" strokeWidth="1.2" strokeDasharray=".1 5" />
      <path d="M70 20 V14" />
      <circle cx="70" cy="9" r="6" fill="var(--c-accent)" stroke="none" />
      <circle cx="59" cy="16" r="3.4" fill="var(--c-surface)" /><circle cx="81" cy="16" r="3.4" fill="var(--c-surface)" />
      {[-1, 1].map((s) => (
        <g key={s} className="sb-tassel" style={{ transformOrigin: `${70 + s * 46}px 144px`, animationDelay: `${s * 0.4}s` }}>
          <path d={`M${70 + s * 46} 144 V158`} strokeWidth="1" />
          <circle cx={70 + s * 46} cy="152" r="2.4" fill="var(--c-surface)" strokeWidth="1" />
          <path d={`M${70 + s * 46 - 4} 158 h8 l-1.5 9 h-5 Z`} fill="var(--c-accent)" stroke="none" />
          <path d={`M${70 + s * 30} 144 V152`} strokeWidth="1" /><circle cx={70 + s * 30} cy="155" r="2.6" fill="var(--c-primary)" stroke="none" />
        </g>
      ))}
    </g>
  </svg>
);

const Projapoti = () => (
  <svg viewBox="0 0 220 30" className="orn-divider sb-divider" aria-hidden>
    <path d="M8 15 H82 M138 15 H212" stroke="var(--c-primary)" strokeWidth="1" strokeDasharray=".1 5" strokeLinecap="round" />
    <g className="sb-fly" stroke="var(--c-primary)" strokeWidth="1.1" strokeLinejoin="round">
      {[1, -1].map((s) => (
        <g key={s} transform={`translate(110 15) scale(${s} 1)`}>
          <path d="M1 -1 C8 -16 24 -15 22 -4 C21 2 10 3 1 1 Z" fill="color-mix(in srgb, var(--c-primary) 85%, transparent)" />
          <path d="M1 1 C8 2 18 6 14 12 C10 16 3 10 1 3 Z" fill="var(--c-accent)" />
          <circle cx="14" cy="-6" r="2.2" fill="var(--c-surface)" stroke="none" />
          <path d="M.6 -3 Q4 -11 8 -12" fill="none" strokeWidth=".8" />
        </g>
      ))}
      <path d="M110 10 V21" strokeWidth="2.2" strokeLinecap="round" />
    </g>
    <circle cx="88" cy="15" r="2.2" fill="var(--c-accent)" /><circle cx="132" cy="15" r="2.2" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "shubho-bibaho",
  name: "Shubho Bibaho",
  occasion: "wedding",
  description: "Bengali red and white: hand-painted alpona wheels, a shola topor above the names, paan leaves, scalloped borders and a fluttering projapoti.",
  tags: ["Bengali", "Hindu", "Vintage", "Floral"],
  className: "tpl-shubho-bibaho",
  heroVariant: "stacked",
  order: 22,
  look: {
    palette: { primary: "#b01321", accent: "#b8862b", background: "#96101b", surface: "#fffcf5", text: "#3b1d1c", petal: "#e0283a" },
    headingFont: "Yeseva One",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Sacramento",
    opener: "fade",
    logoStyle: "seal",
    effect: "roses",
    locale: "en-IN",
    blessingSymbol: "শুভ বিবাহ",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page")
      return (
        <div className="sb-page">
          <Alpona className="sb-wheel sb-wheel-1" tone="var(--c-surface)" />
          <Alpona className="sb-wheel sb-wheel-2" tone="var(--c-surface)" />
        </div>
      );
    if (slot === "hero") return (<><Alpona className="sb-halo" /><Topor /></>);
    if (slot === "card")
      return (
        <>
          <Scallops className="sb-scallops sb-scallops-t" /><Scallops className="sb-scallops sb-scallops-b" />
          {section === "hero" || section === "blessing" || section === "closing" ? (<><Paan className="sb-paan sb-paan-l" /><Paan className="sb-paan sb-paan-r" /></>) : index % 2 === 0 ? <Alpona className="sb-corner sb-corner-r" /> : <Alpona className="sb-corner sb-corner-l" />}
        </>
      );
    if (slot === "divider") return <Projapoti />;
    if (slot === "opener")
      return (
        <div className="sb-opener">
          <Alpona className="sb-opener-wheel" />
          <span className="monogram">{monogramOf(data)}</span>
        </div>
      );
    return null;
  },
};

export default template;
