import { useEffect, useRef, useState } from "react";
import Renderer, { type PublicPhoto } from "@/invite/Renderer";
import type { TemplateDef } from "@/templates/types";
import type { InviteData } from "@shared/model";
import "./print.css";

type Props = { data: InviteData; template: TemplateDef; url: string; photos?: PublicPhoto[] };

/** Printable height of an A4 page with 10 mm margins, less a little for rounding. */
const PAGE_HEIGHT = 1040;
/** Parts of a card that may move to the next page on their own. */
const PARTS = ".event, .story li, .faq details";

/** Keeps every section whole on one page: a tall list splits between its items, anything else shrinks to fit. */
function paginate(root: HTMLElement) {
  for (const card of root.querySelectorAll<HTMLElement>(".card")) {
    const height = card.getBoundingClientRect().height;
    if (height <= PAGE_HEIGHT) continue;
    if (card.querySelectorAll(PARTS).length > 1) card.classList.add("card-split");
    else card.style.zoom = String(PAGE_HEIGHT / height);
  }
}

async function settle(root: HTMLElement) {
  root.querySelectorAll("details").forEach((d) => (d.open = true));
  const images = [...root.querySelectorAll("img")];
  images.forEach((i) => (i.loading = "eager"));
  await Promise.all([document.fonts.ready, ...images.map((i) => i.decode().catch(() => {}))]);
  // entrance animations jump to their last frame (print.css); give them and the text fitting a moment
  await new Promise((done) => setTimeout(done, 1200));
}

/** The invitation as a document: already open, nothing moving, forms replaced by a link to the website. */
export default function PrintInvite({ data, template, url, photos }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [qr, setQr] = useState("");
  useEffect(() => {
    void import("qrcode").then((q) => q.toDataURL(url, { width: 480, margin: 1 })).then(setQr);
  }, [url]);
  useEffect(() => {
    if (!qr || !root.current) return;
    const el = root.current;
    void settle(el).then(() => {
      paginate(el);
      document.documentElement.dataset.exportReady = "1";
    });
  }, [qr]);
  // on paper every function is listed, there is no live map, and an empty gallery is left out
  const printed = {
    ...data,
    eventsLayout: "list" as const,
    venue: { ...data.venue, showMap: false },
    sections: data.sections.filter((s) => s.key !== "gallery" || data.gallery.photos.length > 0),
  };
  return (
    <div ref={root} className="print-invite">
      <Renderer data={printed} template={template} mode="live" print initialPhotos={photos} />
      <aside className="print-link">
        {qr && <img src={qr} alt="QR code for this invitation" />}
        <p><strong>Reply, see the map and share photos online</strong><br />Scan the code or visit <a href={url}>{url}</a></p>
      </aside>
    </div>
  );
}
