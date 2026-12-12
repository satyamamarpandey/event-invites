import { monogramOf } from "@shared/model";
import type { TemplateDef } from "../types";
import "./minimal-mono.css";

/* Minimal Mono: an editorial spread. Ink on paper, hairline rules, oversized numerals, no ornament. */

const template: TemplateDef = {
  id: "minimal-mono",
  name: "Minimal Mono",
  occasion: "wedding",
  description: "Editorial ink on white: oversized Bodoni names, an outlined date numeral, numbered sections and hairline rules. Nothing else.",
  tags: ["Civil", "Minimal", "Modern"],
  className: "tpl-minimal-mono",
  heroVariant: "stacked",
  order: 12,
  look: {
    palette: { primary: "#121212", accent: "#77716a", background: "#eceae5", surface: "#ffffff", text: "#1c1c1c", petal: "#cfcabf" },
    headingFont: "Bodoni Moda",
    bodyFont: "Jost",
    scriptFont: "Pinyon Script",
    opener: "fade",
    effect: "none",
    locale: "en-US",
    logoStyle: "minimal",
  },
  Decor: ({ slot, data }) => {
    const [y = "", m = "", d = ""] = (data.date || "").split("-");
    if (slot === "page") return <div className="mm-page" />;
    if (slot === "hero") return (
      <>
        <span className="mm-numeral">{d}</span>
        <span className="mm-side">{[d, m, y].filter(Boolean).join(" . ")}</span>
        <span className="mm-topline"><i>The wedding of</i><i>N° 01</i></span>
      </>
    );
    if (slot === "divider") return <span className="mm-rule" />;
    if (slot === "opener") return (
      <span className="mm-cover">
        <span className="mm-cover-kicker">{[d, m, y].filter(Boolean).join(" . ")}</span>
        <span className="monogram">{monogramOf(data)}</span>
      </span>
    );
    return null;
  },
};

export default template;
