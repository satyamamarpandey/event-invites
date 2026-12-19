import { useState } from "react";
import { fieldsFor, usePersonal, type Personal } from "@/lib/personalize";
import type { OccasionId } from "@shared/model";

/** Optional "see your details" form for a template preview. Local only: no login, no payment, nothing is saved to an invitation. */
export default function PersonalizePanel({ occasion }: { occasion: OccasionId }) {
  const p = usePersonal();
  const fields = fieldsFor(occasion);
  const [draft, setDraft] = useState<Personal>(p.values);
  const apply = (e: React.FormEvent) => { e.preventDefault(); p.set(draft); };
  const reset = () => { setDraft({}); p.reset(); };
  const showing = p.active;
  return (
    <form className="pz" onSubmit={apply}>
      <h2>See your details on this invitation</h2>
      <div className="pz-fields">
        {fields.map((f) => (
          <label key={f.key} className={f.key === "date" || f.type === "number" ? "pz-narrow" : undefined}>
            <span>{f.label}{f.optional && <small> (optional)</small>}</span>
            <input type={f.type ?? "text"} min={f.type === "number" ? 1 : undefined} max={f.type === "number" ? 120 : undefined} value={draft[f.key] ?? ""} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} autoComplete="off" />
          </label>
        ))}
      </div>
      <div className="pz-actions">
        <button className="btn btn-sm" type="submit">Preview with my details</button>
        {(showing || Object.values(draft).some(Boolean)) && <button className="link-btn" type="button" onClick={reset}>Reset</button>}
      </div>
      <p className="hint">{showing ? "Showing your details. They stay on this device and carry over to other designs." : "Stays on this device. Nothing is saved or published."}</p>
    </form>
  );
}
