import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { RequestList } from "./MyDesigns";
import { api, signIn, useMe } from "@/lib/api";
import { displayTitle, getOccasion, type InviteData } from "@shared/model";
import { formatDate } from "@/lib/datetime";

type Row = { id: string; slug: string; template: string; paid: boolean; data: InviteData; views: number; rsvpCount: number; wishCount: number; photoCount: number };

export default function Dashboard() {
  const { me } = useMe();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    if (!me) return;
    if (!me.user) return signIn("/dashboard");
    api<{ invites: Row[] }>("/api/invites").then((r) => setRows(r.invites));
  }, [me]);
  const del = async (r: Row) => {
    if (!confirm(r.paid ? "This invitation is live. Deleting it breaks the link for every guest and removes RSVPs and wishes. Your photos stay in your Google Drive. Delete anyway?" : "Delete this draft?")) return;
    await api(`/api/invites/${r.id}`, { method: "DELETE" });
    setRows((x) => x?.filter((y) => y.id !== r.id) ?? null);
  };
  return (
    <Layout>
      <div className="page" style={{ minHeight: "100vh" }}>
        <div className="dash-head">
          <h1>My invites</h1>
          <Link className="btn" to="/#occasions">+ New invitation</Link>
        </div>
        {rows && me?.user && !me.user.driveConnected && (
          <div className="drive-banner">
            <div>
              <strong>Connect Google Drive for photos</strong>
              <p className="tiny muted">Your photos, music and guests&apos; album uploads are saved in a folder in <b>your own</b> Drive. You can download, edit or delete them any time. We only get access to files this app creates.</p>
            </div>
            <button className="btn btn-sm" onClick={() => signIn("/dashboard", true)}>Connect Drive</button>
          </div>
        )}
        {!rows || !me ? <p className="muted">Loading…</p> : rows.length === 0 ? (
          <div className="empty">
            <h2>No invitations yet</h2>
            <p className="muted">Pick what you&apos;re celebrating to begin. Designing is free.</p>
            <Link className="btn" to="/#occasions">Choose an occasion</Link>
          </div>
        ) : (
          <div className="inv-list">
            {rows.map((r) => (
              <div className="inv-card" key={r.id}>
                <div><span className={`status ${r.paid ? "status-live" : "status-draft"}`}>{r.paid ? "LIVE" : "DRAFT"}</span> <span className="tiny muted">{getOccasion(r.data.occasion).emoji} {getOccasion(r.data.occasion).label}</span></div>
                <h3>{displayTitle(r.data)}</h3>
                <p className="muted" style={{ margin: 0 }}>{formatDate(r.data.date, r.data.locale)} · {r.data.venueName}</p>
                <p className="tiny muted" style={{ margin: 0 }}>/i/{r.slug}</p>
                <div className="stat-row"><span>{r.views} page views</span><span>{r.rsvpCount} RSVPs</span><span>{r.wishCount} wishes</span><span>{r.photoCount} photos</span></div>
                <div className="inv-actions">
                  <Link className="btn btn-sm" to={`/edit/${r.id}`}>Edit</Link>
                  <Link className="btn btn-sm btn-ghost" to={`/dashboard/${r.id}`}>Guests & RSVPs</Link>
                  <a className="btn btn-sm btn-ghost" href={`/i/${r.slug}`} target="_blank" rel="noreferrer">View</a>
                  <button className="btn btn-sm btn-danger" onClick={() => del(r)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {rows && me && <section aria-labelledby="custom-h" style={{ marginTop: 40 }}>
          <h2 id="custom-h">My Custom Designs</h2>
          <RequestList />
        </section>}
      </div>
    </Layout>
  );
}
