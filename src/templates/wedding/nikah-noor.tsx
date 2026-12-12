import type { TemplateDef } from "../types";
import { monogramOf } from "@shared/model";
import "./nikah-noor.css";

/* Nikah Noor: emerald night, gold girih lattice, hanging fanoos lanterns and a crescent over a mihrab arch. */

const star = (R: number, r: number, n = 8, rot = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n + rot;
    const d = i % 2 ? r : R;
    return `${i ? "L" : "M"}${(Math.sin(a) * d).toFixed(2)} ${(-Math.cos(a) * d).toFixed(2)}`;
  }).join(" ") + " Z";

const Lattice = ({ id, className }: { id: string; className: string }) => (
  <svg className={className} aria-hidden>
    <defs>
      <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="var(--c-accent)" strokeWidth=".8">
          <path d={star(15, 11.2)} transform="translate(28 28)" />
          <rect x="-5" y="-5" width="10" height="10" transform="translate(28 28) rotate(45)" />
          <path d="M28 0 V13 M28 43 V56 M0 28 H13 M43 28 H56" />
          <path d="M0 0 L10 10 M56 0 L46 10 M0 56 L10 46 M56 56 L46 46" />
          <path d="M17.4 17.4 L10 10 M38.6 17.4 L46 10 M17.4 38.6 L10 46 M38.6 38.6 L46 46" />
          <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" />
          <rect x="-7" y="-7" width="14" height="14" transform="translate(56 0) rotate(45)" />
          <rect x="-7" y="-7" width="14" height="14" transform="translate(0 56) rotate(45)" />
          <rect x="-7" y="-7" width="14" height="14" transform="translate(56 56) rotate(45)" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

const Rosette = ({ className }: { className: string }) => (
  <svg viewBox="-100 -100 200 200" className={className} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1">
      <path d={star(96, 74, 16)} />
      <path d={star(78, 60, 8)} />
      <path d={star(78, 60, 8, Math.PI / 8)} />
      <circle r="52" strokeDasharray="1.5 5" />
      <path d={star(44, 33, 8)} strokeWidth="1.4" />
      <path d={star(26, 12, 8, Math.PI / 8)} />
      <circle r="5" fill="var(--c-accent)" />
    </g>
  </svg>
);

const Corner = ({ className }: { className: string }) => (
  <svg viewBox="0 0 60 60" className={className} aria-hidden>
    <g fill="none" stroke="var(--c-accent)" strokeWidth="1">
      <path d={star(20, 15)} transform="translate(22 22)" fill="color-mix(in srgb, var(--c-accent) 14%, transparent)" />
      <path d={star(9, 4.5)} transform="translate(22 22)" fill="var(--c-accent)" stroke="none" />
      <path d="M44 22 H60 M22 44 V60" />
      <circle cx="50" cy="22" r="1.6" fill="var(--c-accent)" />
      <circle cx="22" cy="50" r="1.6" fill="var(--c-accent)" />
    </g>
  </svg>
);

const Lantern = ({ className, delay }: { className: string; delay: number }) => (
  <svg viewBox="0 0 40 150" className={`nn-lantern ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden>
    <path d="M20 0 V56" stroke="var(--c-accent)" strokeWidth="1" strokeDasharray="3 2" />
    <circle cx="20" cy="59" r="3" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
    <ellipse className="nn-glow" cx="20" cy="92" rx="19" ry="26" fill="var(--c-petal)" />
    <path d="M12 72 Q20 58 28 72 Z" fill="var(--c-accent)" />
    <path d="M9 72 H31 L35 84 L30 110 H10 L5 84 Z" fill="color-mix(in srgb, var(--c-petal) 55%, transparent)" stroke="var(--c-accent)" strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M20 72 V110 M5 84 H35 M9 72 L20 84 L31 72 M10 110 L20 84 L30 110" fill="none" stroke="var(--c-accent)" strokeWidth=".8" />
    <path d="M12 110 H28 L24 118 H16 Z" fill="var(--c-accent)" />
    <path d="M20 118 V132" stroke="var(--c-accent)" strokeWidth="1" />
    <path d={star(5, 2.4)} transform="translate(20 136)" fill="var(--c-accent)" />
  </svg>
);

const Crescent = ({ className }: { className: string }) => (
  <svg viewBox="0 0 60 60" className={className} aria-hidden>
    <path d="M40 8 A24 24 0 1 0 52 44 A19 19 0 1 1 40 8 Z" fill="var(--c-accent)" />
    <path d={star(6.5, 2.7, 5)} transform="translate(41 27)" fill="var(--c-primary)" />
  </svg>
);

const StarDivider = () => (
  <svg viewBox="0 0 220 24" className="orn-divider nn-divider" aria-hidden>
    <path d="M6 12 H84 M136 12 H214" stroke="var(--c-accent)" strokeWidth="1" />
    <path d={star(10, 7.4)} transform="translate(110 12)" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
    <path d={star(4.5, 2.2)} transform="translate(110 12)" fill="var(--c-accent)" />
    <path d={star(4, 2)} transform="translate(90 12)" fill="var(--c-accent)" />
    <path d={star(4, 2)} transform="translate(130 12)" fill="var(--c-accent)" />
    <circle cx="6" cy="12" r="1.6" fill="var(--c-accent)" />
    <circle cx="214" cy="12" r="1.6" fill="var(--c-accent)" />
  </svg>
);

const template: TemplateDef = {
  id: "nikah-noor",
  name: "Nikah Noor",
  occasion: "wedding",
  description: "Emerald night and brushed gold: a girih star lattice, glowing fanoos lanterns, a crescent over a mihrab arch and the Bismillah above your names.",
  tags: ["Muslim", "Royal", "Dark", "Luxury"],
  className: "tpl-nikah-noor",
  heroVariant: "arch",
  order: 18,
  badge: "New",
  look: {
    palette: { primary: "#ecd595", accent: "#c9a24b", background: "#06231b", surface: "#0b382c", text: "#edf3ea", petal: "#ffd98a" },
    headingFont: "Marcellus",
    bodyFont: "Cormorant Garamond",
    scriptFont: "Great Vibes",
    opener: "curtain",
    logoStyle: "arch",
    effect: "lanterns",
    locale: "en-IN",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return (<div className="nn-page"><Lattice id="nn-geo-page" className="nn-lattice" /></div>);
    if (slot === "hero")
      return (
        <>
          <Lantern className="nn-lantern-l" delay={0} />
          <Lantern className="nn-lantern-r" delay={-1.7} />
          <div className="nn-crown">
            <Crescent className="nn-crescent" />
            <p className="nn-bismillah" lang="ar" dir="rtl">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
            <p className="nn-bismillah-en">In the name of Allah, the Most Gracious, the Most Merciful</p>
          </div>
        </>
      );
    if (slot === "card") {
      if (section === "hero") return <><Lattice id="nn-geo-card" className="nn-band nn-band-hero" /><div className="nn-arch" /></>;
      return (
        <>
          <Corner className="nn-corner nn-c1" /><Corner className="nn-corner nn-c2" /><Corner className="nn-corner nn-c3" /><Corner className="nn-corner nn-c4" />
          {index % 2 === 0 ? <Rosette className="nn-rosette" /> : <Lattice id="nn-geo-card" className="nn-band" />}
        </>
      );
    }
    if (slot === "divider") return <StarDivider />;
    if (slot === "opener")
      return (
        <div className="nn-opener">
          <Crescent className="nn-crescent" />
          <span className="monogram">{monogramOf(data)}</span>
          <StarDivider />
        </div>
      );
    return null;
  },
};

export default template;
