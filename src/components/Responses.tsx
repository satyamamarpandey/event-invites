"use client";

import { useMemo, useState } from "react";

type R = { id: string; name: string; contact: string | null; attending: boolean; guests: number; events: string[]; dietary: string | null; answer: string | null; note: string | null; createdAt: string };
type W = { id: string; name: string; message: string; hidden: boolean; createdAt: string };
type P = { id: string; url: string; uploaderName: string | null; createdAt: string };

export default function Responses({ inviteId, views, rsvps: r0, wishes: w0, photos: p0 }: { inviteId: string; views: number; rsvps: R[]; wishes: W[]; photos: P[] }) {
  const [rsvps, setRsvps] = useState(r0);
  const [wishes, setWishes] = useState(w0);
  const [photos, setPhotos] = useState(p0);
  const [tab, setTab] = useState<"rsvp" | "wishes" | "photos">("rsvp");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "yes" | "no">("all");

  const yes = rsvps.filter((r) => r.attending);
  const headcount = yes.reduce((s, r) => s + r.guests, 0);
  const list = useMemo(
    () =>
      rsvps.filter(
        (r) =>
          (filter === "all" || (filter === "yes") === r.attending) &&
          (!q || `${r.name} ${r.contact ?? ""} ${r.note ?? ""}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [rsvps, q, filter],
  );
  const perEvent = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of yes) for (const e of r.events) m.set(e, (m.get(e) || 0) + r.guests);
    return Array.from(m.entries());
  }, [yes]);

  const act = async (type: string, itemId: string, action: string) => {
    if (action === "delete" && !confirm("Delete permanently?")) return false;
    const res = await fetch(`/api/invites/${inviteId}/moderate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, itemId, action }) });
    return res.ok;
  };

  return (
    <>
      <div className="stats">
        <div className="stat"><b>{headcount}</b>Guests attending</div>
        <div className="stat"><b>{yes.length}</b>Accepted</div>
        <div className="stat"><b>{rsvps.length - yes.length}</b>Declined</div>
        <div className="stat"><b>{views}</b>Invite views</div>
      </div>
      {perEvent.length > 0 && (
        <p className="muted">Per event: {perEvent.map(([e, n]) => `${e} ${n}`).join(" · ")}</p>
      )}
      <div className="tabs">
        <button className={tab === "rsvp" ? "on" : ""} onClick={() => setTab("rsvp")}>RSVPs ({rsvps.length})</button>
        <button className={tab === "wishes" ? "on" : ""} onClick={() => setTab("wishes")}>Wishes ({wishes.length})</button>
        <button className={tab === "photos" ? "on" : ""} onClick={() => setTab("photos")}>Album ({photos.length})</button>
      </div>

      {tab === "rsvp" && (
        <>
          <div className="inv-actions" style={{ marginBottom: 12 }}>
            <input className="search" placeholder="Search name, contact, note" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="search" style={{ minWidth: 0 }} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
              <option value="all">Everyone</option>
              <option value="yes">Attending</option>
              <option value="no">Declined</option>
            </select>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Name</th><th>Contact</th><th>Reply</th><th>Guests</th><th>Events</th><th>Dietary</th><th>Answer / note</th><th></th></tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}<div className="tiny muted">{new Date(r.createdAt).toLocaleDateString()}</div></td>
                    <td>{r.contact}</td>
                    <td>{r.attending ? "✓ Yes" : "✗ No"}</td>
                    <td>{r.attending ? r.guests : "–"}</td>
                    <td>{r.events.join(", ")}</td>
                    <td>{r.dietary}</td>
                    <td>{[r.answer, r.note].filter(Boolean).join(" · ")}</td>
                    <td><button className="link-btn tiny" onClick={async () => (await act("rsvp", r.id, "delete")) && setRsvps((x) => x.filter((y) => y.id !== r.id))}>Delete</button></td>
                  </tr>
                ))}
                {list.length === 0 && (
                  <tr><td colSpan={8} className="center muted">No responses yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "wishes" && (
        <div className="table-wrap">
          <table className="data">
            <tbody>
              {wishes.map((w) => (
                <tr key={w.id} style={{ opacity: w.hidden ? 0.5 : 1 }}>
                  <td style={{ width: 160 }}><b>{w.name}</b><div className="tiny muted">{new Date(w.createdAt).toLocaleDateString()}</div></td>
                  <td>{w.message}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button className="link-btn tiny" onClick={async () => (await act("wish", w.id, w.hidden ? "show" : "hide")) && setWishes((x) => x.map((y) => (y.id === w.id ? { ...y, hidden: !y.hidden } : y)))}>
                      {w.hidden ? "Show" : "Hide"}
                    </button>{" "}
                    · <button className="link-btn tiny" onClick={async () => (await act("wish", w.id, "delete")) && setWishes((x) => x.filter((y) => y.id !== w.id))}>Delete</button>
                  </td>
                </tr>
              ))}
              {wishes.length === 0 && <tr><td className="center muted">No wishes yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "photos" && (
        <div className="photo-grid">
          {photos.map((p) => (
            <figure key={p.id}>
              <a href={p.url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" loading="lazy" />
              </a>
              <figcaption>
                <span>{p.uploaderName || "Guest"}</span>
                <button className="link-btn" onClick={async () => (await act("photo", p.id, "delete")) && setPhotos((x) => x.filter((y) => y.id !== p.id))}>Delete</button>
              </figcaption>
            </figure>
          ))}
          {photos.length === 0 && <p className="muted">No guest photos yet</p>}
        </div>
      )}
    </>
  );
}
