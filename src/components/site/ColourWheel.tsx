import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/site/icons";
import { FAMILIES, type Family } from "@/lib/colours";

type Props = { value: Family | null; counts: Map<string, number>; total: number; onChange: (id: string | null) => void };

const PHONE = "(max-width: 760px)";
const subscribe = (cb: () => void) => { const m = window.matchMedia(PHONE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const usePhone = () => useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);

const STEP = 360 / FAMILIES.length;
const point = (r: number, deg: number) => `${(100 + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(100 - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
/** One ring segment, inset by a small gap at each side. */
const arc = (i: number, inner: number, outer: number) => {
  const a = i * STEP + 1.4, b = (i + 1) * STEP - 1.4;
  return `M${point(outer, a)}A${outer} ${outer} 0 0 1 ${point(outer, b)}L${point(inner, b)}A${inner} ${inner} 0 0 0 ${point(inner, a)}Z`;
};
const designs = (n: number) => `${n} ${n === 1 ? "design" : "designs"}`;

const Dial = ({ colours }: { colours: Family[] }) => (
  <svg viewBox="0 0 200 200" aria-hidden className="cw-dial">
    {colours.map((f) => <path key={f.id} d={arc(FAMILIES.indexOf(f), 42, 98)} fill={f.dot} />)}
  </svg>
);

function Wheel({ value, counts, total, onChange }: Props) {
  const [hover, setHover] = useState<Family | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const shown = hover ?? value;

  useEffect(() => { root.current?.querySelector<SVGPathElement>(`[data-family="${value?.id ?? FAMILIES[0].id}"]`)?.focus({ preventScroll: true }); }, []);

  const keys = (e: KeyboardEvent<SVGPathElement>, i: number) => {
    const move = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (move) {
      e.preventDefault();
      root.current?.querySelector<SVGPathElement>(`[data-family="${FAMILIES[(i + move + FAMILIES.length) % FAMILIES.length].id}"]`)?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChange(FAMILIES[i].id);
    }
  };

  return (
    <div className="cw" ref={root}>
      <div className="cw-ring">
        <svg viewBox="0 0 200 200" role="group" aria-label="Colour families">
          {FAMILIES.map((f, i) => (
            <path key={f.id} data-family={f.id} d={arc(i, 46, 92)} fill={f.dot} className={`cw-seg ${value?.id === f.id ? "on" : ""}`}
              role="button" tabIndex={0} aria-pressed={value?.id === f.id} aria-label={`${f.label}, ${designs(counts.get(f.id) ?? 0)}`}
              onClick={() => onChange(f.id)} onKeyDown={(e) => keys(e, i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(f)} onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(f)} onBlur={() => setHover(null)} />
          ))}
          {value && <path className="cw-mark" d={arc(FAMILIES.indexOf(value), 95, 99)} />}
        </svg>
        <button type="button" className="cw-all" aria-pressed={!value} onClick={() => onChange(null)}>All<br />Colours</button>
      </div>
      <p className="cw-name" aria-live="polite">
        <b>{shown ? shown.label : "All Colours"}</b>
        <span>{designs(shown ? counts.get(shown.id) ?? 0 : total)}</span>
      </p>
      <ul className="cw-list">
        {FAMILIES.map((f) => (
          <li key={f.id}>
            <button type="button" aria-pressed={value?.id === f.id} onClick={() => onChange(f.id)}>
              <i style={{ background: f.dot }} /><span>{f.label}</span><small>{counts.get(f.id) ?? 0}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The gallery's colour-family filter: a compact button that opens a wheel (a bottom sheet on phones). */
export default function ColourWheel(props: Props & { shown: number; compact?: boolean }) {
  const { value, onChange, shown, compact } = props;
  const [open, setOpen] = useState(false);
  const phone = usePhone();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };

  // the desktop panel hangs below the button: scroll just enough to show all of it
  useEffect(() => {
    if (!open || phone || !panel.current) return;
    const hidden = panel.current.getBoundingClientRect().bottom + 12 - window.innerHeight;
    if (hidden > 0) window.scrollBy({ top: hidden, behavior: "smooth" });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("button, [tabindex='0']")];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const dialog = (
    <>
      <div className="cw-back" onClick={close} />
      <div className="cw-panel" id={id} ref={panel} role="dialog" aria-modal="true" aria-label="Colour Palette">
        <div className="cw-head">
          <h3>Colour Palette</h3>
          <button type="button" className="cw-x" aria-label="Close" onClick={close}><Icon name="close" size={18} /></button>
        </div>
        <Wheel {...props} />
        {phone && <button type="button" className="btn cw-view" onClick={close}>View {shown} {shown === 1 ? "Template" : "Templates"}</button>}
      </div>
    </>
  );

  return (
    <div className={`cw-control ${value ? "has-value" : ""} ${compact ? "compact" : ""}`}>
      <button type="button" ref={button} className="cw-open" aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        aria-label={compact ? `Colour Palette: ${value?.label ?? "All Colours"}` : undefined}>
        {value ? <i className="cw-swatch" style={{ background: value.dot }} /> : <Dial colours={FAMILIES} />}
        {!compact && <span className="cw-label">{value?.label ?? "Colour Palette"}</span>}
        {!compact && !value && <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>}
      </button>
      {!compact && value && <button type="button" className="cw-clear" aria-label="Clear colour" onClick={() => onChange(null)}><Icon name="close" size={14} /></button>}
      {open && (phone ? createPortal(dialog, document.body) : dialog)}
    </div>
  );
}
