import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { OCCASIONS } from "@shared/model";
import Icon from "@/components/site/icons";
import { OccasionIcon } from "@/components/site/occasions";
import { OCCASION_GROUPS, SORTS, type SortId } from "@/lib/catalog";
import ColourWheel from "@/components/site/ColourWheel";
import type { Family } from "@/lib/colours";

export type Opt = { v: string; n: number };

export type FilterProps = {
  q: string; setQ: (v: string) => void;
  occ: string | null; onOccasion: (id: string | null) => void; occCounts: Map<string, number>; total: number;
  tradition: string | null; style: string | null; colour: Family | null; colourCounts: Map<string, number>; colourTotal: number;
  traditions: Opt[]; styles: Opt[];
  set: (k: "tradition" | "style", v: string | null) => void; setColour: (v: string | null) => void;
  sort: SortId; setSort: (s: SortId) => void;
  favCount: number; favOnly: boolean; setFavOnly: (v: boolean) => void;
  shown: number; clearAll: () => void;
};

function Dropdown({ label, display, hasValue, children, className = "", panelClass = "", lead, right }: {
  label: string; display: ReactNode; hasValue?: boolean; children: (close: () => void) => ReactNode; className?: string; panelClass?: string; lead?: ReactNode; right?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); root.current?.querySelector<HTMLButtonElement>(".dd-btn")?.focus(); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  return (
    <div className={`dd ${right ? "right" : ""} ${className}`} ref={root}>
      <button type="button" className={`dd-btn ${hasValue ? "has-value" : ""}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className="t"><small>{label}</small><span className="tv">{lead}<span>{display}</span></span></span>
        <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && <><div className="dd-backdrop" onClick={() => setOpen(false)} /><div className={`dd-panel ${panelClass}`} id={id} role="listbox" aria-label={label}>{children(() => setOpen(false))}</div></>}
    </div>
  );
}

function Opt({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button type="button" role="option" aria-selected={on} className="dd-opt" onClick={onClick}>
      {children}
      {on ? <Icon name="check" size={16} className="ck" /> : count !== undefined && <small>{count}</small>}
    </button>
  );
}

function OccasionList({ occ, onOccasion, counts, total, close }: { occ: string | null; onOccasion: (id: string | null) => void; counts: Map<string, number>; total: number; close: () => void }) {
  const [find, setFind] = useState("");
  const f = find.trim().toLowerCase();
  const groups = useMemo(() => OCCASION_GROUPS.map((g) => ({ title: g.title, items: g.ids.map((id) => OCCASIONS.find((o) => o.id === id)!).filter((o) => o && (!f || `${o.label} ${o.blurb}`.toLowerCase().includes(f))) })).filter((g) => g.items.length), [f]);
  const pick = (id: string | null) => { onOccasion(id); close(); };
  return (
    <>
      <div className="dd-find"><input autoFocus type="search" placeholder="Search occasions" aria-label="Search occasions" value={find} onChange={(e) => setFind(e.target.value)} /></div>
      {!f && <Opt on={!occ} onClick={() => pick(null)} count={total}>All occasions</Opt>}
      {groups.map((g) => (
        <div key={g.title} role="group" aria-label={g.title}>
          <div className="dd-group">{g.title}</div>
          {g.items.map((o) => <Opt key={o.id} on={occ === o.id} onClick={() => pick(o.id)} count={counts.get(o.id) ?? 0}><OccasionIcon id={o.id} size={22} className="oi" />{o.label}</Opt>)}
        </div>
      ))}
      {groups.length === 0 && <div className="dd-none">No occasion called &ldquo;{find}&rdquo;.</div>}
    </>
  );
}

export default function GalleryFilters(p: FilterProps) {
  const [sheet, setSheet] = useState<null | "filters" | "sort">(null);
  const occLabel = OCCASIONS.find((o) => o.id === p.occ)?.label;
  const sortLabel = SORTS.find((s) => s.id === p.sort)!.label;
  const tags: { key: string; label: ReactNode; clear: () => void }[] = [];
  if (occLabel) tags.push({ key: "occ", label: occLabel, clear: () => p.onOccasion(null) });
  if (p.tradition) tags.push({ key: "tr", label: p.tradition, clear: () => p.set("tradition", null) });
  if (p.style) tags.push({ key: "st", label: p.style, clear: () => p.set("style", null) });
  if (p.colour) tags.push({ key: "co", label: <><i className="sw" style={{ background: p.colour.dot }} />{p.colour.label}</>, clear: () => p.setColour(null) });
  if (p.q.trim()) tags.push({ key: "q", label: <>&ldquo;{p.q.trim()}&rdquo;</>, clear: () => p.setQ("") });
  if (p.favOnly) tags.push({ key: "fav", label: "Saved only", clear: () => p.setFavOnly(false) });
  const moreCount = [p.tradition, p.style].filter(Boolean).length;
  const wheel = { value: p.colour, counts: p.colourCounts, total: p.colourTotal, onChange: p.setColour, shown: p.shown };

  const occDd = (cls = "") => (
    <Dropdown className={cls} label="Occasion" display={occLabel ?? "All occasions"} hasValue={!!p.occ}>
      {(close) => <OccasionList occ={p.occ} onOccasion={p.onOccasion} counts={p.occCounts} total={p.total} close={close} />}
    </Dropdown>
  );
  const simple = (label: "Tradition" | "Style", key: "tradition" | "style", val: string | null, opts: Opt[]) => (
    <Dropdown label={label} display={val ?? `Any ${label.toLowerCase()}`} hasValue={!!val}>
      {(close) => (
        <>
          <Opt on={!val} onClick={() => { p.set(key, null); close(); }}>Any {label.toLowerCase()}</Opt>
          {opts.map((o) => <Opt key={o.v} on={val === o.v} count={o.n} onClick={() => { p.set(key, o.v); close(); }}>{o.v}</Opt>)}
          {opts.length === 0 && <div className="dd-none">Nothing to choose here for this occasion.</div>}
        </>
      )}
    </Dropdown>
  );

  const favBtn = (
    <button type="button" className="fb-fav" aria-pressed={p.favOnly} onClick={() => p.setFavOnly(!p.favOnly)} aria-label={`Saved designs, ${p.favCount}`}>
      <Icon name="heart" /> Saved <b>{p.favCount}</b>
    </button>
  );

  return (
    <div className="fb no-print">
      <div className="fb-top">
        <div className="fb-search">
          <Icon name="search" />
          <input type="search" placeholder="Search invitations, occasions or styles…" aria-label="Search invitations" value={p.q} onChange={(e) => p.setQ(e.target.value)} />
          {p.q && <button type="button" className="x" aria-label="Clear search" onClick={() => p.setQ("")}><Icon name="close" size={16} /></button>}
        </div>
        {favBtn}
      </div>

      <div className="fb-row">
        {occDd()}
        {simple("Tradition", "tradition", p.tradition, p.traditions)}
        {simple("Style", "style", p.style, p.styles)}
        <ColourWheel {...wheel} />
      </div>

      <div className="fb-mob">
        {occDd()}
        <button type="button" className={`m-btn ${moreCount ? "has-value" : ""}`} onClick={() => setSheet("filters")}><Icon name="sliders" /> Filters {moreCount > 0 && <span className="n">{moreCount}</span>}</button>
        <ColourWheel {...wheel} compact />
        <button type="button" className="m-btn sq" aria-label={`Sort: ${sortLabel}`} onClick={() => setSheet("sort")}><Icon name="sort" /></button>
        <button type="button" className="m-btn sq" aria-pressed={p.favOnly} aria-label={`Saved designs, ${p.favCount}`} onClick={() => p.setFavOnly(!p.favOnly)}><Icon name="heart" />{p.favCount > 0 && <span className="n">{p.favCount}</span>}</button>
      </div>

      <div className="fb-meta">
        <span className="fb-count" aria-live="polite"><b>{p.shown}</b>{p.shown === 1 ? "design" : "designs"}{tags.length ? " match" : ""}</span>
        {tags.map((t) => <span className="tag" key={t.key}>{t.label}<button type="button" aria-label="Remove filter" onClick={t.clear}><Icon name="close" /></button></span>)}
        {tags.length > 0 && <button type="button" className="fb-clear" onClick={p.clearAll}>Clear All</button>}
        <Dropdown className="fb-sort" label="Sort" display={sortLabel} right panelClass="">
          {(close) => SORTS.map((s) => <Opt key={s.id} on={p.sort === s.id} onClick={() => { p.setSort(s.id); close(); }}>{s.label}</Opt>)}
        </Dropdown>
      </div>

      {sheet && (
        <>
          <div className="sheet-back" onClick={() => setSheet(null)} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label={sheet === "sort" ? "Sort" : "Filters"}>
            <div className="sheet-grab" />
            <div className="sheet-head"><h3>{sheet === "sort" ? "Sort by" : "Filters"}</h3><button className="modal-x" style={{ position: "static" }} aria-label="Close" onClick={() => setSheet(null)}><Icon name="close" size={18} /></button></div>
            <div className="sheet-body">
              {sheet === "sort" ? (
                SORTS.map((s) => <Opt key={s.id} on={p.sort === s.id} onClick={() => { p.setSort(s.id); setSheet(null); }}>{s.label}</Opt>)
              ) : (
                <>
                  <div className="sheet-sec"><h4>Tradition</h4><div className="sheet-chips">{p.traditions.map((o) => <button key={o.v} className={`chip ${p.tradition === o.v ? "on" : ""}`} aria-pressed={p.tradition === o.v} onClick={() => p.set("tradition", p.tradition === o.v ? null : o.v)}>{o.v}</button>)}</div></div>
                  <div className="sheet-sec"><h4>Style</h4><div className="sheet-chips">{p.styles.map((o) => <button key={o.v} className={`chip ${p.style === o.v ? "on" : ""}`} aria-pressed={p.style === o.v} onClick={() => p.set("style", p.style === o.v ? null : o.v)}>{o.v}</button>)}</div></div>
                </>
              )}
            </div>
            {sheet === "filters" && (
              <div className="sheet-foot">
                <button className="btn btn-ghost" onClick={p.clearAll}>Clear All</button>
                <button className="btn" onClick={() => setSheet(null)}>Show {p.shown} {p.shown === 1 ? "design" : "designs"}</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
