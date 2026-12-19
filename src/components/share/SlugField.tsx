import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { inviteUrl, slugProblem, typedSlug } from "@shared/links";

type Props = {
  inviteId: string;
  slug: string;
  siteUrl: string;
  published: boolean;
  /** Saves the new ending; resolves with a message when it could not. */
  onChange: (slug: string) => Promise<string | null>;
};

/** The customer's choice of link ending, checked as they type. */
export default function SlugField({ inviteId, slug, siteUrl, published, onChange }: Props) {
  const [draft, setDraft] = useState(slug);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setDraft(slug); }, [slug]);
  const wanted = draft.replace(/^-+|-+$/g, "");

  useEffect(() => {
    if (wanted === slug) return setStatus((s) => (s?.ok && s.text.startsWith("Saved") ? s : null));
    const problem = slugProblem(wanted);
    if (problem) return setStatus({ ok: false, text: problem });
    setStatus({ ok: false, text: "Checking…" });
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const r = await api<{ available: boolean; problem: string }>(`/api/invites/${inviteId}/slug?value=${encodeURIComponent(wanted)}`);
        if (!stale) setStatus({ ok: r.available, text: r.available ? "✓ This link is available" : r.problem });
      } catch {
        if (!stale) setStatus({ ok: false, text: "Could not check that link. Please try again." });
      }
    }, 350);
    return () => { stale = true; clearTimeout(t); };
  }, [wanted, slug, inviteId]);

  const save = async () => {
    setSaving(true);
    const problem = await onChange(wanted);
    setStatus(problem ? { ok: false, text: problem } : { ok: true, text: "Saved ✓" });
    setSaving(false);
  };

  return (
    <div className="ed-slug">
      <label>
        Your link ending
        <div className="share-url">
          <span className="hint" style={{ alignSelf: "center", whiteSpace: "nowrap" }}>/i/</span>
          <input type="text" value={draft} onChange={(e) => setDraft(typedSlug(e.target.value))} maxLength={60} aria-describedby="slug-status" />
          <button type="button" className="btn btn-sm btn-ghost" onClick={save} disabled={saving || wanted === slug || !status?.ok}>Save</button>
        </div>
      </label>
      <p id="slug-status" className="hint" role="status">{status?.text}</p>
      <p className="share-link">{inviteUrl(siteUrl, slug)}</p>
      {published && <p className="hint">If you change it, the old link keeps working and sends guests to the new one.</p>}
    </div>
  );
}
