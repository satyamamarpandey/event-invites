import { useEffect, useRef, useState } from "react";
import Renderer, { type PublicPhoto } from "@/invite/Renderer";
import type { TemplateDef } from "@/templates/types";
import type { InviteData } from "@shared/model";
import "./print.css";

type Props = { data: InviteData; template: TemplateDef; url: string; photos?: PublicPhoto[] };

/** Height of one page in the print view's own pixels (see print.css). */
const PAGE_HEIGHT = 701;

/** Gives every function a page of its own. */
function onePerPage(root: HTMLElement) {
  const card = root.querySelector<HTMLElement>(".card-events");
  const count = card?.querySelectorAll(".event").length ?? 0;
  if (!card || count < 2) return;
  for (let keep = 0; keep < count; keep++) {
    const page = card.cloneNode(true) as HTMLElement;
    page.querySelectorAll(".event").forEach((e, i) => i !== keep && e.remove());
    card.before(page);
  }
  card.remove();
}

/** Shrinks a section that is taller than its page, so nothing is cut off or runs onto the next one. */
function fit(root: HTMLElement) {
  for (const inner of root.querySelectorAll<HTMLElement>(".card-inner")) {
    const height = inner.scrollHeight;
    if (height > PAGE_HEIGHT) inner.style.zoom = String((PAGE_HEIGHT - 8) / height);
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
      onePerPage(el);
      fit(el);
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
