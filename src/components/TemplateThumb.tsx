import type { TemplateDef } from "@/lib/invite";

export default function TemplateThumb({ t }: { t: TemplateDef }) {
  const p = t.base.palette;
  const indian = t.base.locale === "en-IN";
  return (
    <div className="tpl-thumb" style={{ background: p.surface, color: p.text }}>
      <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${t.base.headingFont.replace(/ /g, "+")}&display=swap`} precedence="default" />
      <div className="t-frame" style={{ borderColor: p.accent }} />
      {t.base.blessingSymbol && <div style={{ color: p.accent, fontSize: 26 }}>{t.base.blessingSymbol}</div>}
      <div className="t-eyebrow" style={{ color: p.accent }}>{indian ? "Wedding Invitation" : "Save the date"}</div>
      <div className="t-names" style={{ fontFamily: `"${t.base.headingFont}", serif`, color: p.primary }}>
        {indian ? "Aarav" : "Olivia"}
        <div style={{ fontSize: 11, letterSpacing: ".3em", margin: "6px 0", color: p.accent }}>AND</div>
        {indian ? "Meera" : "James"}
      </div>
      <div className="t-swatches">
        {[p.primary, p.accent, p.background, p.petal].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}
