import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import TemplateThumb from "@/components/TemplateThumb";
import UseTemplateButton from "@/components/UseTemplateButton";
import { OCCASIONS, type OccasionDef } from "@shared/model";
import { TEMPLATES, templatesFor } from "@/templates/registry";
import type { TemplateDef } from "@/templates/types";
import { MOODS } from "@/components/site/occasions";
import GalleryFilters from "@/components/site/GalleryFilters";
import { useFavourites } from "@/lib/favourites";
import { familiesOf, familyFromParam } from "@/lib/colours";
import RecentlyViewed from "@/components/site/RecentlyViewed";
import CompareView from "@/components/site/CompareView";
import { openSuggest, type SortId } from "@/lib/catalog";
import { useFlip } from "@/components/site/useFlip";
import Icon from "@/components/site/icons";

const TRADITIONS = ["Hindu", "Sikh", "Muslim", "Christian", "South Indian", "Bengali", "Punjabi", "Gujarati", "Marathi", "Jain", "Parsi", "Buddhist", "Jewish", "Civil"];

function count<T>(list: T[], keys: (x: T) => string[]) {
  const m = new Map<string, number>();
  for (const x of list) for (const k of keys(x)) m.set(k, (m.get(k) || 0) + 1);
  return m;
}

export default function Templates() {
  const { occasion: occParam } = useParams();
  const occ: OccasionDef | undefined = OCCASIONS.find((o) => o.id === occParam);
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const fav = useFavourites();
  const legacy = sp.get("tag");
  const tradition = sp.get("tradition") ?? (legacy && TRADITIONS.includes(legacy) ? legacy : null);
  const style = sp.get("style") ?? (legacy && !TRADITIONS.includes(legacy) ? legacy : null);
  const colour = familyFromParam(sp.get("colour"));
  const compareIds = (sp.get("compare") ?? "").split(",").filter(Boolean);
  const [sel, setSel] = useState<string[]>([]);
  const q = sp.get("q") ?? "";
  const sort = (sp.get("sort") as SortId) || "recommended";
  const favOnly = sp.get("fav") === "1";

  const base = useMemo(() => (occ ? templatesFor(occ.id) : TEMPLATES), [occ]);
  const tagCounts = useMemo(() => count(base, (t) => t.tags), [base]);
  const occCounts = useMemo(() => count(TEMPLATES, (t) => [t.occasion]), []);
  const traditions = TRADITIONS.filter((t) => tagCounts.has(t)).map((v) => ({ v, n: tagCounts.get(v)! }));
  const styles = [...tagCounts.keys()].filter((t) => !TRADITIONS.includes(t)).sort((a, b) => tagCounts.get(b)! - tagCounts.get(a)! || a.localeCompare(b)).map((v) => ({ v, n: tagCounts.get(v)! }));

  /** Everything except the colour filter, so the wheel can count what each family would show. */
  const beforeColour = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hay = (t: TemplateDef) => `${t.name} ${t.description} ${t.tags.join(" ")} ${OCCASIONS.find((o) => o.id === t.occasion)?.label ?? ""}`.toLowerCase();
    const out = base.filter((t) =>
      (!tradition || t.tags.includes(tradition)) && (!style || t.tags.includes(style)) && 
      (!favOnly || fav.has(t.id)) && words.every((w) => hay(t).includes(w)));
    // Recommended keeps registry order. The other sorts use optional TemplateDef fields, falling back to badges.
    const rank = (t: TemplateDef) => (sort === "popular" ? (t.popularity ?? (t.badge === "Bestseller" ? 100 : 0)) : sort === "newest" ? Date.parse(t.addedAt ?? "") || (t.badge === "New" ? 1 : 0) : Date.parse(t.updatedAt ?? t.addedAt ?? "") || (t.badge === "New" ? 1 : 0));
    return sort === "recommended" ? out : [...out].sort((a, b) => rank(b) - rank(a));
  }, [base, tradition, style, q, favOnly, sort, fav.ids]);
  const colourCounts = useMemo(() => count(beforeColour, familiesOf), [beforeColour]);
  const list = useMemo(() => (colour ? beforeColour.filter((t) => familiesOf(t).includes(colour.id)) : beforeColour), [beforeColour, colour?.id]);

  /** `push` keeps a history entry, so Back and Forward step through colour choices. */
  const patch = (changes: Record<string, string | null>, push = false) => {
    const next = new URLSearchParams(sp);
    next.delete("tag");
    for (const [k, v] of Object.entries(changes)) { if (v) next.set(k, v); else next.delete(k); }
    setSp(next, { replace: !push });
  };
  const set = (key: "tradition" | "style", value: string | null) => patch({ [key]: value });
  const setColour = (v: string | null) => { if (v !== (colour?.id ?? null)) patch({ colour: v }, true); };
  const toggleSel = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s));
  const openCompare = () => patch({ compare: sel.join(",") });
  const dropCompare = (id: string) => { const next = compareIds.filter((x) => x !== id); setSel(next); patch({ compare: next.length > 1 ? next.join(",") : null }); };
  useEffect(() => { setSel((s) => s.filter((id) => fav.has(id))); }, [fav.ids]);
  const toOccasion = (id: string | null) => { const s = new URLSearchParams(sp); s.delete("tradition"); s.delete("style"); s.delete("compare"); nav({ pathname: id ? `/templates/${id}` : "/templates", search: s.toString() }, { replace: true }); };
  const clearAll = () => { setSp({}, { replace: true }); if (occ) nav("/templates", { replace: true }); };

  // keep the gallery position when coming back from a preview
  useEffect(() => {
    const y = sessionStorage.getItem("ei:gal-y");
    if (y) { sessionStorage.removeItem("ei:gal-y"); requestAnimationFrame(() => window.scrollTo(0, Number(y))); }
  }, []);
  const rememberSpot = () => { sessionStorage.setItem("ei:gal-y", String(window.scrollY)); sessionStorage.setItem("ei:gal-list", list.map((t) => t.id).join(",")); };

  const grid = useRef<HTMLDivElement>(null);
  useFlip(grid, `${occ?.id ?? "all"}|${list.map((t) => t.id).join(",")}`);

  const fan = useMemo(() => {
    const pick = (id: string) => { const l = templatesFor(id as never); return l.find((t) => t.badge === "Bestseller") ?? l[0]; };
    const picks = occ ? templatesFor(occ.id).slice(0, 3) : ["wedding", "birthday", "festive"].map(pick);
    return picks.filter(Boolean) as TemplateDef[];
  }, [occ]);

  const mood = occ ? MOODS[occ.id] : null;
  const heroStyle = { "--from": mood?.from ?? "#6e1a26", "--to": mood?.to ?? "#2b0a12", "--ink": mood?.ink ?? "#fbe9d2", "--card-glow": mood?.glow ?? "#e7b65c" } as CSSProperties;
  const noFavs = favOnly && fav.count === 0;

  return (
    <Layout>
      <section className="gal-hero" style={heroStyle}>
        <div className="gal-hero-inner">
          <div>
            <p className="kicker"><Link to="/#occasions">Occasions</Link> <span>/</span> {occ ? occ.label : "All"}</p>
            <h1>{occ ? <>{occ.label} <em>invitations</em></> : <>Find your <em>perfect</em> invitation.</>}</h1>
            <p className="sub">{occ ? `${occ.blurb}. Open any one to see it exactly as your guests will.` : "Explore beautifully crafted designs for every occasion, tradition and style."}</p>
          </div>
          <div className="gal-fan" aria-hidden>
            {fan.map((t, i) => <div key={t.id} className={`fan-card f${i + 1}`}><TemplateThumb t={t} /></div>)}
          </div>
        </div>
      </section>

      <div className="page gal-page">
        <GalleryFilters
          q={q} setQ={(v) => patch({ q: v || null })}
          occ={occ?.id ?? null} onOccasion={toOccasion} occCounts={occCounts} total={TEMPLATES.length}
          tradition={tradition} style={style} colour={colour} colourCounts={colourCounts} colourTotal={beforeColour.length} traditions={traditions} styles={styles} set={set} setColour={setColour}
          sort={sort} setSort={(s) => patch({ sort: s === "recommended" ? null : s })}
          favCount={fav.count} favOnly={favOnly} setFavOnly={(v) => patch({ fav: v ? "1" : null })}
          shown={list.length} clearAll={clearAll}
        />

        <RecentlyViewed onOpen={rememberSpot} />

        {favOnly && fav.count >= 2 && (
          <div className="fav-strip" role="group" aria-label="Compare saved designs">
            <span>Select 2 or 3 saved designs to compare <b>{sel.length}/3</b></span>
            <button type="button" className="btn btn-sm" disabled={sel.length < 2} onClick={openCompare}>Compare</button>
          </div>
        )}

        {list.length === 0 ? (
          noFavs ? (
            <div className="gal-state">
              <p className="orn" aria-hidden>♥</p>
              <h2>Nothing saved yet</h2>
              <p>Tap the heart on any design to shortlist it. Saved designs stay on this device, no sign-in needed.</p>
              <div className="acts"><button className="btn" onClick={() => patch({ fav: null })}>Browse all designs</button></div>
            </div>
          ) : (
            <div className="gal-state">
              <p className="orn" aria-hidden>✦ ✦ ✦</p>
              <h2>Can&apos;t find what you&apos;re looking for?</h2>
              <p>Try adjusting your filters or suggest an occasion you would like us to add.</p>
              <div className="acts">
                <button className="btn" onClick={clearAll}>Clear Filters</button>
                <button className="btn btn-ghost" onClick={openSuggest}>Suggest an Occasion</button>
              </div>
            </div>
          )
        ) : (
          <div className="tpl-grid" ref={grid}>
            {list.map((t) => {
              const p = t.look.palette;
              const saved = fav.has(t.id);
              return (
                <article className={`tpl-card ${saved ? "is-fav" : ""}`} key={t.id} data-flip={t.id}>
                  <div className="tpl-media">
                    <Link to={`/demo/${t.id}`} className="tpl-thumb-wrap" aria-label={`Preview ${t.name}`} onClick={rememberSpot}>
                      <TemplateThumb t={t} />
                      {t.badge && <span className={`tpl-badge badge-${t.badge.toLowerCase()}`}>{t.badge}</span>}
                      <span className="tpl-peek"><Icon name="play" size={14} /> Open live preview</span>
                    </Link>
                    {favOnly && fav.count >= 2 && <button type="button" className="tpl-cmp" aria-pressed={sel.includes(t.id)} aria-disabled={!sel.includes(t.id) && sel.length >= 3} onClick={() => toggleSel(t.id)}><Icon name="check" size={14} /> {sel.includes(t.id) ? "Selected" : "Compare"}</button>}
                    <button type="button" className="tpl-fav" aria-pressed={saved} aria-label={saved ? `Remove ${t.name} from saved` : `Save ${t.name}`} onClick={() => fav.toggle(t.id)}><Icon name="heart" /></button>
                  </div>
                  <div className="tpl-body">
                    {!occ && <span className="tpl-occ">{OCCASIONS.find((o) => o.id === t.occasion)?.label}</span>}
                    <div className="tpl-top">
                      <h3>{t.name}</h3>
                      <span className="tpl-dots" aria-hidden>{[p.primary, p.accent, p.background].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
                    </div>
                    <p>{t.description}</p>
                    <div className="tpl-tags">{t.tags.slice(0, 4).map((x) => <span key={x}>{x}</span>)}</div>
                    <div className="tpl-actions">
                      <Link className="btn btn-sm btn-ghost" to={`/demo/${t.id}`} onClick={rememberSpot}>Preview</Link>
                      <UseTemplateButton templateId={t.id} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {compareIds.length >= 2 && <CompareView ids={compareIds.slice(0, 3)} onRemove={dropCompare} onClose={() => patch({ compare: null })} />}
    </Layout>
  );
}
