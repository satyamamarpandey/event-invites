import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Renderer, { type PublicPhoto, type PublicWish } from "@/invite/Renderer";
import { api } from "@/lib/api";
import { fallbackTemplate, getTemplate } from "@/templates/registry";
import type { InviteData } from "@shared/model";

type Resp = { live: boolean; isOwner?: boolean; invite?: { id: string; slug: string; template: string; paid: boolean; data: InviteData }; wishes?: PublicWish[]; photos?: PublicPhoto[] };

export default function PublicInvite() {
  const { slug } = useParams();
  const [sp] = useSearchParams();
  const [r, setR] = useState<Resp | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    api<Resp>(`/api/public/${slug}`).then(setR).catch(() => setMissing(true));
  }, [slug]);
  if (missing) return <Message title="Invitation not found" text="The link may be mistyped, or the invitation was removed." />;
  if (!r) return <div className="invite-loading"><span /></div>;
  if (!r.invite) return <Message title="This invitation isn't live yet" text="The hosts are still putting the finishing touches on it. Please check back soon." />;
  const tpl = getTemplate(r.invite.template) ?? fallbackTemplate(r.invite.data.occasion);
  document.title = `${r.invite.data.name1}${r.invite.data.name2 ? ` & ${r.invite.data.name2}` : ""} · Invitation`;
  return (
    <Renderer
      data={r.invite.data}
      template={tpl}
      mode={r.live ? "live" : "preview"}
      slug={r.invite.slug}
      guestName={sp.get("to")?.slice(0, 60) || undefined}
      eventIds={sp.get("ev")?.split(",").slice(0, 30)}
      initialWishes={r.wishes}
      initialPhotos={r.photos}
      banner={!r.live ? <div className="preview-banner">Preview: only you can see this. <a href={`/edit/${r.invite.id}`}>Publish it</a> to share with guests.</div> : undefined}
    />
  );
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="page page-narrow center" style={{ paddingTop: 120 }}>
      <h1>{title}</h1>
      <p className="muted">{text}</p>
    </main>
  );
}
