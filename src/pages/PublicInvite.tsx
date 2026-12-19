import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Renderer, { type PublicPhoto, type PublicWish } from "@/invite/Renderer";
import GuestWelcome from "@/components/GuestWelcome";
import PrintInvite from "@/invite/PrintInvite";
import WelcomeSplash, { hasWelcome, preloadWelcome } from "@/components/WelcomeSplash";
import { api } from "@/lib/api";
import { alreadySeen, guestSession, newGuestSession, recordGuest, saveGuest, savedGuest } from "@/lib/guest";
import { fallbackTemplate, getTemplate } from "@/templates/registry";
import { cleanGuestName } from "@shared/fields";
import type { InviteData } from "@shared/model";

type Resp = { live: boolean; isOwner?: boolean; invite?: { id: string; slug: string; template: string; paid: boolean; data: InviteData }; wishes?: PublicWish[]; photos?: PublicPhoto[] };

/** How long the guest's name is shown on the opening screen before it opens by itself. */
const GREETING_MS = 2600;

export default function PublicInvite() {
  const { slug } = useParams();
  const [r, setR] = useState<Resp | null>(null);
  const [missing, setMissing] = useState(false);
  const exporting = useSearchParams()[0].get("export") === "pdf";
  useEffect(() => {
    api<Resp>(`/api/public/${slug}${exporting || alreadySeen(slug!) ? "?seen=1" : ""}`).then(setR).catch(() => setMissing(true));
  }, [slug]);
  if (missing) return <Message title="Invitation not found" text="The link may be mistyped, or the invitation was removed." />;
  if (!r) return <div className="invite-loading"><span /></div>;
  if (!r.invite) return <Message title="This invitation isn't live yet" text="The hosts are still putting the finishing touches on it. Please check back soon." />;
  if (exporting) return <Print r={r} invite={r.invite} />;
  return <Guest key={r.invite.id} r={r} invite={r.invite} />;
}

function Print({ r, invite }: { r: Resp; invite: NonNullable<Resp["invite"]> }) {
  const tpl = getTemplate(invite.template) ?? fallbackTemplate(invite.data.occasion);
  return <PrintInvite data={invite.data} template={tpl} url={`${location.origin}/i/${invite.slug}`} photos={r.photos} />;
}

function Guest({ r, invite }: { r: Resp; invite: NonNullable<Resp["invite"]> }) {
  const [sp] = useSearchParams();
  // a link addressed to someone already says who it is; otherwise this browser may remember
  const addressed = cleanGuestName(sp.get("to"));
  const [name, setName] = useState(() => addressed ?? savedGuest(invite.id));
  const [asking, setAsking] = useState(!name);
  const [autoOpen, setAutoOpen] = useState(false);
  // a guest the page already knows is welcomed straight away; a new guest after accepting
  const [splash, setSplash] = useState(() => !!name && hasWelcome(invite.data));
  const stage = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const accepted = useRef(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // a guest is recorded for the host only on a live invitation, and never for the host themselves
  const tracked = r.live && !r.isOwner;
  const [session, setSession] = useState(() => guestSession(invite.id));
  // a returning guest (or one on a personal link) counts as a new visit; a refresh within half an hour does not
  useEffect(() => { if (tracked && name) void recordGuest(invite.slug, session, name); }, []);

  const tpl = getTemplate(invite.template) ?? fallbackTemplate(invite.data.occasion);
  const { data } = invite;
  useEffect(() => { document.title = `${data.name1}${data.name2 ? ` & ${data.name2}` : ""} · Invitation`; }, [data]);
  useEffect(() => preloadWelcome(data), [data]);

  const accept = (chosen: string) => {
    // browsers only allow sound from inside the tap itself
    if (!data.music.off) stage.current?.querySelector("audio")?.play().catch(() => {});
    accepted.current = true;
    saveGuest(invite.id, chosen);
    if (tracked) void recordGuest(invite.slug, session, chosen);
    setName(chosen);
    setAsking(false);
    window.clearTimeout(timer.current);
    if (hasWelcome(data)) setSplash(true);
    else timer.current = window.setTimeout(() => setAutoOpen(true), GREETING_MS);
  };
  // after accepting, the opening follows by itself; a returning guest taps it, which also lets the song start
  const welcomed = () => { setSplash(false); if (accepted.current) setAutoOpen(true); };
  const change = () => { window.clearTimeout(timer.current); setSplash(false); stage.current?.querySelector("audio")?.pause(); setAsking(true); };
  // a different person on this device: a new guest, so the previous guest's reply stays theirs
  const switchGuest = () => { change(); saveGuest(invite.id, null); setName(undefined); setSession(newGuestSession(invite.id)); };

  return (
    <>
      <div ref={stage} inert={asking || splash}>
        <Renderer
          data={data}
          template={tpl}
          mode={r.live ? "live" : "preview"}
          slug={invite.slug}
          guestName={name}
          autoOpen={autoOpen}
          hideOpenerGuest={hasWelcome(data)}
          onEditName={addressed ? undefined : change}
          onSwitchGuest={addressed ? undefined : switchGuest}
          guestKey={session}
          eventIds={sp.get("ev")?.split(",").slice(0, 30)}
          initialWishes={r.wishes}
          initialPhotos={r.photos}
          banner={!r.live ? <div className="preview-banner">Private preview: only you can see this. <a href={`/edit/${invite.id}`}>Publish it</a> to share with guests.</div> : undefined}
        />
      </div>
      {splash && !asking && hasWelcome(data) && <WelcomeSplash data={data} template={tpl} name={name} onDone={welcomed} />}
      {asking && <GuestWelcome data={data} template={tpl} current={name} onAccept={accept} onForget={name ? switchGuest : undefined} />}
    </>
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
