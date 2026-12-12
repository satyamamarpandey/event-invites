import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./mehendi-bagh.css";

const G = "var(--c-accent)";

/* multi-foil (cusped) arch: little outward scallops strung along a curve */
const foils = (pts: [number, number][]) =>
  pts.map(([x, y], i) => {
    if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const [px, py] = pts[i - 1];
    const r = (Math.hypot(x - px, y - py) * 0.56).toFixed(1);
    return `A${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");

const semi = (r: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - (Math.PI * i) / n;
    return [150 + r * Math.cos(a), 150 - r * Math.sin(a)];
  });
const shallow: [number, number][] = Array.from({ length: 10 }, (_, i) => {
  const t = i / 9;
  return [8 + 284 * t, 44 - 34 * Math.pow(Math.sin(Math.PI * t), 0.55)];
});

const Jaali = ({ id, className }: { id: string; className: string }) => (
  <svg className={className} width="100%" height="100%" aria-hidden>
    <defs>
      <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse">
        <g fill="none" stroke={G} strokeWidth="1">
          <path d="M22 3 L41 22 L22 41 L3 22Z" />
          <rect x="8.6" y="8.6" width="26.8" height="26.8" />
          <circle cx="22" cy="22" r="5.5" />
          <path d="M0 0L8.6 8.6M44 0L35.4 8.6M0 44L8.6 35.4M44 44L35.4 35.4M22 0V3M22 41V44M0 22H3M41 22H44" />
        </g>
        <circle cx="22" cy="22" r="1.6" fill={G} />
        <circle cx="0" cy="0" r="2" fill={G} /><circle cx="44" cy="0" r="2" fill={G} /><circle cx="0" cy="44" r="2" fill={G} /><circle cx="44" cy="44" r="2" fill={G} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

const Buta = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 44 60" className={className} aria-hidden>
    <g fill="none" stroke={G} strokeWidth="1.3" strokeLinecap="round">
      <path d="M21 57 C3 47 2 24 14 12 C23 3 38 6 37 17 C36 26 25 26 25 18 C31 32 35 48 21 57Z" fill="color-mix(in srgb, var(--c-accent) 14%, transparent)" />
      <path d="M21 49 C10 42 9 27 16 19 C19 30 26 38 21 49Z" />
      <path d="M21 57 V60" />
    </g>
    <g fill={G}>
      <circle cx="17" cy="34" r="1.6" /><circle cx="30" cy="13" r="1.5" />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={5 + i * 1.2 + (i > 2 ? (i - 2) * 3 : 0)} cy={40 - i * 6.2} r="1.1" transform={`translate(-3 0)`} opacity=".8" />)}
    </g>
  </svg>
);

const Flower = ({ r = 7 }: { r?: number }) => (
  <g>
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={i} d={`M0 0 C${r * 0.45} ${-r * 0.4} ${r * 0.45} ${-r} 0 ${-r * 1.25} C${-r * 0.45} ${-r} ${-r * 0.45} ${-r * 0.4} 0 0Z`} transform={`rotate(${45 * i})`} fill="var(--c-petal)" stroke={G} strokeWidth=".6" />
    ))}
    <circle r={r * 0.3} fill={G} />
  </g>
);

const Top = () => (
  <svg viewBox="0 0 300 50" preserveAspectRatio="none" className="mb-top" aria-hidden>
    <path d={`M0 0H300V50H292V44 ${foils(shallow.slice().reverse()).replace("M", "L").replace(/0 0 1/g, "0 0 0")} V50H0Z`} fill="var(--c-primary)" />
    <path d={foils(shallow)} fill="none" stroke={G} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    <g fill={G}><circle cx="22" cy="14" r="2.4" /><circle cx="278" cy="14" r="2.4" /><circle cx="150" cy="5" r="0" /></g>
    <path d="M12 14h5M27 14h5M22 4v5M22 19v5M268 14h5M283 14h5M278 4v5M278 19v5" stroke={G} strokeWidth="1" vectorEffect="non-scaling-stroke" />
  </svg>
);

const HeroArch = () => (
  <>
    <Jaali id="mb-jh" className="mb-herojaali" />
    <div className="mb-panel" />
    <svg viewBox="0 0 300 150" className="mb-heroarch" aria-hidden>
      <path d={foils(semi(136, 13))} fill="none" stroke={G} strokeWidth="1.4" />
      <path d={foils(semi(128, 13))} fill="none" stroke={G} strokeWidth=".6" opacity=".6" />
    </svg>
    <svg viewBox="0 0 30 74" className="mb-lamp" aria-hidden>
      <path d="M15 0V30" stroke={G} strokeWidth="1" strokeDasharray="2 2" />
      <path d="M15 28 L19 34 H11Z M9 34 H21 C26 42 25 54 15 60 C5 54 4 42 9 34Z" fill="color-mix(in srgb, var(--c-petal) 55%, transparent)" stroke={G} strokeWidth="1.2" />
      <path d="M15 34V60M10.5 36C8.5 44 9.5 52 15 60M19.5 36C21.5 44 20.5 52 15 60" fill="none" stroke={G} strokeWidth=".7" />
      <path d="M15 60V66M12 69 15 66 18 69 15 73Z" fill={G} stroke={G} strokeWidth=".8" />
      <circle className="mb-flame" cx="15" cy="47" r="5" fill="var(--c-petal)" />
    </svg>
  </>
);

const Divider = () => (
  <svg viewBox="0 0 220 34" className="mb-divider" aria-hidden>
    <path d="M0 17H62M158 17H220" stroke={G} strokeWidth="1" />
    <g fill="none" stroke={G} strokeWidth="1.2">
      <path d="M92 17 C82 5 66 8 68 18 C69 25 79 25 79 19 C84 26 88 24 92 17Z" />
      <path d="M128 17 C138 5 154 8 152 18 C151 25 141 25 141 19 C136 26 132 24 128 17Z" />
    </g>
    <g transform="translate(110 17)"><Flower r={8} /></g>
    <circle cx="62" cy="17" r="2" fill={G} /><circle cx="158" cy="17" r="2" fill={G} />
  </svg>
);

const template: TemplateDef = {
  id: "mehendi-bagh",
  name: "Mehendi Bagh",
  occasion: "wedding",
  description: "A Mughal garden at dusk: emerald and gold jaali lattice, cusped arches, paisley butas and a glowing lamp.",
  tags: ["Hindu", "Muslim", "Royal", "Luxury"],
  className: "tpl-mehendi-bagh",
  heroVariant: "arch",
  order: 2,
  badge: "New",
  look: {
    palette: { primary: "#17493a", accent: "#b48d3e", background: "#0f3329", surface: "#f8f2e0", text: "#2c3a31", petal: "#e9a23b" },
    headingFont: "Marcellus",
    bodyFont: "EB Garamond",
    scriptFont: "Pinyon Script",
    opener: "scroll",
    effect: "marigold",
    locale: "en-IN",
    logoStyle: "arch",
    logoFont: "Marcellus",
    blessingSymbol: "ॐ",
  },
  Decor: ({ slot, section, index, data }) => {
    if (slot === "page") return <div className="mb-page"><Jaali id="mb-jp" className="mb-pagejaali" /></div>;
    if (slot === "hero") return <HeroArch />;
    if (slot === "card") return section === "hero" ? null : (<><Top />{index % 2 === 0 && <><Buta className="mb-buta mb-buta-l" /><Buta className="mb-buta mb-buta-r" /></>}</>);
    if (slot === "divider") return <Divider />;
    if (slot === "opener") return <div className="mb-open"><Buta className="mb-open-buta" /><span className="monogram">{monogramOf(data)}</span><Buta className="mb-open-buta mb-flip" /></div>;
    return null;
  },
};

export default template;
