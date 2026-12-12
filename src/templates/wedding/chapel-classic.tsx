import type { TemplateDef } from "../types";
import "./chapel-classic.css";

/* Chapel Classic: ivory and dove grey, a stained-glass lancet window, a gothic arcade, doves and olive sprigs. */

const P = "var(--c-primary)", A = "var(--c-accent)", T = "var(--c-petal)";
const mix = (c: string, n: number) => `color-mix(in srgb, ${c} ${n}%, var(--c-surface))`;
const ROWS = [mix(T, 85), mix(A, 50), mix(P, 30), mix(T, 55), mix(A, 30), mix(P, 45)];
const OUTER = "M10 214 V92 C10 42 58 12 80 4 C102 12 150 42 150 92 V214 Z";
const LANCET = "M0 0 V-92 C0 -112 16 -126 26 -130 C36 -126 52 -112 52 -92 V0 Z";

const Window = () => (
  <svg viewBox="0 0 160 218" className="cc-window" aria-hidden>
    <defs>
      <clipPath id="cc-outer"><path d={OUTER} /></clipPath>
      <clipPath id="cc-lancet"><path d={LANCET} /></clipPath>
      <linearGradient id="cc-shine-g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={OUTER} fill={mix(P, 12)} />
    {[22, 86].map((x, s) => (
      <g key={x} transform={`translate(${x} 206)`}>
        <g clipPath="url(#cc-lancet)">
          {Array.from({ length: 5 }).map((_, r) => (
            <g key={r}>
              <rect x="0" y={-26 * (r + 1)} width="26" height="26" fill={ROWS[(r + s) % 6]} className="cc-pane" style={{ animationDelay: `${-(r * 1.3 + s)}s` }} />
              <rect x="26" y={-26 * (r + 1)} width="26" height="26" fill={ROWS[(r + s + 3) % 6]} className="cc-pane" style={{ animationDelay: `${-(r * 0.9 + s + 2)}s` }} />
            </g>
          ))}
          <path d="M26 -84 L44 -52 L26 -20 L8 -52 Z" fill={mix(s ? T : A, 80)} stroke={P} strokeWidth="1.2" />
          <path d="M0 -26 H52 M0 -52 H52 M0 -78 H52 M0 -104 H52 M26 0 V-130" stroke={P} strokeWidth="1.1" fill="none" />
          <circle cx="26" cy="-52" r="6" fill={mix(s ? A : T, 90)} stroke={P} strokeWidth="1.1" />
        </g>
        <path d={LANCET} fill="none" stroke={P} strokeWidth="2.2" />
      </g>
    ))}
    <g transform="translate(80 50)">
      <circle r="25" fill={mix(A, 30)} stroke={P} strokeWidth="2.2" />
      {Array.from({ length: 8 }).map((_, i) => (<path key={i} d="M0 -6 C7 -12 7 -19 0 -23 C-7 -19 -7 -12 0 -6 Z" transform={`rotate(${45 * i})`} fill={i % 2 ? mix(T, 90) : mix(P, 40)} stroke={P} strokeWidth="1" className="cc-pane" style={{ animationDelay: `${-i * 0.7}s` }} />))}
      <circle r="6" fill={mix(A, 85)} stroke={P} strokeWidth="1.1" />
    </g>
    <path d="M34 74 q6 -9 12 0 q-6 7 -12 0 Z M114 74 q6 -9 12 0 q-6 7 -12 0 Z" fill={mix(T, 80)} stroke={P} strokeWidth="1" />
    <g clipPath="url(#cc-outer)"><rect className="cc-shine" x="-80" y="0" width="70" height="218" fill="url(#cc-shine-g)" transform="skewX(-18)" /></g>
    <path d={OUTER} fill="none" stroke={P} strokeWidth="3" />
    <path d="M4 214 H156" stroke={P} strokeWidth="4" strokeLinecap="round" />
  </svg>
);

const Dove = ({ className }: { className: string }) => (
  <svg viewBox="0 0 70 50" className={`cc-dove ${className}`} aria-hidden>
    <g fill="var(--c-surface)" stroke={P} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M6 30 C2 26 2 22 4 19 C10 24 18 24 26 22 C34 20 42 18 50 22 C55 20 60 20 63 23 L67 25 L62 26 C61 32 55 38 46 40 C34 43 20 40 6 30 Z" />
      <path className="cc-wing" d="M28 24 C22 12 26 4 38 1 C37 6 42 8 41 12 C46 12 46 17 44 21 C40 26 34 27 28 24 Z" />
      <path d="M36 9 C38 13 38 17 36 21 M31 12 C33 15 33 19 31 22" fill="none" strokeWidth=".8" />
      <circle cx="58" cy="24" r=".9" fill={P} stroke="none" />
    </g>
    <g stroke={A} strokeWidth="1" fill={mix(A, 60)} strokeLinecap="round">
      <path d="M66 26 C66 32 64 38 60 44" fill="none" />
      <path d="M66 31 q5 0 6 5 q-5 0 -6 -5 Z M64 36 q-6 1 -6 6 q5 -1 6 -6 Z M63 40 q5 1 5 6 q-5 -1 -5 -6 Z" />
    </g>
  </svg>
);

const Arcade = () => (
  <svg className="cc-arcade" aria-hidden>
    <defs>
      <pattern id="cc-arc" width="34" height="34" patternUnits="userSpaceOnUse">
        <path d="M0 34 V18 C0 8 12 3 17 0 C22 3 34 8 34 18 V34" fill="none" stroke={A} strokeWidth="1" />
        <path d="M5 34 V19 C5 12 13 8 17 6 C21 8 29 12 29 19 V34" fill={mix(A, 12)} stroke={A} strokeWidth=".6" />
        <circle cx="17" cy="16" r="2.4" fill="none" stroke={A} strokeWidth=".7" />
        <circle cx="0" cy="5" r="1.5" fill={A} /><circle cx="34" cy="5" r="1.5" fill={A} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#cc-arc)" />
  </svg>
);

const Sprig = ({ className }: { className: string }) => (
  <svg viewBox="0 0 110 60" className={className} aria-hidden>
    <path d="M4 56 C30 50 64 36 104 6" fill="none" stroke={A} strokeWidth="1.1" strokeLinecap="round" />
    {[[20, 52, -30], [34, 47, 40], [48, 40, -34], [62, 32, 36], [76, 23, -38], [89, 15, 30], [102, 7, -10]].map(([x, y, r], i) => (
      <path key={i} d="M0 0 C6 -7 16 -7 22 0 C16 5 6 5 0 0 Z" transform={`translate(${x} ${y}) rotate(${r - 30})`} fill={i % 2 ? mix(P, 30) : mix(A, 45)} stroke={A} strokeWidth=".7" />
    ))}
    <circle cx="42" cy="49" r="2.4" fill={mix(P, 55)} /><circle cx="70" cy="33" r="2.4" fill={mix(P, 55)} />
  </svg>
);

const Rings = () => (
  <svg viewBox="0 0 220 24" className="orn-divider cc-divider" aria-hidden>
    <path d="M8 12 H80 M140 12 H212" stroke={A} strokeWidth="1" />
    <circle cx="103" cy="12" r="8" fill="none" stroke={A} strokeWidth="1.6" />
    <circle cx="117" cy="12" r="8" fill="none" stroke={P} strokeWidth="1.6" />
    <path d="M80 12 q-7 -7 -14 0 q7 6 14 0 Z M140 12 q7 -7 14 0 q-7 6 -14 0 Z" fill={mix(A, 50)} stroke={A} strokeWidth=".7" />
    <circle cx="8" cy="12" r="1.6" fill={A} /><circle cx="212" cy="12" r="1.6" fill={A} />
  </svg>
);

const template: TemplateDef = {
  id: "chapel-classic",
  name: "Chapel Classic",
  occasion: "wedding",
  description: "A church wedding in ivory and dove grey: a glowing stained-glass window, a gothic arcade, two doves with olive sprigs and an order-of-service book that opens.",
  tags: ["Christian", "Minimal", "Vintage"],
  className: "tpl-chapel-classic",
  heroVariant: "classic",
  order: 23,
  look: {
    palette: { primary: "#3d4b5c", accent: "#8f7847", background: "#dcdfe2", surface: "#fbfaf5", text: "#3b4047", petal: "#e6bfc7" },
    headingFont: "Bodoni Moda",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Pinyon Script",
    opener: "book",
    logoStyle: "wreath",
    effect: "petals",
    locale: "en-GB",
    blessingSymbol: "✝",
  },
  Decor: ({ slot, index, section }) => {
    if (slot === "page") return <div className="cc-page" />;
    if (slot === "hero")
      return (
        <>
          <div className="cc-glow" />
          <Window />
          <Dove className="cc-dove-l" /><Dove className="cc-dove-r" />
        </>
      );
    if (slot === "card") {
      if (section === "hero") return (<><Sprig className="cc-sprig cc-sprig-l" /><Sprig className="cc-sprig cc-sprig-r" /></>);
      return (<><Arcade />{index % 2 === 0 ? <Sprig className="cc-sprig cc-sprig-r" /> : <Sprig className="cc-sprig cc-sprig-l" />}</>);
    }
    if (slot === "divider") return <Rings />;
    return null;
  },
};

export default template;
