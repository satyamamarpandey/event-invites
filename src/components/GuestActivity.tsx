import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import "@/styles/guests.css";
import { GUEST_STATUS_LABEL, type GuestPage, type GuestStatus } from "@shared/guests";

type Props = { inviteId: string; locale: string; published: boolean };
type Filters = { search: string; status: "" | GuestStatus; event: string; sort: "" | "name" | "first"; page: number };

const EMPTY: Filters = { search: "", status: "", event: "", sort: "", page: 1 };

/** Who opened the shared link and told it their name, with their reply. Owner only. */
export default function GuestActivity({ inviteId, locale, published }: Props) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [typed, setTyped] = useState("");
  const [data, setData] = useState<GuestPage | null>(null);
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(false);
  const asked = useRef(0);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (f.search) p.set("search", f.search);
    if (f.status) p.set("status", f.status);
    if (f.event) p.set("event", f.event);
    if (f.sort) p.set("sort", f.sort);
    if (f.page > 1) p.set("page", String(f.page));
    return p.toString();
  }, [f]);

  const load = async () => {
    const n = ++asked.current;
    setLoading(true);
    setProblem("");
    try {
      const page = await api<GuestPage>(`/api/invites/${inviteId}/guests${params ? `?${params}` : ""}`);
      if (n === asked.current) setData(page);
    } catch (e) {
      if (n === asked.current) setProblem((e as Error).message || "Couldn't load guest activity.");
    } finally {
      if (n === asked.current) setLoading(false);
    }
  };
  useEffect(() => { void load(); }, [params]);
  // search as the host types, without a request per key
  useEffect(() => {
    const t = window.setTimeout(() => setF((x) => (x.search === typed.trim() ? x : { ...x, search: typed.trim(), page: 1 })), 300);
    return () => window.clearTimeout(t);
  }, [typed]);

  const when = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale || undefined, { dateStyle: "medium", timeStyle: "short", timeZone: data?.timezone || undefined });
    return (ms: number) => fmt.format(new Date(ms));
  }, [locale, data?.timezone]);

  const remove = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from guest activity? Their RSVP, if any, stays in your RSVP list.`)) return;
    await api(`/api/invites/${inviteId}/guests/${id}`, { method: "DELETE" });
    void load();
  };

  const s = data?.summary;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <section className="guest-activity" aria-labelledby="ga-title">
      <div className="ga-head">
        <h2 id="ga-title">Guest activity</h2>
        <div className="inv-actions no-print">
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => void load()} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</button>
          <a className="btn btn-sm btn-ghost" href={`/api/invites/${inviteId}/guests.csv${params ? `?${params}` : ""}`}>Download CSV</a>
        </div>
      </div>
      <p className="hint">
        Each row is a guest who opened your shared link and entered their name. It is one browser on one device, not a verified person:
        the same guest on two devices appears twice, and two guests with the same name appear separately. People who never opened the link can&apos;t be shown.
      </p>
      {!published && <p className="publish-box">Guests are recorded once your invitation is published.</p>}
      <div className="stats ga-stats">
        <div className="stat"><b>{s?.guests ?? "–"}</b>Personalized guests</div>
        <div className="stat"><b>{s?.responses ?? "–"}</b>RSVP responses</div>
        <div className="stat"><b>{s?.awaiting ?? "–"}</b>Awaiting RSVP</div>
        <div className="stat"><b>{s?.attending ?? "–"}</b>Attending responses</div>
        <div className="stat"><b>{s?.declined ?? "–"}</b>Declined responses</div>
        <div className="stat"><b>{s?.attendees ?? "–"}</b>Confirmed attendees</div>
      </div>
      <div className="inv-actions ga-filters no-print">
        <input className="search" type="search" aria-label="Search guests by name" placeholder="Search by guest name" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <select className="search" aria-label="Filter by RSVP status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as Filters["status"], page: 1 })}>
          <option value="">All statuses</option>
          {(Object.keys(GUEST_STATUS_LABEL) as GuestStatus[]).map((k) => <option key={k} value={k}>{GUEST_STATUS_LABEL[k]}</option>)}
        </select>
        {!!data?.events.length && (
          <select className="search" aria-label="Filter by function" value={f.event} onChange={(e) => setF({ ...f, event: e.target.value, page: 1 })}>
            <option value="">All functions</option>
            {data.events.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        )}
        <select className="search" aria-label="Sort guests" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value as Filters["sort"], page: 1 })}>
          <option value="">Latest activity first</option>
          <option value="first">First opened first</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
      {problem && <p className="ga-problem" role="alert">{problem} <button type="button" className="link-btn" onClick={() => void load()}>Try again</button></p>}
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Guest activity">
        <table className="data ga-table">
          <thead><tr><th>Guest name</th><th>First opened</th><th>Last opened</th><th>RSVP status</th><th>Confirmed</th><th>Functions</th><th>Details</th><th className="no-print"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {data?.rows.map((g) => (
              <tr key={g.id}>
                <td data-label="Guest"><b>{g.name}</b>{g.group && <div className="tiny muted">via {g.group}</div>}</td>
                <td data-label="First opened">{when(g.firstOpenedAt)}</td>
                <td data-label="Last opened">{when(g.lastOpenedAt)}{g.openCount > 1 && <div className="tiny muted">{g.openCount} visits</div>}</td>
                <td data-label="Status"><span className={`ga-status ga-${g.status}`}>{GUEST_STATUS_LABEL[g.status]}</span></td>
                <td data-label="Confirmed">{g.status === "attending" ? g.attendees : "–"}</td>
                <td data-label="Functions">{g.events.join(", ") || "–"}</td>
                <td data-label="Details">{[g.contact, g.note].filter(Boolean).join(" · ") || "–"}</td>
                <td className="no-print"><button type="button" className="link-btn tiny" onClick={() => void remove(g.id, g.name)}>Remove</button></td>
              </tr>
            ))}
            {data && data.rows.length === 0 && <tr><td colSpan={8} className="center muted">{f.search || f.status || f.event ? "No guests match these filters" : "No guests have opened your link yet"}</td></tr>}
            {!data && !problem && <tr><td colSpan={8} className="center muted">Loading…</td></tr>}
          </tbody>
        </table>
      </div>
      {data && data.total > data.pageSize && (
        <nav className="ga-pages no-print" aria-label="Guest list pages">
          <button type="button" className="btn btn-sm btn-ghost" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button>
          <span>Page {f.page} of {pages} · {data.total} guests</span>
          <button type="button" className="btn btn-sm btn-ghost" disabled={f.page >= pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button>
        </nav>
      )}
    </section>
  );
}
