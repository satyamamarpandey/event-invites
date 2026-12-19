import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { zip } from "fflate";
import Layout from "@/components/Layout";
import { api, signIn, useMe } from "@/lib/api";
import { displayTitle, type InviteData } from "@shared/model";
import { formatDate } from "@/lib/datetime";
import GuestActivity from "@/components/GuestActivity";

type R = { id: string; name: string; contact: string | null; attending: boolean; guests: number; events: string[]; dietary: string | null; answer: string | null; note: string | null; created_at: number };
type W = { id: string; name: string; message: string; hidden: boolean; created_at: number };
type P = { id: string; url: string; kind: string; name: string | null; uploader_name: string | null; created_at: number };
type Resp = { invite: { id: string; slug: string; paid: boolean; data: InviteData }; views: number; driveFolderUrl: string | null; rsvps: R[]; wishes: W[]; photos: P[] };

export default function Responses() {
  const { id } = useParams();
  const { me } = useMe();
  const [d, setD] = useState<Resp | null>(null);
  const [tab, setTab] = useState<"guests" | "rsvp" | "wishes" | "photos">("guests");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "yes" | "no">("all");
  const [zipping, setZipping] = useState("");

  useEffect(() => {
    if (!me) return;
    if (!me.user) return signIn(`/dashboard/${id}`);
    api<Resp>(`/api/invites/${id}/responses`).then(setD);
  }, [me, id]);

  const rsvps = d?.rsvps ?? [];
  const yes = rsvps.filter((r) => r.attending);
  const headcount = yes.reduce((s, r) => s + r.guests, 0);
  const list = useMemo(() => rsvps.filter((r) => (filter === "all" || (filter === "yes") === r.attending) && (!q || `${r.name} ${r.contact ?? ""} ${r.note ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [rsvps, q, filter]);
  const perEvent = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of yes) for (const e of r.events) m.set(e, (m.get(e) || 0) + r.guests);
    return [...m.entries()];
  }, [yes]);

  if (!d) return <Layout><div className="page"><p className="muted">Loading…</p></div></Layout>;
  const album = d.photos.filter((p) => p.kind === "album");

  const act = async (type: string, itemId: string, action: string) => {
    if (action === "delete" && !confirm(type === "photo" ? "Delete this photo? It is also removed from your Google Drive." : "Delete permanently?")) return false;
    await api(`/api/invites/${id}/moderate`, { method: "POST", json: { type, itemId, action } });
    return true;
  };

  const downloadAll = async () => {
    setZipping("Preparing…");
    const files: Record<string, Uint8Array> = {};
    let i = 0;
    for (const p of album) {
      i++;
      setZipping(`Fetching ${i} of ${album.length}…`);
      const res = await fetch(p.url, { credentials: "include" });
      if (!res.ok) continue;
      const base = (p.name || `photo-${i}.jpg`).replace(/[\\/:*?"<>|]/g, "_");
      files[files[base] ? `${i}-${base}` : base] = new Uint8Array(await res.arrayBuffer());
    }
    setZipping("Zipping…");
    zip(files, { level: 0 }, (err, out) => {
      setZipping("");
      if (err) return alert("Could not create the zip");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([out as BlobPart], { type: "application/zip" }));
      a.download = `${d.invite.slug}-album.zip`;
      a.click();
    });
  };

  const title = displayTitle(d.invite.data);
  return (
    <Layout>
      <div className="page responses">
        <p className="no-print"><Link to="/dashboard">← My invites</Link></p>
        <div className="dash-head">
          <div>
            <h1>{title}</h1>
            <p className="muted print-only">Guest list · {formatDate(d.invite.data.date, d.invite.data.locale)} · {d.invite.data.venueName}</p>
          </div>
          <div className="inv-actions no-print">
            <Link className="btn btn-sm" to={`/edit/${id}`}>Edit invite</Link>
            <a className="btn btn-sm btn-ghost" href={`/api/invites/${id}/rsvps.csv`}>Download CSV / Excel</a>
            <button className="btn btn-sm btn-ghost" onClick={() => { setTab("rsvp"); setTimeout(() => window.print(), 50); }}>Print guest list</button>
          </div>
        </div>
        {!d.invite.paid && <p className="publish-box no-print">This invite is a draft. Publish it from the editor to start collecting RSVPs, wishes and photos.</p>}
        <div className="stats">
          <div className="stat"><b>{headcount}</b>Guests attending</div>
          <div className="stat"><b>{yes.length}</b>Accepted</div>
          <div className="stat"><b>{rsvps.length - yes.length}</b>Declined</div>
          <div className="stat no-print"><b>{d.views}</b>Page views (not unique guests)</div>
        </div>
        {perEvent.length > 0 && <p className="muted">Per event: {perEvent.map(([e, n]) => `${e}: ${n}`).join(" · ")}</p>}
        <div className="tabs no-print">
          <button className={tab === "guests" ? "on" : ""} onClick={() => setTab("guests")}>Guest activity</button>
          <button className={tab === "rsvp" ? "on" : ""} onClick={() => setTab("rsvp")}>RSVPs ({rsvps.length})</button>
          <button className={tab === "wishes" ? "on" : ""} onClick={() => setTab("wishes")}>Wishes ({d.wishes.length})</button>
          <button className={tab === "photos" ? "on" : ""} onClick={() => setTab("photos")}>Album ({album.length})</button>
        </div>

        {tab === "guests" && <GuestActivity inviteId={d.invite.id} locale={d.invite.data.locale} published={d.invite.paid} />}

        {tab === "rsvp" && (
          <>
            <div className="inv-actions no-print" style={{ marginBottom: 12 }}>
              <input className="search" placeholder="Search name, contact, note" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className="search" aria-label="Filter replies" style={{ minWidth: 0 }} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
                <option value="all">Everyone</option><option value="yes">Attending</option><option value="no">Declined</option>
              </select>
            </div>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Guest list">
              <table className="data">
                <thead><tr><th>#</th><th>Name</th><th>Contact</th><th>Reply</th><th>Guests</th><th>Events</th><th>Dietary</th><th>Answer / note</th><th className="no-print"></th></tr></thead>
                <tbody>
                  {list.map((r, i) => (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td>{r.name}<div className="tiny muted">{new Date(r.created_at).toLocaleDateString()}</div></td>
                      <td>{r.contact}</td>
                      <td>{r.attending ? "✓ Yes" : "✗ No"}</td>
                      <td>{r.attending ? r.guests : "–"}</td>
                      <td>{r.events.join(", ")}</td>
                      <td>{r.dietary}</td>
                      <td>{[r.answer, r.note].filter(Boolean).join(" · ")}</td>
                      <td className="no-print"><button className="link-btn tiny" onClick={async () => (await act("rsvp", r.id, "delete")) && setD({ ...d, rsvps: d.rsvps.filter((y) => y.id !== r.id) })}>Delete</button></td>
                    </tr>
                  ))}
                  {list.length === 0 && <tr><td colSpan={9} className="center muted">No responses yet</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "wishes" && (
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Guest list">
            <table className="data"><tbody>
              {d.wishes.map((w) => (
                <tr key={w.id} style={{ opacity: w.hidden ? 0.5 : 1 }}>
                  <td style={{ width: 160 }}><b>{w.name}</b><div className="tiny muted">{new Date(w.created_at).toLocaleDateString()}</div></td>
                  <td>{w.message}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button className="link-btn tiny" onClick={async () => (await act("wish", w.id, w.hidden ? "show" : "hide")) && setD({ ...d, wishes: d.wishes.map((y) => (y.id === w.id ? { ...y, hidden: !y.hidden } : y)) })}>{w.hidden ? "Show" : "Hide"}</button>{" · "}
                    <button className="link-btn tiny" onClick={async () => (await act("wish", w.id, "delete")) && setD({ ...d, wishes: d.wishes.filter((y) => y.id !== w.id) })}>Delete</button>
                  </td>
                </tr>
              ))}
              {d.wishes.length === 0 && <tr><td className="center muted">No wishes yet</td></tr>}
            </tbody></table>
          </div>
        )}

        {tab === "photos" && (
          <>
            <div className="inv-actions" style={{ marginBottom: 14 }}>
              {d.driveFolderUrl && <a className="btn btn-sm btn-ghost" href={d.driveFolderUrl} target="_blank" rel="noreferrer">Open folder in Google Drive</a>}
              {album.length > 0 && <button className="btn btn-sm" onClick={downloadAll} disabled={!!zipping}>{zipping || `Download all (${album.length}) as .zip`}</button>}
            </div>
            <p className="hint">Guest photos are saved in your Google Drive (&ldquo;Guest album&rdquo; folder). Deleting here also deletes the file from Drive; deleting in Drive removes it here.</p>
            <div className="photo-grid">
              {album.map((p) => (
                <figure key={p.id}>
                  <a href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt="" loading="lazy" /></a>
                  <figcaption>
                    <span>{p.uploader_name || "Guest"}</span>
                    <span><a className="link-btn" href={p.url} download={p.name || "photo.jpg"}>Save</a> · <button className="link-btn" onClick={async () => (await act("photo", p.id, "delete")) && setD({ ...d, photos: d.photos.filter((y) => y.id !== p.id) })}>Delete</button></span>
                  </figcaption>
                </figure>
              ))}
              {album.length === 0 && <p className="muted">No guest photos yet</p>}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
