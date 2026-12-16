import type { TemplateDef } from "../types";
import DecorBand from "@/invite/DecorBand";
import { monogramOf } from "@shared/model";
import "./walima-pearl.css";

/* Walima Pearl: ivory and rose gold, a cusped arabesque arch, jali trellis and strands of pearls. */

const PearlDefs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
    <defs>
      <radialGradient id="wp-pearl" cx="35%" cy="30%" r="75%">
        <stop offset="0" stopColor="#fff" />
        <stop offset=".55" stopColor="color-mix(in srgb, var(--c-petal) 55%, white)" />
        <stop offset="1" stopColor="color-mix(in srgb, var(--c-accent) 75%, white)" />
      </radialGradient>
    </defs>
  </svg>
);

const Jali = () => (
  <svg className="wp-jali" aria-hidden>
    <defs>
      <pattern id="wp-jali-p" width="44" height="64" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="var(--c-accent)" strokeWidth=".9">
          <path d="M22 0 C22 14 44 18 44 32 C44 46 22 50 22 64 C22 50 0 46 0 32 C0 18 22 14 22 0 Z" />
          <path d="M22 14 C22 22 34 25 34 32 C34 39 22 42 22 50 C22 42 10 39 10 32 C10 25 22 22 22 14 Z" opacity=".6" />
          <circle cx="22" cy="32" r="2" fill="var(--c-accent)" stroke="none" opacity=".6" />
          <circle cx="0" cy="0" r="2" fill="var(--c-accent)" stroke="none" opacity=".6" />
          <circle cx="44" cy="64" r="2" fill="var(--c-accent)" stroke="none" opacity=".6" />
          <circle cx="44" cy="0" r="2" fill="var(--c-accent)" stroke="none" opacity=".6" />
          <circle cx="0" cy="64" r="2" fill="var(--c-accent)" stroke="none" opacity=".6" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#wp-jali-p)" />
  </svg>
);

const ARCH = "M0 112 V72 Q2 53 22 53 Q26 37 50 37 Q56 23 82 23 Q90 12 116 12 Q138 12 150 1 Q162 12 184 12 Q210 12 218 23 Q244 23 250 37 Q274 37 278 53 Q298 53 300 72 V112";

const HeroFrame = () => (
  <div className="wp-frame">
    <svg viewBox="0 0 300 112" className="wp-arch" aria-hidden>
      <path d={`${ARCH} V0 H0 Z`} fill="color-mix(in srgb, var(--c-accent) 13%, transparent)" />
      <path d={ARCH} fill="none" stroke="var(--c-accent)" strokeWidth="1.4" />
      <path d={ARCH} fill="none" stroke="var(--c-accent)" strokeWidth=".7" opacity=".7" transform="translate(150 114) scale(.94 .93) translate(-150 -114)" />
      <path d="M0 .7 H300" stroke="var(--c-accent)" strokeWidth="1.4" />
      {[26, 274].map((x) => (
        <g key={x} transform={`translate(${x} 22)`} fill="none" stroke="var(--c-accent)" strokeWidth=".9">
          <circle r="13" />
          {Array.from({ length: 8 }).map((_, i) => (<path key={i} d="M0 -11 Q4 -6 0 -2 Q-4 -6 0 -11 Z" transform={`rotate(${45 * i})`} fill="color-mix(in srgb, var(--c-accent) 35%, transparent)" />))}
          <circle r="2.2" fill="url(#wp-pearl)" />
        </g>
      ))}
      <g className="wp-pendant">
        <path d="M150 1 V20" stroke="var(--c-accent)" strokeWidth=".8" />
        <circle cx="150" cy="23" r="3" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".4" />
        <circle cx="150" cy="30.5" r="2.2" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".4" />
        <path d="M150 34 Q156 43 150 48 Q144 43 150 34 Z" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".6" />
      </g>
    </svg>
    <div className="wp-frame-body" />
  </div>
);

const Flourish = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1" strokeLinecap="round">
      <path d="M8 8 C50 8 92 14 104 44 C108 56 98 64 90 58 C84 53 90 45 95 49" />
      <path d="M8 8 C8 50 14 92 44 104 C56 108 64 98 58 90 C53 84 45 90 49 95" />
      <path d="M8 8 C30 20 44 34 52 52" opacity=".7" />
      <g fill="color-mix(in srgb, var(--c-accent) 26%, transparent)" strokeWidth=".8">
        <path d="M34 9 Q46 -1 58 10 Q46 18 34 9 Z" /><path d="M9 34 Q-1 46 10 58 Q18 46 9 34 Z" />
        <path d="M68 13 Q82 8 90 22 Q76 24 68 13 Z" /><path d="M13 68 Q8 82 22 90 Q24 76 13 68 Z" />
        <path d="M52 52 Q66 50 70 66 Q56 68 52 52 Z" /><path d="M52 52 Q50 66 66 70" fill="none" />
      </g>
    </g>
    <circle cx="8" cy="8" r="3.6" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".5" />
    <circle cx="112" cy="50" r="2" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".5" />
    <circle cx="50" cy="112" r="2" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".5" />
  </svg>
);

const Strands = () => (
  <svg viewBox="0 0 300 44" preserveAspectRatio="xMidYMin meet" className="wp-strands" aria-hidden>
    {[{ d: 17, n: 17, r: 2.3 }, { d: 30, n: 21, r: 2.8 }].map(({ d, n, r }, k) => (
      <g key={k}>
        <path d={`M0 0 Q150 ${d * 2} 300 0`} fill="none" stroke="var(--c-accent)" strokeWidth=".5" opacity=".7" />
        {Array.from({ length: n }).map((_, i) => {
          const t = (i + 0.5) / n;
          return <circle key={i} cx={300 * t} cy={4 * d * t * (1 - t)} r={r} fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".35" />;
        })}
      </g>
    ))}
    <path d="M150 33 Q155 40 150 44 Q145 40 150 33 Z" fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".6" />
  </svg>
);

const PearlDivider = () => (
  <svg viewBox="0 0 220 20" className="orn-divider wp-divider" aria-hidden>
    <path d="M10 10 H78 M142 10 H210" stroke="var(--c-accent)" strokeWidth=".9" />
    <path d="M78 10 Q70 4 62 10 Q70 16 78 10 Z M142 10 Q150 4 158 10 Q150 16 142 10 Z" fill="color-mix(in srgb, var(--c-accent) 40%, transparent)" stroke="var(--c-accent)" strokeWidth=".7" />
    {[[88, 2.6], [97, 3.4], [110, 5], [123, 3.4], [132, 2.6]].map(([x, r]) => (<circle key={x} cx={x} cy="10" r={r} fill="url(#wp-pearl)" stroke="var(--c-accent)" strokeWidth=".5" />))}
  </svg>
);

const template: TemplateDef = {
  id: "walima-pearl",
  name: "Walima Pearl",
  occasion: "wedding",
  description: "Ivory, pearl and rose gold for a walima or reception: a cusped arabesque arch, jali trellis, draped pearl strands and flowing script names.",
  tags: ["Muslim", "Pastel", "Luxury", "Floral"],
  className: "tpl-walima-pearl",
  heroVariant: "framed",
  order: 19,
  look: {
    palette: { primary: "#7a4a44", accent: "#a9705c", background: "#efe4dc", surface: "#fffaf5", text: "#4b3a36", petal: "#eccdbf" },
    headingFont: "Playfair Display",
    bodyFont: "EB Garamond",
    scriptFont: "Alex Brush",
    opener: "envelope",
    logoStyle: "floral",
    effect: "sparkles",
    locale: "en-IN",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return (<div className="wp-page"><Jali /></div>);
    if (slot === "hero") return <HeroFrame />;
    if (slot === "card") {
      if (section === "hero") return <PearlDefs />;
      return (
        <>
          <PearlDefs />
          {index % 2 === 0 ? (<><Flourish className="wp-fl wp-fl-tl" /><Flourish className="wp-fl wp-fl-br" /></>) : <DecorBand><Strands /></DecorBand>}
        </>
      );
    }
    if (slot === "divider") return <PearlDivider />;
    if (slot === "opener")
      return (
        <div className="wp-opener">
          <PearlDefs />
          <span className="monogram">{monogramOf(data)}</span>
          <PearlDivider />
        </div>
      );
    return null;
  },
};

export default template;
