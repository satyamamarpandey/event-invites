import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Renderer from "@/invite/Renderer";
import UseTemplateButton from "@/components/UseTemplateButton";
import { getTemplate, templatesFor } from "@/templates/registry";
import { dataFromTemplate } from "@/lib/templates";
import PersonalizePanel from "@/components/site/PersonalizePanel";
import ShareMenu from "@/components/site/ShareMenu";
import { applyPersonal, usePersonal } from "@/lib/personalize";
import { pushRecent } from "@/lib/recent";
import { getOccasion, type Palette } from "@shared/model";
import Icon, { BrandMark } from "@/components/site/icons";
import NotFound from "./NotFound";

const STORIES: { name: string; palette: Palette }[] = [
  { name: "Maroon & gold", palette: { primary: "#6e1a26", accent: "#b48a3c", background: "#efe4d0", surface: "#fdf8ee", text: "#3b2a22", petal: "#c2304a" } },
  { name: "Sage & blush", palette: { primary: "#3f5a45", accent: "#c98c86", background: "#e9ece3", surface: "#fbfaf5", text: "#2f3a31", petal: "#e7a8a1" } },
  { name: "Midnight & gold", palette: { primary: "#e7c873", accent: "#c9a24a", background: "#0b1020", surface: "#141b33", text: "#e9e6dc", petal: "#f3dc94" } },
  { name: "Dusty blue", palette: { primary: "#2e4a66", accent: "#9fb3c8", background: "#e6ebf0", surface: "#fafcfd", text: "#283442", petal: "#b9cde0" } },
  { name: "Terracotta", palette: { primary: "#8a3b25", accent: "#c98a4b", background: "#f1e3d6", surface: "#fffaf5", text: "#3d2a22", petal: "#d96f4f" } },
  { name: "Emerald", palette: { primary: "#0f4c3a", accent: "#c9a24a", background: "#e3ece6", surface: "#fbfcf8", text: "#1f2e28", petal: "#d4af37" } },
  { name: "Lavender", palette: { primary: "#4b3f72", accent: "#9b8bc4", background: "#efeaf7", surface: "#fdfbff", text: "#352d4a", petal: "#c3b1e1" } },
  { name: "Candy", palette: { primary: "#e0457b", accent: "#4ecdc4", background: "#fff1f6", surface: "#ffffff", text: "#3d2c3e", petal: "#ffb703" } },
  { name: "Noir", palette: { primary: "#f5f0e6", accent: "#d4af37", background: "#0a0a0a", surface: "#161616", text: "#e8e2d6", petal: "#d4af37" } },
];

function Swatches({ original, value, onPick }: { original: Palette; value: Palette; onPick: (p: Palette) => void }) {
  const all = [{ name: "Original", palette: original }, ...STORIES.filter((s) => s.palette.primary !== original.primary || s.palette.background !== original.background)];
  return (
    <div className="swatches" role="group" aria-label="Colour stories">
      {all.map((s) => {
        const on = s.palette.primary === value.primary && s.palette.background === value.background && s.palette.accent === value.accent;
        return (
          <button key={s.name} className={`swatch ${on ? "on" : ""}`} aria-pressed={on} title={s.name} aria-label={s.name} onClick={() => onPick(s.palette)}>
            <span style={{ background: `conic-gradient(${s.palette.primary} 0 33.3%, ${s.palette.accent} 0 66.6%, ${s.palette.background} 0)` }} />
          </button>
        );
      })}
    </div>
  );
}

export default function Demo() {
  const { id } = useParams();
  const navigate = useNavigate();
  const t = getTemplate(id);
  const base = useMemo(() => (t ? dataFromTemplate(t) : null), [t]);
  const [palette, setPalette] = useState<Palette | null>(null);
  const [replay, setReplay] = useState(0);
  const [tray, setTray] = useState(false);
  useEffect(() => { setPalette(null); setTray(false); }, [id]);
  const personal = usePersonal();
  useEffect(() => { if (t) pushRecent(t.id); }, [t]);
  // preview only: the visitor's details are applied to an in-memory copy and never saved or published
  const data = useMemo(() => { const d = base && palette ? { ...base, palette } : base; return d ? applyPersonal(d, personal.values) : d; }, [base, palette, personal.values]);
  if (!t || !base || !data) return <NotFound />;

  const occ = getOccasion(t.occasion);
  const siblings = templatesFor(t.occasion);
  const idx = siblings.findIndex((x) => x.id === t.id);
  const next = siblings.length > 1 ? siblings[(idx + 1) % siblings.length] : null;
  const prev = siblings.length > 1 ? siblings[(idx - 1 + siblings.length) % siblings.length] : null;
  const p = data.palette;
  // swipe the top bar to move through the designs you were browsing (falls back to this occasion)
  const order = (sessionStorage.getItem("ei:gal-list") ?? "").split(",").filter(Boolean);
  const seq = order.includes(t.id) ? order : siblings.map((s) => s.id);
  const step = (dir: number) => navigate(`/demo/${seq[(seq.indexOf(t.id) + dir + seq.length) % seq.length]}`, { replace: true });
  const swipe = {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => { e.currentTarget.dataset.sx = String(e.touches[0].clientX); },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => { const dx = e.changedTouches[0].clientX - Number(e.currentTarget.dataset.sx); if (seq.length > 1 && Math.abs(dx) > 60) step(dx < 0 ? 1 : -1); },
  };
  // back to the gallery exactly as left (filters and scroll position)
  const back = (e: React.MouseEvent) => { if (sessionStorage.getItem("ei:gal-y")) { e.preventDefault(); navigate(-1); } };
  const name = STORIES.find((s) => s.palette.primary === p.primary && s.palette.background === p.background)?.name;

  return (
    <div className="demo-page" style={{ "--demo-bg": p.background, "--demo-accent": p.accent, "--demo-primary": p.primary } as CSSProperties}>
      <div className="demo-backdrop" aria-hidden />

      <aside className="demo-side">
        <Link to="/" className="brand"><BrandMark /> <span>Event Invites</span></Link>
        <div className="demo-info">
          <Link to={`/templates/${t.occasion}`} className="demo-back" onClick={back}><Icon name="back" size={16} /> {occ.label} designs</Link>
          <p className="kicker">{occ.label} invitation{t.badge ? ` · ${t.badge}` : ""}</p>
          <h1>{t.name}</h1>
          <p className="demo-desc">{t.description}</p>
          <div className="tpl-tags">{t.tags.map((x) => <span key={x}>{x}</span>)}</div>

          <div className="demo-block">
            <h2>Try a colour story <small>{palette ? name ?? "Custom" : "Original"}</small></h2>
            <Swatches original={t.look.palette} value={p} onPick={(x) => setPalette(x === t.look.palette ? null : x)} />
            <p className="hint">Just a taste. In the editor you can change every colour, font, word and section.</p>
          </div>

          <div className="demo-block"><PersonalizePanel occasion={t.occasion} /></div>

          <div className="demo-cta">
            <UseTemplateButton templateId={t.id} label="Customize Yourself" className="btn btn-lg" />
            <Link className="btn btn-lg btn-ghost" to={`/custom-design?template=${t.id}`}>Personalize It for Me</Link>
            <button className="btn btn-lg btn-ghost" onClick={() => setReplay((r) => r + 1)}><Icon name="replay" size={17} /> Replay opening</button>
            <ShareMenu templateId={t.id} name={t.name} />
          </div>
          <p className="tiny muted">Free to design. Pay only when you publish.</p>
        </div>
        {prev && next && (
          <nav className="demo-nav" aria-label="More designs">
            <Link to={`/demo/${prev.id}`}><Icon name="back" size={15} /> {prev.name}</Link>
            <Link to={`/demo/${next.id}`}>{next.name} <Icon name="arrow" size={15} /></Link>
          </nav>
        )}
      </aside>

      <div className="demo-stage">
        <div className="phone demo-phone">
          <div className="phone-notch" aria-hidden />
          <div className="phone-screen">
            <Renderer key={`${t.id}-${replay}`} data={data} template={t} mode="demo" />
          </div>
        </div>
      </div>

      <div className={`demo-bar ${tray ? "has-tray" : ""}`}>
        {tray && (
          <div className="demo-tray">
            <Swatches original={t.look.palette} value={p} onPick={(x) => setPalette(x === t.look.palette ? null : x)} />
          </div>
        )}
        <div className="demo-bar-row" {...swipe}>
          <Link to={`/templates/${t.occasion}`} onClick={back} className="bar-btn" aria-label={`Back to ${occ.label} designs`}><Icon name="back" size={18} /></Link>
          <div className="bar-title"><b>{t.name}</b><small>{occ.label} · preview</small></div>
          <button className={`bar-btn ${tray ? "on" : ""}`} aria-label="Try colours" aria-expanded={tray} onClick={() => setTray((x) => !x)}><Icon name={tray ? "close" : "palette"} size={18} /></button>
          <button className="bar-btn" aria-label="Replay opening" onClick={() => setReplay((r) => r + 1)}><Icon name="replay" size={17} /></button>
          <ShareMenu templateId={t.id} name={t.name} className="bar-btn" />
          <UseTemplateButton templateId={t.id} label="Use this" className="btn btn-sm bar-cta" />
        </div>
        <Link className="bar-alt" to={`/custom-design?template=${t.id}`}>Personalize It for Me</Link>
      </div>
    </div>
  );
}
