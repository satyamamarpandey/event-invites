import { useEffect, useRef, useState } from "react";
import Icon from "@/components/site/icons";
import { closeSuggest, submitSuggestion, useSuggestOpen } from "@/lib/catalog";

/** Mounted once inside Layout, so both pages share it. Open with openSuggest(). */
export default function SuggestOccasionModal() {
  const open = useSuggestOpen();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState(false);
  const [state, setState] = useState<"form" | "sending" | "done">("form");
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setState("form"); setName(""); setDesc(""); setErr(false);
    const t = window.setTimeout(() => first.current?.focus(), 30);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") closeSuggest(); };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.clearTimeout(t); document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setErr(true); first.current?.focus(); return; }
    setState("sending");
    await submitSuggestion({ name: name.trim(), description: desc.trim() });
    setState("done");
  };

  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) closeSuggest(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="sug-h">
        <button className="modal-x" aria-label="Close" onClick={closeSuggest}><Icon name="close" size={18} /></button>
        {state === "done" ? (
          <div className="modal-done">
            <div className="tick"><Icon name="check" /></div>
            <h2 id="sug-h" className="sr-only">Suggestion sent</h2>
            <p>Thank you for your suggestion! We&apos;ll consider it for our upcoming invitation collections.</p>
            <button className="btn" onClick={closeSuggest}>Close</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="sug-h">Can&apos;t find your occasion?</h2>
            <p>Tell us what you&apos;re celebrating. Your suggestion will help us expand our invitation collection.</p>
            <label htmlFor="sug-n">Occasion name</label>
            <input id="sug-n" ref={first} value={name} onChange={(e) => { setName(e.target.value); setErr(false); }} aria-invalid={err} aria-describedby={err ? "sug-e" : undefined} autoComplete="off" />
            {err && <p className="modal-err" id="sug-e">Please enter the occasion name.</p>}
            <label htmlFor="sug-d">Description <small>(optional)</small></label>
            <textarea id="sug-d" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <div className="modal-actions">
              <button className="btn btn-lg" type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Submit Suggestion"}</button>
              <button className="btn btn-lg btn-ghost" type="button" onClick={closeSuggest}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
