import { useEffect, useMemo } from "react";
import TemplateThumb from "@/components/TemplateThumb";
import UseTemplateButton from "@/components/UseTemplateButton";
import Icon from "@/components/site/icons";
import { applyPersonal, usePersonal } from "@/lib/personalize";
import { dataFromTemplate } from "@/lib/templates";
import { getTemplate } from "@/templates/registry";
import { getOccasion } from "@shared/model";
import type { TemplateDef } from "@/templates/types";

const SECTION_LABEL: Record<string, string> = { countdown: "Countdown", events: "Event schedule", venue: "Directions", rsvp: "RSVP", wishes: "Wishes wall", album: "Photo album", story: "Our story", gallery: "Gallery", families: "Families", faq: "FAQ" };
const OPENER_LABEL: Record<string, string> = { scroll: "Scroll", envelope: "Envelope", book: "Book", doors: "Palace doors", curtain: "Curtains", box: "Gift box", fade: "Fade in", none: "Opens directly" };

function Column({ t, onRemove, canRemove }: { t: TemplateDef; onRemove: () => void; canRemove: boolean }) {
  const { values } = usePersonal();
  const data = useMemo(() => applyPersonal(dataFromTemplate(t), values), [t, values]);
  const p = t.look.palette;
  const feats = data.sections.filter((s) => s.enabled && SECTION_LABEL[s.key]).map((s) => SECTION_LABEL[s.key]);
  return (
    <article className="cmp-col">
      <header>
        <div><h3>{t.name}</h3><span>{getOccasion(t.occasion).label}{t.badge ? ` · ${t.badge}` : ""}</span></div>
        {canRemove && <button type="button" className="cmp-x" aria-label={`Remove ${t.name} from comparison`} onClick={onRemove}><Icon name="close" size={16} /></button>}
      </header>
      <div className="cmp-thumb"><TemplateThumb t={t} data={data} /></div>
      <dl>
        <dt>Style</dt><dd>{t.tags.join(", ")}</dd>
        <dt>Colours</dt><dd className="cmp-dots">{[p.primary, p.accent, p.background, p.surface].map((c, i) => <i key={i} style={{ background: c }} />)}</dd>
        <dt>Opening</dt><dd>{OPENER_LABEL[data.opener] ?? data.opener}</dd>
        <dt>Includes</dt><dd>{feats.join(", ") || "Invitation only"}</dd>
      </dl>
      <UseTemplateButton templateId={t.id} label="Choose This Design" className="btn" />
    </article>
  );
}

/** Side by side on desktop, swipeable on mobile. Rendered above the gallery, so filters and scroll position survive closing it. */
export default function CompareView({ ids, onRemove, onClose }: { ids: string[]; onRemove: (id: string) => void; onClose: () => void }) {
  const list = ids.map(getTemplate).filter((t): t is TemplateDef => !!t);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [onClose]);
  useEffect(() => { if (list.length < 2) onClose(); }, [list.length, onClose]);
  return (
    <div className="cmp" role="dialog" aria-modal="true" aria-label="Compare saved designs">
      <div className="cmp-bar"><button type="button" className="btn btn-sm btn-ghost" onClick={onClose}><Icon name="back" size={16} /> Back to saved designs</button><h2>Compare designs</h2></div>
      <div className="cmp-grid" style={{ ["--n" as string]: list.length }}>
        {list.map((t) => <Column key={t.id} t={t} canRemove={list.length > 2} onRemove={() => onRemove(t.id)} />)}
      </div>
      <p className="cmp-hint tiny muted">Swipe sideways to see each design.</p>
    </div>
  );
}
