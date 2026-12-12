import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { coupleTitle, normalizeInviteData } from "@/lib/invite";
import { formatDate } from "@/lib/datetime";
import DeleteInviteButton from "@/components/DeleteInviteButton";

export const metadata = { title: "My invites" };

export default async function Dashboard() {
  const userId = await getUserId();
  if (!userId) redirect("/signin?callbackUrl=/dashboard");
  const invites = await prisma.invite.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { rsvps: true, wishes: true, photos: true } } },
  });
  return (
    <>
      <SiteHeader />
      <main className="page">
        <div className="dash-head">
          <h1>My invites</h1>
          <Link className="btn" href="/templates">+ New invitation</Link>
        </div>
        {invites.length === 0 ? (
          <div className="empty">
            <h2>No invitations yet</h2>
            <p className="muted">Pick a template to begin. It&apos;s free to design and preview.</p>
            <Link className="btn" href="/templates">Choose a template</Link>
          </div>
        ) : (
          <div className="inv-list">
            {invites.map((inv) => {
              const d = normalizeInviteData(inv.data, inv.template);
              return (
                <div className="inv-card" key={inv.id}>
                  <div>
                    <span className={`status ${inv.paid ? "status-live" : "status-draft"}`}>{inv.paid ? "LIVE" : "DRAFT"}</span>
                  </div>
                  <h3>{coupleTitle(d)}</h3>
                  <p className="muted" style={{ margin: 0 }}>{formatDate(d.date, d.locale)} · {d.venueName}</p>
                  <p className="tiny muted" style={{ margin: 0 }}>/i/{inv.slug}</p>
                  <div className="stat-row">
                    <span>{inv.views} views</span>
                    <span>{inv._count.rsvps} RSVPs</span>
                    <span>{inv._count.wishes} wishes</span>
                    <span>{inv._count.photos} photos</span>
                  </div>
                  <div className="inv-actions">
                    <Link className="btn btn-sm" href={`/edit/${inv.id}`}>Edit</Link>
                    <Link className="btn btn-sm btn-ghost" href={`/dashboard/${inv.id}`}>Guests & RSVPs</Link>
                    <a className="btn btn-sm btn-ghost" href={`/i/${inv.slug}`} target="_blank" rel="noreferrer">View</a>
                    <DeleteInviteButton id={inv.id} paid={inv.paid} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
