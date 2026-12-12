import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import Responses from "@/components/Responses";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite } from "@/lib/invites-server";
import { coupleTitle, normalizeInviteData } from "@/lib/invite";

export const metadata = { title: "Guests & RSVPs" };

export default async function InviteResponses({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getUserId();
  if (!userId) redirect(`/signin?callbackUrl=/dashboard/${id}`);
  const invite = await getOwnedInvite(id, userId);
  if (!invite) notFound();
  const [rsvps, wishes, photos] = await Promise.all([
    prisma.rsvp.findMany({ where: { inviteId: id }, orderBy: { createdAt: "desc" } }),
    prisma.wish.findMany({ where: { inviteId: id }, orderBy: { createdAt: "desc" } }),
    prisma.albumPhoto.findMany({ where: { inviteId: id }, orderBy: { createdAt: "desc" } }),
  ]);
  const d = normalizeInviteData(invite.data, invite.template);
  return (
    <>
      <SiteHeader />
      <main className="page">
        <p><Link href="/dashboard">← My invites</Link></p>
        <div className="dash-head">
          <h1>{coupleTitle(d)}</h1>
          <div className="inv-actions">
            <Link className="btn btn-sm" href={`/edit/${id}`}>Edit invite</Link>
            <a className="btn btn-sm btn-ghost" href={`/api/invites/${id}/rsvps.csv`}>Export RSVPs (CSV)</a>
          </div>
        </div>
        {!invite.paid && <p className="publish-box">This invite is a draft. Publish it from the editor to start collecting RSVPs, wishes and photos.</p>}
        <Responses
          inviteId={id}
          views={invite.views}
          rsvps={rsvps.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
          wishes={wishes.map((w) => ({ ...w, createdAt: w.createdAt.toISOString() }))}
          photos={photos.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))}
        />
      </main>
    </>
  );
}
