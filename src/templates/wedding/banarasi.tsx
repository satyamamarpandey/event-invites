import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./banarasi.css";

const GOLD = "url(#bn-gold)";
const KERI = "M0 9 C-8 5 -8 -6 -1 -10 C5 -13 10 -7 7 -3 C5 0 1 -2 3 -5 C6 1 6 7 0 9Z";

const Defs = () => (
  <defs>
    <linearGradient id="bn-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--c-accent)" />
      <stop offset=".5" stopColor="var(--c-primary)" />
      <stop offset="1" stopColor="var(--c-accent)" />
    </linearGradient>
    {/* zari border: woven band, diamond flowers and temple teeth */}
    <pattern id="bn-zari" width="36" height="54" patternUnits="userSpaceOnUse">
      <rect width="36" height="4" fill={GOLD} />
      <rect y="6" width="36" height="1.2" fill="var(--c-accent)" />
      <rect y="9" width="36" height="26" fill={GOLD} />
      <path d="M18 11.5 L26.5 22 L18 32.5 L9.500 22Z" fill="var(--c-surface)" />
      <path d="M18 15 L23.500 22 L18 29 L12.500 22Z" fill="none" stroke="var(--c-primary)" strokeWidth=".8" />
      <circle cx="18" cy="22" r="2.2" fill="var(--c-primary)" />
      <circle cx="0" cy="22" r="2.6" fill="var(--c-surface)" /><circle cx="36" cy="22" r="2.6" fill="var(--c-surface)" />
      <circle cx="0" cy="13" r="1.1" fill="var(--c-surface)" /><circle cx="36" cy="13" r="1.1" fill="var(--c-surface)" />
      <circle cx="0" cy="31" r="1.1" fill="var(--c-surface)" /><circle cx="36" cy="31" r="1.1" fill="var(--c-surface)" />
      <rect y="37" width="36" height="1.2" fill="var(--c-accent)" />
      <path d="M0 41 H36 L27 53 L18 41 L9 53Z" fill={GOLD} />
    </pattern>
    {/* scattered keri butis, half-drop repeat */}
    <pattern id="bn-buti" width="56" height="64" patternUnits="userSpaceOnUse">
      <path d={KERI} transform="translate(14 16)" fill="var(--c-accent)" />
      <path d={KERI} transform="translate(42 48) scale(-1 1)" fill="var(--c-accent)" />
      <circle cx="42" cy="14" r="1" fill="var(--c-accent)" /><circle cx="14" cy="46" r="1" fill="var(--c-accent)" />
    </pattern>
  </defs>
);

const Weave = ({ hero }: { hero?: boolean }) => (
  <>
    <svg className="bn-buti" width="100%" height="100%" aria-hidden><Defs /><rect width="100%" height="100%" fill="url(#bn-buti)" /></svg>
    <svg className={`bn-band bn-band-t ${hero ? "bn-band-lg" : ""}`} width="100%" height="54" aria-hidden><Defs /><rect width="100%" height="54" fill="url(#bn-zari)" /></svg>
    <svg className={`bn-band bn-band-b ${hero ? "bn-band-lg" : ""}`} width="100%" height="54" aria-hidden><Defs /><rect width="100%" height="54" fill="url(#bn-zari)" /></svg>
    <div className="bn-sheen" />
  </>
);

const Chakra = () => (
  <svg viewBox="-120 -120 240 240" className="bn-chakra" aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1">
      <circle r="116" /><circle r="110" strokeDasharray="1 5" strokeWidth="2.4" strokeLinecap="round" />
      <circle r="62" /><circle r="30" />
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={KERI} transform={`rotate(${30 * i}) translate(0 -86) scale(2.1)`} fill="color-mix(in srgb, var(--c-accent) 18%, transparent)" strokeWidth=".5" />)}
      {Array.from({ length: 12 }).map((_, i) => <path key={`p${i}`} d="M0 -32 C10 -42 10 -52 0 -60 C-10 -52 -10 -42 0 -32Z" transform={`rotate(${30 * i + 15})`} />)}
      {Array.from({ length: 8 }).map((_, i) => <path key={`q${i}`} d="M0 -8 C7 -14 7 -22 0 -28 C-7 -22 -7 -14 0 -8Z" transform={`rotate(${45 * i})`} />)}
    </g>
    <circle r="5" fill="var(--c-accent)" />
  </svg>
);

const Divider = () => (
  <svg viewBox="0 0 220 26" className="bn-divider" aria-hidden>
    <Defs />
    <path d="M0 13H78M142 13H220" stroke="var(--c-accent)" strokeWidth="1" />
    <path d="M10 10H70M150 10H210" stroke="var(--c-accent)" strokeWidth=".5" opacity=".6" />
    <path d={KERI} transform="translate(96 13) rotate(-90)" fill={GOLD} />
    <path d={KERI} transform="translate(124 13) rotate(90) scale(-1 1)" fill={GOLD} />
    <path d="M110 6 L115 13 L110 20 L105 13Z" fill="var(--c-petal)" stroke="var(--c-primary)" strokeWidth=".8" />
  </svg>
);

const template: TemplateDef = {
  id: "banarasi",
  name: "Banarasi",
  occasion: "wedding",
  description: "Royal purple silk woven with zari borders and keri butis, gold-foil names and a brocade curtain that parts on tap.",
  tags: ["Hindu", "Royal", "Luxury", "Dark"],
  className: "tpl-banarasi",
  heroVariant: "classic",
  order: 4,
  look: {
    palette: { primary: "#ecd08a", accent: "#c79d45", background: "#220a30", surface: "#43165a", text: "#f4e8d6", petal: "#e0559f" },
    headingFont: "Cinzel Decorative",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Allura",
    opener: "curtain",
    effect: "sparkles",
    locale: "en-IN",
    logoStyle: "crest",
    logoFont: "Cinzel",
    blessingSymbol: "श्री",
  },
  Decor: ({ slot, section, data }) => {
    if (slot === "page") return <div className="bn-page" />;
    if (slot === "card") return <Weave hero={section === "hero"} />;
    if (slot === "hero") return <Chakra />;
    if (slot === "divider") return <Divider />;
    if (slot === "opener") return <div className="bn-open"><span className="monogram">{monogramOf(data)}</span><Divider /></div>;
    return null;
  },
};

export default template;
