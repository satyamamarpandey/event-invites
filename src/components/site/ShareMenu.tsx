import { useEffect, useRef, useState } from "react";
import Icon from "@/components/site/icons";

/** Shares only the public template link. Personal details are never part of it. */
export default function ShareMenu({ templateId, name, className = "btn btn-lg btn-ghost" }: { templateId: string; name: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [ok, setOk] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const url = `${window.location.origin}/demo/${templateId}`;
  const text = `${name}: a digital invitation on Event Invites`;
  const canNative = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch {
      const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setOk(true); setOpen(false); window.setTimeout(() => setOk(false), 2000);
  };

  return (
    <div className="share" ref={box}>
      <button type="button" className={className} aria-haspopup="menu" aria-expanded={open} aria-label="Share this template" onClick={() => setOpen((o) => !o)}><Icon name="share" size={17} /><span className="share-label"> Share</span></button>
      {open && (
        <div className="share-menu" role="menu">
          <a role="menuitem" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}><Icon name="whatsapp" size={18} /> WhatsApp</a>
          <button role="menuitem" type="button" onClick={copy}><Icon name="link2" size={18} /> Copy Link</button>
          {canNative && <button role="menuitem" type="button" onClick={() => { navigator.share({ title: name, text, url }).catch(() => {}); setOpen(false); }}><Icon name="share" size={18} /> More options…</button>}
        </div>
      )}
      {ok && <span className="share-ok" role="status">Link copied</span>}
    </div>
  );
}
