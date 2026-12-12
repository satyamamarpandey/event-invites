import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./anand-karaj.css";

/* Anand Karaj: saffron and royal blue, phulkari embroidery bands, a sunburst behind Ik Onkar and a gurdwara mirrored in still water. */

const Phulkari = ({ className }: { className: string }) => (
  <svg className={className} aria-hidden>
    <defs>
      <pattern id="ak-phul" width="32" height="16" patternUnits="userSpaceOnUse">
        <rect width="32" height="16" fill="var(--c-primary)" />
        <path d="M16 1 L27 8 L16 15 L5 8 Z" fill="var(--c-accent)" />
        <path d="M16 4 L22 8 L16 12 L10 8 Z" fill="var(--c-petal)" />
        <path d="M16 6.4 L18.5 8 L16 9.6 L13.5 8 Z" fill="var(--c-surface)" />
        <path d="M0 3 L5 8 L0 13 Z M32 3 L27 8 L32 13 Z" fill="var(--c-surface)" opacity=".9" />
        <path d="M0 0 H5 L0 3 Z M32 0 H27 L32 3 Z M0 16 H5 L0 13 Z M32 16 H27 L32 13 Z" fill="var(--c-petal)" />
        <path d="M9 1 h3 l-3 2 Z M23 1 h-3 l3 2 Z M9 15 h3 l-3 -2 Z M23 15 h-3 l3 -2 Z" fill="var(--c-accent)" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#ak-phul)" />
  </svg>
);

const Field = () => (
  <svg className="ak-field" aria-hidden>
    <defs>
      <pattern id="ak-field-p" width="48" height="48" patternUnits="userSpaceOnUse">
        <g fill="var(--c-accent)">
          <path d="M24 12 L29 24 L24 36 L19 24 Z" />
          <path d="M12 24 L24 19 L36 24 L24 29 Z" opacity=".6" />
          <path d="M0 -4 L3 0 L0 4 L-3 0 Z M48 -4 L51 0 L48 4 L45 0 Z M0 44 L3 48 L0 52 L-3 48 Z M48 44 L51 48 L48 52 L45 48 Z" fill="var(--c-primary)" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#ak-field-p)" />
  </svg>
);

const Butti = ({ className }: { className: string }) => (
  <svg viewBox="-30 -30 60 60" className={className} aria-hidden>
    {[0, 90, 180, 270].map((r) => (
      <g key={r} transform={`rotate(${r})`}>
        <path d="M0 -26 L7 -15 L0 -4 L-7 -15 Z" fill="var(--c-accent)" />
        <path d="M0 -20 L3 -15 L0 -10 L-3 -15 Z" fill="var(--c-surface)" />
        <path d="M13 -19 L19 -13 L13 -7 L7 -13 Z" fill="var(--c-petal)" transform="translate(1 -1)" />
      </g>
    ))}
    <path d="M0 -4 L4 0 L0 4 L-4 0 Z" fill="var(--c-primary)" />
  </svg>
);

const GURDWARA = "M36 110 V58 C30 52 36 44 40 40 C44 44 50 52 44 58 V80 H52 V68 C46 60 54 52 62 47 C70 52 78 60 72 68 V80 H92 V60 H116 C98 46 124 28 150 12 C176 28 202 46 184 60 H208 V80 H228 V68 C222 60 230 52 238 47 C246 52 254 60 248 68 V80 H256 V58 C250 52 256 44 260 40 C264 44 270 52 264 58 V110 Z";

const Gurdwara = () => (
  <svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMax meet" className="ak-gurdwara" aria-hidden>
    <defs>
      <linearGradient id="ak-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <mask id="ak-mask"><rect x="0" y="110" width="300" height="60" fill="url(#ak-fade)" /></mask>
    </defs>
    <g fill="var(--c-primary)">
      <path d={GURDWARA} />
      <path d="M150 12 V2 M40 40 V34 M260 40 V34 M62 47 V42 M238 47 V42" stroke="var(--c-primary)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="150" cy="6" r="2.4" />
      <g fill="var(--c-surface)">
        {[104, 126, 148, 170, 192].map((x) => (<path key={x} d={`M${x - 6} 80 V70 Q${x - 6} 63 ${x} 63 Q${x + 6} 63 ${x + 6} 70 V80 Z`} transform="translate(-1 0)" />))}
        {[60, 84, 108, 132, 156, 180, 204, 228].map((x) => (<path key={x} d={`M${x} 110 V96 Q${x} 88 ${x + 6} 88 Q${x + 12} 88 ${x + 12} 96 V110 Z`} />))}
      </g>
      <path d="M20 110 H280" stroke="var(--c-accent)" strokeWidth="1.2" />
    </g>
    <g mask="url(#ak-mask)">
      <path d={GURDWARA} fill="var(--c-primary)" transform="translate(0 220) scale(1 -1)" />
    </g>
    <g stroke="var(--c-accent)" strokeWidth="1" strokeLinecap="round" opacity=".55" className="ak-ripples">
      <path d="M70 122 H120 M150 128 H215 M95 138 H135 M170 144 H200 M120 152 H160" />
    </g>
  </svg>
);

const Sun = () => (
  <div className="ak-sun">
    <svg viewBox="-100 -100 200 200" className="ak-rays" aria-hidden>
      {Array.from({ length: 36 }).map((_, i) => (
        <path key={i} d={i % 2 ? "M0 -52 L1.2 -78 L-1.2 -78 Z" : "M0 -52 L2.2 -96 L-2.2 -96 Z"} transform={`rotate(${10 * i})`} fill="var(--c-accent)" opacity={i % 2 ? 0.45 : 0.7} />
      ))}
      <circle r="47" fill="none" stroke="var(--c-accent)" strokeWidth="1" strokeDasharray="2 5" />
    </svg>
    <span className="ak-onkar" lang="pa">ੴ</span>
  </div>
);

const Divider = () => (
  <svg viewBox="0 0 220 18" className="orn-divider ak-divider" aria-hidden>
    <path d="M8 9 H70 M150 9 H212" stroke="var(--c-accent)" strokeWidth="1.2" />
    <path d="M110 1 L121 9 L110 17 L99 9 Z" fill="var(--c-primary)" />
    <path d="M110 5 L115.5 9 L110 13 L104.5 9 Z" fill="var(--c-accent)" />
    <path d="M90 4 L97 9 L90 14 L83 9 Z M130 4 L137 9 L130 14 L123 9 Z" fill="var(--c-petal)" />
    <path d="M76 6 L80 9 L76 12 L72 9 Z M144 6 L148 9 L144 12 L140 9 Z" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "anand-karaj",
  name: "Anand Karaj",
  occasion: "wedding",
  description: "Saffron and royal blue for a Sikh wedding: phulkari embroidery borders, a sunburst behind Ik Onkar and a gurdwara mirrored in still water.",
  tags: ["Sikh", "Royal", "Vintage"],
  className: "tpl-anand-karaj",
  heroVariant: "split",
  order: 20,
  look: {
    palette: { primary: "#1b2f7d", accent: "#cc7410", background: "#f5dfb6", surface: "#fffaf0", text: "#2a2740", petal: "#c2185b" },
    headingFont: "DM Serif Display",
    bodyFont: "Libre Baskerville",
    scriptFont: "Allura",
    opener: "scroll",
    logoStyle: "diamond",
    effect: "marigold",
    locale: "en-IN",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return (<div className="ak-page"><Field /></div>);
    if (slot === "hero") return (<><Sun /><Gurdwara /></>);
    if (slot === "card")
      return (
        <>
          <Phulkari className="ak-band ak-band-t" />
          <Phulkari className="ak-band ak-band-b" />
          {section !== "hero" && index % 2 === 0 && (<><Butti className="ak-butti ak-b1" /><Butti className="ak-butti ak-b2" /></>)}
        </>
      );
    if (slot === "divider") return <Divider />;
    if (slot === "opener")
      return (
        <div className="ak-opener">
          <span className="monogram">{monogramOf(data)}</span>
          <Divider />
        </div>
      );
    return null;
  },
};

export default template;
