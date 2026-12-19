import { useState } from "react";
import { EXPORT_PRICES, type Currency } from "@shared/model";

type ChoiceProps = { currency: Currency; charge: boolean; checked: boolean; onChange: (on: boolean) => void };

export function ExportsChoice({ currency, charge, checked, onChange }: ChoiceProps) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> Add PDF and video downloads {charge ? `(+${EXPORT_PRICES[currency].display})` : "(free during testing)"}
    </label>
  );
}

type Props = {
  inviteId: string;
  slug: string;
  currency: Currency;
  charge: boolean;
  owned: boolean;
  wanted: boolean;
  busy: boolean;
  onWant: (on: boolean) => void;
  onBuy: () => void;
};

/** PDF download for a published invitation; buys the add-on first when it is charged for. */
export default function Downloads({ inviteId, slug, currency, charge, owned, wanted, busy, onWant, onBuy }: Props) {
  const [making, setMaking] = useState(false);
  const [problem, setProblem] = useState("");
  const unlocked = charge ? owned : wanted;

  const download = async () => {
    setProblem("");
    setMaking(true);
    try {
      const res = await fetch(`/api/invites/${inviteId}/export/pdf`, { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || "Couldn't make the PDF. Please try again.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setProblem((e as Error).message);
    }
    setMaking(false);
  };

  return (
    <div className="publish-box">
      <strong>PDF and video</strong>
      {!(charge && owned) && <ExportsChoice currency={currency} charge={charge} checked={wanted} onChange={onWant} />}
      {charge && !owned && wanted && <button type="button" className="btn btn-sm" onClick={onBuy} disabled={busy}>Pay {EXPORT_PRICES[currency].display}</button>}
      {unlocked && <button type="button" className="btn btn-sm" onClick={download} disabled={making}>{making ? "Making your PDF…" : "Download PDF (A4)"}</button>}
      <p className="hint">The PDF is ready to print. Video downloads are coming soon.</p>
      {problem && <p className="hint" role="alert" style={{ color: "#a12" }}>{problem}</p>}
    </div>
  );
}
