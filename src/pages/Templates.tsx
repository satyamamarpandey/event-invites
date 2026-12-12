import { useMemo, useRef, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import TemplateThumb from "@/components/TemplateThumb";
import UseTemplateButton from "@/components/UseTemplateButton";
import { OCCASIONS, type OccasionDef } from "@shared/model";
import { TEMPLATES, templatesFor } from "@/templates/registry";
import type { TemplateDef } from "@/templates/types";
import { MOODS, OccasionIcon } from "@/components/site/occasions";
import { useFlip } from "@/components/site/useFlip";
import Icon from "@/components/site/icons";

const TRADITIONS = ["Hindu", "Sikh", "Muslim", "Christian", "South Indian", "Bengali", "Punjabi", "Gujarati", "Marathi", "Jain", "Parsi", "Buddhist", "Jewish", "Civil"];

type Family = { id: string; label: string; dot: string };
const FAMILIES: Family[] = [
  { id: "ruby", label: "Ruby & maroon", dot: "#9b1c31" },
  { id: "blush", label: "Blush & rose", dot: "#e79aae" },
  { id: "gold", label: "Gold & saffron", dot: "#d99a2b" },
  { id: "emerald", label: "Emerald & sage", dot: "#3f7a5a" },
  { id: "sapphire", label: "Sapphire & teal", dot: "#2f5f9e" },
  { id: "amethyst", label: "Amethyst", dot: "#7a55b0" },
  { id: "ivory", label: "Ivory & ink", dot: "#d9d2c4" },
  { id: "midnight", label: "Midnight", dot: "#141828" },
];

function hsl(hex: string) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16) || 0;
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (hue * 60 + 360) % 360, s, l };
}
function hueFamily(hex: string): string | null {
  const { h, s, l } = hsl(hex);
  if (s < 0.16 || l < 0.08 || l > 0.94) return null;
  if (h < 14 || h >= 338) return l > 0.62 ? "blush" : "ruby";
  if (h < 62) return "gold";
  if (h < 168) return "emerald";
  if (h < 256) return "sapphire";
  if (h < 300) return "amethyst";
  return "blush";
}
/** Colour stories a template belongs to, derived from its palette. */
function familiesOf(t: TemplateDef): string[] {
  const p = t.look.palette;
  const out = new Set<string>();
  if (hsl(p.surface).l < 0.3 || hsl(p.background).l < 0.25) out.add("midnight");
  const main = hueFamily(p.primary) ?? hueFamily(p.accent);
  if (main) out.add(main);
  const second = hueFamily(p.accent);
  if (second && out.size < 2) out.add(second);
  if (!main && !out.has("midnight")) out.add("ivory");
  return [...out];
}

function count<T>(list: T[], keys: (x: T) => string[]) {
  const m = new Map<string, number>();
  for (const x of list) for (const k of keys(x)) m.set(k, (m.get(k) || 0) + 1);
  return m;
}

export default function Templates() {
  const { occasion: occParam } = useParams();
  const occ: OccasionDef | undefined = OCCASIONS.find((o) => o.id === occParam);
  const [sp, setSp] = useSearchParams();
  const legacy = sp.get("tag");
  const tradition = sp.get("tradition") ?? (legacy && TRADITIONS.includes(legacy) ? legacy : null);
  const style = sp.get("style") ?? (legacy && !TRADITIONS.includes(legacy) ? legacy : null);
  const colour = sp.get("colour");

  const base = useMemo(() => (occ ? templatesFor(occ.id) : TEMPLATES), [occ]);
  const fam = useMemo(() => new Map(base.map((t) => [t.id, familiesOf(t)])), [base]);
  const tagCounts = useMemo(() => count(base, (t) => t.tags), [base]);
  const famCounts = useMemo(() => count(base, (t) => fam.get(t.id) ?? []), [base, fam]);
  const traditions = TRADITIONS.filter((t) => tagCounts.has(t));
  const styles = [...tagCounts.keys()].filter((t) => !TRADITIONS.includes(t)).sort((a, b) => tagCounts.get(b)! - tagCounts.get(a)! || a.localeCompare(b));
  const families = FAMILIES.filter((f) => famCounts.has(f.id));

  const list = base.filter((t) => (!tradition || t.tags.includes(tradition)) && (!style || t.tags.includes(style)) && (!colour || fam.get(t.id)?.includes(colour)));
  const filtered = !!(tradition || style || colour);

  const set = (key: "tradition" | "style" | "colour", value: string | null) => {
    const next = new URLSearchParams();
    const cur = { tradition, style, colour, [key]: value };
    for (const [k, v] of Object.entries(cur)) if (v) next.set(k, v);
    setSp(next, { replace: true });
  };

  const grid = useRef<HTMLDivElement>(null);
  useFlip(grid, `${occ?.id ?? "all"}|${list.map((t) => t.id).join(",")}`);

  const mood = occ ? MOODS[occ.id] : null;
  const heroStyle = { "--from": mood?.from ?? "#6e1a26", "--to": mood?.to ?? "#2b0a12", "--ink": mood?.ink ?? "#fbe9d2", "--card-glow": mood?.glow ?? "#e7b65c" } as CSSProperties;

  return (
    <Layout>
      <section className="gal-hero" style={heroStyle} key={occ?.id ?? "all"}>
        <div className="gal-hero-art" aria-hidden>{occ ? <OccasionIcon id={occ.id} size={320} /> : <Icon name="sparkle" size={300} />}</div>
        <div className="gal-hero-inner">
          <p className="kicker"><Link to="/#occasions">Occasions</Link> <span>/</span> {occ ? occ.label : "All"}</p>
          <h1>{occ ? <>{occ.label} <em>invitations</em></> : <>The whole <em>collection</em></>}</h1>
          <p className="sub">{occ ? `${occ.blurb}. ` : "Every design, across every celebration. "}Open any one to see it exactly as your guests will.</p>
        </div>
      </section>

      <div className="gal-tabs-wrap no-print">
        <nav className="gal-tabs" aria-label="Occasions">
          <Link to="/templates" className={`gal-tab ${!occ ? "on" : ""}`}><Icon name="grid" size={18} /> All <small>{TEMPLATES.length}</small></Link>
          {OCCASIONS.map((o) => (
            <Link key={o.id} to={`/templates/${o.id}`} className={`gal-tab ${o.id === occ?.id ? "on" : ""}`}>
              <OccasionIcon id={o.id} size={20} /> {o.label} <small>{templatesFor(o.id).length}</small>
            </Link>
          ))}
        </nav>
      </div>

      <div className="page gal-page">
        {(traditions.length > 0 || styles.length > 0 || families.length > 1) && (
          <div className="gal-filters">
            {traditions.length > 0 && (
              <div className="filter-group">
                <span className="filter-label">Tradition</span>
                <div className="filter-chips">
                  {traditions.map((t) => <button key={t} className={`chip ${tradition === t ? "on" : ""}`} aria-pressed={tradition === t} onClick={() => set("tradition", tradition === t ? null : t)}>{t} <small>{tagCounts.get(t)}</small></button>)}
                </div>
              </div>
            )}
            {styles.length > 0 && (
              <div className="filter-group">
                <span className="filter-label">Style</span>
                <div className="filter-chips">
                  {styles.map((t) => <button key={t} className={`chip ${style === t ? "on" : ""}`} aria-pressed={style === t} onClick={() => set("style", style === t ? null : t)}>{t} <small>{tagCounts.get(t)}</small></button>)}
                </div>
              </div>
            )}
            {families.length > 1 && (
              <div className="filter-group">
                <span className="filter-label">Colour</span>
                <div className="filter-chips">
                  {families.map((f) => (
                    <button key={f.id} className={`chip chip-colour ${colour === f.id ? "on" : ""}`} aria-pressed={colour === f.id} onClick={() => set("colour", colour === f.id ? null : f.id)}>
                      <i style={{ background: f.dot }} /> {f.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="gal-count">
          <span><b>{list.length}</b> {list.length === 1 ? "design" : "designs"}{filtered ? " match" : ""}</span>
          {filtered && <button className="link-btn" onClick={() => setSp({}, { replace: true })}>Clear filters</button>}
        </div>

        {list.length === 0 ? (
          <div className="empty gal-empty">
            <h2>{base.length === 0 ? "This collection is in the studio" : "Nothing matches that mix"}</h2>
            <p className="muted">{base.length === 0 ? "New designs for this occasion are being finished. Meanwhile, any design can be adapted to your celebration." : "Try removing a filter, or browse the whole collection."}</p>
            {base.length === 0 ? <Link className="btn" to="/templates">See all designs</Link> : <button className="btn" onClick={() => setSp({}, { replace: true })}>Clear filters</button>}
          </div>
        ) : (
          <div className="tpl-grid" ref={grid}>
            {list.map((t) => {
              const p = t.look.palette;
              return (
                <article className="tpl-card" key={t.id} data-flip={t.id}>
                  <Link to={`/demo/${t.id}`} className="tpl-thumb-wrap" aria-label={`Preview ${t.name}`}>
                    <TemplateThumb t={t} />
                    {t.badge && <span className={`tpl-badge badge-${t.badge.toLowerCase()}`}>{t.badge}</span>}
                    <span className="tpl-peek"><Icon name="play" size={14} /> Open live preview</span>
                  </Link>
                  <div className="tpl-body">
                    {!occ && <span className="tpl-occ">{OCCASIONS.find((o) => o.id === t.occasion)?.label}</span>}
                    <div className="tpl-top">
                      <h3>{t.name}</h3>
                      <span className="tpl-dots" aria-hidden>{[p.primary, p.accent, p.background].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
                    </div>
                    <p>{t.description}</p>
                    <div className="tpl-tags">{t.tags.slice(0, 4).map((x) => <span key={x}>{x}</span>)}</div>
                    <div className="tpl-actions">
                      <Link className="btn btn-sm btn-ghost" to={`/demo/${t.id}`}>Preview</Link>
                      <UseTemplateButton templateId={t.id} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
