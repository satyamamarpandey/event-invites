"use client";

import { useState } from "react";
import { PRICES, type Currency } from "@/lib/pricing";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

function loadCheckout(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

type Props = {
  inviteId: string;
  slug: string;
  paid: boolean;
  appUrl: string;
  defaultCurrency: Currency;
  couple: string;
  events: { id: string; name: string }[];
  onPaid: () => void;
  onSlugChange: (s: string) => Promise<string | null>;
};

export default function PublishPanel({ inviteId, slug, paid, appUrl, defaultCurrency, couple, events, onPaid, onSlugChange }: Props) {
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [slugDraft, setSlugDraft] = useState(slug);
  const [slugMsg, setSlugMsg] = useState("");
  const [guest, setGuest] = useState("");
  const [copied, setCopied] = useState("");
  const url = `${appUrl}/i/${slug}`;
  const [only, setOnly] = useState<string[]>([]);
  const guestParams = new URLSearchParams();
  if (guest.trim()) guestParams.set("to", guest.trim());
  if (only.length && only.length < events.length) guestParams.set("ev", only.join(","));
  const guestUrl = guestParams.toString() ? `${url}?${guestParams.toString()}` : url;

  const pay = async () => {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inviteId, currency }) });
      const o = await res.json();
      if (!res.ok) throw new Error(o.error || "Could not start payment");
      if (o.alreadyPaid) {
        onPaid();
        return;
      }
      await loadCheckout();
      const rzp = new window.Razorpay!({
        key: o.keyId,
        order_id: o.orderId,
        amount: o.amount,
        currency: o.currency,
        name: process.env.NEXT_PUBLIC_APP_NAME || "Vowvite",
        description: `Wedding invitation · ${couple}`,
        prefill: o.prefill,
        theme: { color: "#6e1a26" },
        handler: async (r: Record<string, string>) => {
          const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r) });
          if (v.ok) onPaid();
          else setErr("Payment received but verification failed. It will be confirmed automatically in a minute; refresh to check.");
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", (r: unknown) => {
        const d = (r as { error?: { description?: string } })?.error?.description;
        setErr(d || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(""), 1800);
  };

  const saveSlug = async () => {
    setSlugMsg("");
    const e = await onSlugChange(slugDraft.trim().toLowerCase());
    setSlugMsg(e || "Saved ✓");
  };

  const shareText = `You're invited to the wedding of ${couple}! 💍\n${guestUrl}`;

  return (
    <div className="ed-fields">
      <label>
        Your link
        <div className="share-url">
          <span className="hint" style={{ alignSelf: "center", whiteSpace: "nowrap" }}>/i/</span>
          <input type="text" value={slugDraft} onChange={(e) => setSlugDraft(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />
          <button className="btn btn-sm btn-ghost" onClick={saveSlug} disabled={slugDraft === slug}>Save</button>
        </div>
      </label>
      {slugMsg && <p className="hint">{slugMsg}</p>}

      {!paid ? (
        <div className="publish-box">
          <strong>Publish your invitation</strong>
          <p className="hint">
            Designing is free. Publish once to switch on your link, guest RSVPs, wishes and photo album. You can keep editing after publishing.
          </p>
          <div className="currency-toggle" style={{ alignSelf: "flex-start", marginBottom: 0 }}>
            {(Object.keys(PRICES) as Currency[]).map((c) => (
              <a key={c} href="#" className={currency === c ? "on" : ""} onClick={(e) => { e.preventDefault(); setCurrency(c); }}>
                {c === "INR" ? "India" : "International"} · {PRICES[c].display}
              </a>
            ))}
          </div>
          <p className="hint">{PRICES[currency].label}</p>
          <button className="btn" onClick={pay} disabled={busy}>
            {busy ? "Opening payment…" : `Pay ${PRICES[currency].display} & publish`}
          </button>
          {err && <p className="hint" style={{ color: "#a12" }}>{err}</p>}
        </div>
      ) : (
        <div className="publish-box" style={{ background: "#eef6ec", borderColor: "#cfe3c9" }}>
          <strong>✓ Your invitation is live</strong>
          <div className="share-url">
            <input type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
            <button className="btn btn-sm" onClick={() => copy(url, "link")}>{copied === "link" ? "Copied" : "Copy"}</button>
          </div>
          <div className="inv-actions">
            <a className="btn btn-sm btn-gold" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <a className="btn btn-sm btn-ghost" href={`mailto:?subject=${encodeURIComponent(`You're invited · ${couple}`)}&body=${encodeURIComponent(shareText)}`}>Email</a>
            <a className="btn btn-sm btn-ghost" href={url} target="_blank" rel="noreferrer">Open</a>
          </div>
        </div>
      )}

      <div className="ed-sub">
        <div className="ed-sub-head">Personal link for a guest</div>
        <p className="hint">Adds &ldquo;Dear …&rdquo; on the opening screen. Make one per family and send it to them directly.</p>
        <input type="text" placeholder="e.g. Sharma family" value={guest} onChange={(e) => setGuest(e.target.value)} />
        {events.length > 1 && (
          <>
            <p className="hint">Show only these functions (leave all unticked to show everything):</p>
            <div className="checks" style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", fontSize: 14 }}>
              {events.map((e) => (
                <label key={e.id} className="check">
                  <input type="checkbox" checked={only.includes(e.id)} onChange={(ev) => setOnly((o) => (ev.target.checked ? [...o, e.id] : o.filter((x) => x !== e.id)))} />
                  {e.name || "Untitled"}
                </label>
              ))}
            </div>
          </>
        )}
        {(guest.trim() || only.length > 0) && (
          <div className="inv-actions">
            <button className="btn btn-sm btn-ghost" onClick={() => copy(guestUrl, "guest")}>{copied === "guest" ? "Copied" : "Copy link"}</button>
            <a className="btn btn-sm btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
        )}
      </div>
      <p className="hint">The link preview on WhatsApp, iMessage and social apps uses your first pre-wedding photo. Apps cache previews, so set your photos before sharing.</p>
    </div>
  );
}
