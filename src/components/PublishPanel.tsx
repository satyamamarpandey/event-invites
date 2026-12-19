import { useState } from "react";
import { PRICES, EXPORT_PRICES, type Currency } from "@shared/model";
import Downloads, { ExportsChoice } from "./share/Downloads";
import { api } from "@/lib/api";
import LivePanel from "./share/LivePanel";
import SlugField from "./share/SlugField";
import { inviteUrl, isLocalUrl } from "@shared/links";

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
  /** This invitation has already bought the PDF and video add-on. */
  exportsPaid: boolean;
  /** The add-on currently costs money. */
  chargeExports: boolean;
  siteUrl: string;
  defaultCurrency: Currency;
  couple: string;
  photoHint: string;
  /** What is being shared, e.g. "birthday invitation". */
  shareNoun: string;
  /** Details that still show the template's sample text. */
  leftovers: string[];
  events: { id: string; name: string }[];
  onPaid: () => void;
  onSlugChange: (s: string) => Promise<string | null>;
};

const totalDisplay = (c: Currency, addon: boolean) => {
  if (!addon) return PRICES[c].display;
  const total = (PRICES[c].amount + EXPORT_PRICES[c].amount) / 100;
  return `${PRICES[c].display.charAt(0)}${total}`;
};

export default function PublishPanel({ inviteId, slug, paid, siteUrl, defaultCurrency, couple, exportsPaid, chargeExports, photoHint, shareNoun, leftovers, events, onPaid, onSlugChange }: Props) {
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [phase, setPhase] = useState<"idle" | "opening" | "confirming">("idle");
  const [err, setErr] = useState("");
  const [wantExports, setWantExports] = useState(false);
  const [boughtExports, setBoughtExports] = useState(exportsPaid);

  // sharing is switched on only once a signed-out visitor can really open the invitation
  const confirmLive = async () => {
    setPhase("confirming");
    for (let i = 0; i < 6; i++) {
      const r = await fetch(`/api/public/${slug}?seen=1`, { credentials: "omit" }).then((x) => x.json()).catch(() => null);
      if (r?.live) {
        if (wantExports) setBoughtExports(true);
        setPhase("idle");
        return onPaid();
      }
      await new Promise((done) => setTimeout(done, 2000));
    }
    setErr("Your payment is still being confirmed. Please refresh in a minute. You won't be charged twice.");
    setPhase("idle");
  };

  const pay = async () => {
    setErr("");
    setPhase("opening");
    try {
      const o = await api<{ alreadyPaid?: boolean; keyId: string; orderId: string; amount: number; currency: string; prefill: Record<string, string> }>("/api/checkout", { method: "POST", json: { inviteId, currency, exports: wantExports } });
      if (o.alreadyPaid) return void (await confirmLive());
      await loadCheckout();
      const rzp = new window.Razorpay!({
        key: o.keyId,
        order_id: o.orderId,
        amount: o.amount,
        currency: o.currency,
        name: "Event Invites",
        description: `Invitation · ${couple}`,
        prefill: o.prefill,
        theme: { color: "#6e1a26" },
        handler: async (r: Record<string, string>) => {
          setPhase("confirming");
          const v = await fetch("/api/checkout/verify", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r) }).catch(() => null);
          if (!v?.ok) setErr("Payment received. We are still confirming it.");
          await confirmLive();
        },
        modal: {
          ondismiss: () => {
            setPhase((p) => (p === "confirming" ? p : "idle"));
            setErr((e) => e || "Payment was cancelled. Your invitation is saved as a draft.");
          },
        },
      });
      rzp.on("payment.failed", (r: unknown) => {
        const d = (r as { error?: { description?: string } })?.error?.description;
        setErr(d || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (e) {
      setErr((e as Error).message);
      setPhase("idle");
    }
  };

  return (
    <div className="ed-fields">
      {!paid ? (
        <>
          <p className="share-title">Your invitation link <span className="status status-draft">DRAFT</span></p>
          <SlugField inviteId={inviteId} slug={slug} siteUrl={siteUrl} published={false} onChange={onSlugChange} />
          <p className="hint">🔒 Your invitation link will become active once you complete payment and publish your invitation.</p>
          <a className="btn btn-sm btn-ghost" href={`/i/${slug}`} target="_blank" rel="noreferrer">Preview privately</a>
          <div className="publish-box">
            <strong>Publish your invitation</strong>
            <p className="hint">
              Designing is free. Publish once to switch on your link, RSVPs, wishes and the photo album. You can keep editing after publishing.
            </p>
            {isLocalUrl(siteUrl) && <p className="local-note">{inviteUrl(siteUrl, slug)} is a local preview that cannot be shared. Use Razorpay test keys only here.</p>}
          <div className="currency-toggle" style={{ alignSelf: "flex-start", marginBottom: 0 }}>
            {(Object.keys(PRICES) as Currency[]).map((c) => (
              <a key={c} href="#" className={currency === c ? "on" : ""} onClick={(e) => { e.preventDefault(); setCurrency(c); }}>
                {c === "INR" ? "India" : "International"} · {PRICES[c].display}
              </a>
            ))}
          </div>
          <p className="hint">{PRICES[currency].label}</p>
          <ExportsChoice currency={currency} charge={chargeExports} checked={wantExports} onChange={setWantExports} />
          <button className="btn" onClick={pay} disabled={phase !== "idle"}>
            {phase === "opening" ? "Opening payment…" : phase === "confirming" ? "Confirming your payment…" : `Pay ${totalDisplay(currency, chargeExports && wantExports)} & publish`}
          </button>
          {err && <p className="hint" role="alert" style={{ color: "#a12" }}>{err}</p>}
          </div>
        </>
      ) : (
        <>
          <LivePanel inviteId={inviteId} slug={slug} siteUrl={siteUrl} events={events} message={`We would love to celebrate with you. Open your ${shareNoun} and join us for the celebration.`} />
          <SlugField inviteId={inviteId} slug={slug} siteUrl={siteUrl} published onChange={onSlugChange} />
          <Downloads inviteId={inviteId} slug={slug} currency={currency} charge={chargeExports} owned={boughtExports} wanted={wantExports} onWant={setWantExports} onBuy={pay} busy={phase !== "idle"} />
          {err && <p className="hint" role="alert" style={{ color: "#a12" }}>{err}</p>}
        </>
      )}

      {leftovers.length > 0 && (
        <p className="hint" role="status"><strong>Check before sharing:</strong> these still show sample text: {leftovers.join(", ")}.</p>
      )}
      <p className="hint">The link preview on WhatsApp, iMessage and social apps uses your first {photoHint}. Apps cache previews, so set your photos before sharing.</p>
    </div>
  );
}
