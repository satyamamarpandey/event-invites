import type { TemplateDef } from "../types";
import "./year-wrap.css";

const STAR = "M0 -10 L2.6 -3.2 L9.5 -3.1 L4 1.4 L5.9 8.1 L0 4.2 L-5.9 8.1 L-4 1.4 L-9.5 -3.1 L-2.6 -3.2 Z";

/* Hanging ornaments: stars, baubles and a diamond on fine threads */
const Hangers = ({ small = false }: { small?: boolean }) => {
  const items: [number, number, "star" | "ball" | "gem"][] = small
    ? [[40, 26, "star"], [90, 44, "ball"], [270, 40, "gem"], [320, 24, "star"]]
    : [[34, 58, "star"], [78, 96, "ball"], [122, 40, "gem"], [180, 70, "star"], [238, 38, "ball"], [282, 92, "gem"], [326, 54, "star"]];
  return (
    <svg viewBox="0 0 360 130" preserveAspectRatio="xMidYMin slice" className={`yw-hang ${small ? "yw-hang-sm" : ""}`} aria-hidden>
      {items.map(([x, len, kind], i) => (
        <g key={i} className="yw-pend" style={{ transformOrigin: `${x}px 0px`, animationDelay: `${-i * 0.9}s`, animationDuration: `${4 + (i % 3)}s` }}>
          <path d={`M${x} 0 V${len}`} stroke="var(--c-accent)" strokeWidth=".8" />
          <g transform={`translate(${x} ${len + 10})`}>
            {kind === "star" && <path d={STAR} fill="var(--c-accent)" transform="scale(1.15)" />}
            {kind === "ball" && (<>
              <rect x="-3" y="-13" width="6" height="4" rx="1" fill="var(--c-accent)" />
              <circle r="10" fill="var(--c-primary)" />
              <path d="M-9.4 -3 Q 0 2 9.4 -3 M-9.4 3 Q 0 8 9.4 3" fill="none" stroke="var(--c-accent)" strokeWidth="1" />
              <circle cx="-3.5" cy="-4.5" r="2" fill="var(--c-surface)" opacity=".5" />
            </>)}
            {kind === "gem" && (<>
              <path d="M0 -11 L8 0 L0 11 L-8 0 Z" fill="var(--c-petal)" stroke="var(--c-accent)" strokeWidth="1" />
              <path d="M-8 0 H8 M0 -11 V11" stroke="var(--c-accent)" strokeWidth=".6" />
            </>)}
          </g>
        </g>
      ))}
    </svg>
  );
};

/* Two coupes meeting in a toast */
const Toast = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 120 96" className={`yw-toast ${className}`} aria-hidden>
    {[0, 1].map((k) => (
      <g key={k} transform={k ? "translate(120 0) scale(-1 1)" : undefined}>
        <g className="yw-glass">
          <path d="M22 22 H58 C 58 44, 50 52, 40 52 C 30 52, 22 44, 22 22 Z" fill="var(--c-petal)" opacity=".55" />
          <path d="M20 14 H60 C 60 44, 52 54, 40 54 C 28 54, 20 44, 20 14 Z M40 54 V84 M28 86 H52" fill="none" stroke="var(--c-primary)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="34" cy="38" r="1.4" fill="var(--c-surface)" /><circle cx="44" cy="30" r="1.8" fill="var(--c-surface)" /><circle cx="40" cy="44" r="1" fill="var(--c-surface)" />
        </g>
      </g>
    ))}
    <g className="yw-spark" fill="var(--c-accent)">
      <path d={STAR} transform="translate(60 8) scale(.6)" />
      <circle cx="48" cy="4" r="1.5" /><circle cx="72" cy="4" r="1.5" /><circle cx="60" cy="-2" r="1.2" />
    </g>
  </svg>
);

const template: TemplateDef = {
  id: "year-wrap",
  name: "That's a Wrap",
  occasion: "office",
  description: "A warm year-end party invite: ivory cards on deep teal, gold ornaments swaying on threads, a champagne toast and the year set large behind the date.",
  tags: ["Modern", "Luxury", "Vintage"],
  className: "tpl-year-wrap",
  heroVariant: "split",
  order: 3,
  look: {
    palette: { primary: "#0f4a47", accent: "#b98432", background: "#0b2a2d", surface: "#faf5ea", text: "#1f2e2d", petal: "#f0cf87" },
    headingFont: "DM Serif Display",
    bodyFont: "Montserrat",
    scriptFont: "Parisienne",
    opener: "envelope",
    effect: "stars",
    locale: "en-GB",
  },
  Decor: ({ slot, index, section, data }) => {
    if (slot === "page") return <div className="yw-page">{Array.from({ length: 7 }).map((_, i) => <i key={i} />)}</div>;
    if (slot === "opener") return <Toast className="yw-toast-open" />;
    if (slot === "hero") return (<><span className="yw-year">{(data.date || "").slice(0, 4)}</span><Hangers /></>);
    if (slot === "card") {
      if (section === "hero") return <div className="yw-rule" />;
      if (section === "closing") return (<><div className="yw-rule" /><Toast className="yw-toast-close" /></>);
      return (<><div className="yw-rule" />{index % 2 === 0 && <Hangers small />}</>);
    }
    if (slot === "divider") return (
      <svg viewBox="0 0 200 20" className="orn-divider yw-div" aria-hidden>
        <path d="M14 10 H82 M118 10 H186" stroke="var(--c-accent)" strokeWidth="1" />
        <path d={STAR} transform="translate(100 10) scale(.9)" fill="var(--c-accent)" />
        <path d={STAR} transform="translate(8 10) scale(.4)" fill="var(--c-accent)" /><path d={STAR} transform="translate(192 10) scale(.4)" fill="var(--c-accent)" />
      </svg>
    );
    return null;
  },
};

export default template;
