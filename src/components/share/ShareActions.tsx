import { useState } from "react";

type Props = { url: string; message: string; qrName: string; primary?: boolean };

/** Copy, WhatsApp, the phone's own share sheet and a QR code for one invitation link. */
export default function ShareActions({ url, message, qrName, primary }: Props) {
  const [note, setNote] = useState("");
  const say = (text: string) => { setNote(text); setTimeout(() => setNote(""), 2200); };
  const text = `${message}\n${url}`;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied");
    } catch {
      say("Couldn't copy. Select the link and copy it.");
    }
  };
  const downloadQr = async () => {
    try {
      const QR = await import("qrcode");
      const a = document.createElement("a");
      a.href = await QR.toDataURL(url, { width: 1024, margin: 2 });
      a.download = `${qrName}-qr.png`;
      a.click();
    } catch {
      say("Couldn't make the QR code. Please try again.");
    }
  };

  return (
    <>
      <div className="inv-actions">
        <button type="button" className={`btn btn-sm ${primary ? "" : "btn-ghost"}`} onClick={copy}>Copy Link</button>
        <a className={`btn btn-sm ${primary ? "btn-gold" : "btn-ghost"}`} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a>
        {canShare && <button type="button" className="btn btn-sm btn-ghost" onClick={() => { navigator.share({ text: message, url }).catch(() => {}); }}>Share</button>}
        <button type="button" className="btn btn-sm btn-ghost" onClick={downloadQr}>Download QR Code</button>
      </div>
      <p className="hint" role="status">{note}</p>
    </>
  );
}
