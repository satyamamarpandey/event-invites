import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import TemplateThumb from "@/components/TemplateThumb";
import Attachments, { FileList } from "@/components/custom/Attachments";
import DetailsSummary, { templateName } from "@/components/custom/DetailsSummary";
import { StatusBadge } from "@/components/custom/Status";
import NotFound from "./NotFound";
import { api, signIn, useMe } from "@/lib/api";
import { getTemplate } from "@/templates/registry";
import { DAY_MS, STATUSES, isFinished, type RequestFull, type RequestSummary } from "@shared/custom";

type Counts = { new: number; inProgress: number; awaiting: number; dueSoon: number; overdue: number; completed: number };
type ListData = { requests: RequestSummary[]; counts: Counts; mail: { configured: boolean; unsent: number } };

const CARDS: [keyof Counts, string][] = [["new", "New requests"], ["inProgress", "In progress"], ["awaiting", "Awaiting customer"], ["dueSoon", "Due soon"], ["overdue", "Overdue"], ["completed", "Completed"]];
const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short" });

function deadline(r: RequestSummary): string {
  if (isFinished(r.status)) return "";
  const left = r.dueAt - Date.now();
  return left < 0 ? "Overdue" : left <= 2 * DAY_MS ? "Due soon" : "";
}

function AdminList() {
  const [data, setData] = useState<ListData | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState({ q: "", status: "", due: "" });
  const load = () => api<ListData>(`/api/admin/custom?${new URLSearchParams(filter)}`).then((d) => { setData(d); setError(""); }).catch((e: Error) => setError(e.message));
  useEffect(() => { load(); }, [filter]);
  const retry = async () => { await api("/api/admin/mail/retry", { method: "POST" }).catch((e: Error) => setError(e.message)); load(); };

  return (
    <>
      {error && <p className="cf-error" role="alert">{error}</p>}
      {!data ? <p className="muted">Loading…</p> : (
        <>
          <div className="cf-counts">{CARDS.map(([k, label]) => <div key={k} className={k === "overdue" && data.counts[k] ? "alert" : ""}><b>{data.counts[k]}</b><span>{label}</span></div>)}</div>
          {data.mail.unsent > 0 && (
            <div className="cf-note">
              <p>{data.mail.unsent} email{data.mail.unsent === 1 ? "" : "s"} not sent. {data.mail.configured ? "" : "No mail provider is configured (set RESEND_API_KEY and MAIL_FROM)."}</p>
              {data.mail.configured && <button className="btn btn-sm" onClick={retry}>Retry sending</button>}
            </div>
          )}
          <div className="cf-filters">
            <input type="search" placeholder="Search by ID, name or email" aria-label="Search requests" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
            <select aria-label="Filter by status" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <select aria-label="Filter by deadline" value={filter.due} onChange={(e) => setFilter({ ...filter, due: e.target.value })}>
              <option value="">Any deadline</option>
              <option value="soon">Due within 48 hours</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          {data.requests.length === 0 ? <p className="muted">No requests match.</p> : (
            <ul className="cf-rows">
              {data.requests.map((r) => (
                <li key={r.id}>
                  <Link to={`/admin/custom-designs/${r.id}`}>
                    <span><b>{r.code}</b> {r.eventName}<small>{r.name} · {r.email}</small></span>
                    <span>{templateName(r.template)}<small>{r.assignee ? `Designer: ${r.assignee}` : "Unassigned"}</small></span>
                    <span><StatusBadge status={r.status} /><small>Due {day(r.dueAt)} {deadline(r) && <em>{deadline(r)}</em>}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function AdminDetail({ id }: { id: string }) {
  const [r, setR] = useState<RequestFull | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [form, setForm] = useState({ status: "", assignee: "", inviteUrl: "", message: "", note: "" });
  const apply = (x: RequestFull) => { setR(x); setForm({ status: x.status, assignee: x.assignee, inviteUrl: x.inviteUrl, message: "", note: "" }); };
  const load = () => api<{ request: RequestFull }>(`/api/admin/custom/${id}`).then((x) => apply(x.request)).catch((e: Error) => setError(e.message));
  useEffect(() => { load(); }, [id]);
  const save = async () => {
    setError("");
    setSaved("");
    try {
      apply((await api<{ request: RequestFull }>(`/api/admin/custom/${id}`, { method: "PATCH", json: { ...form, updatedAt: r?.updatedAt } })).request);
      setSaved("Saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    }
  };
  if (!r) return error ? <p className="cf-error" role="alert">{error}</p> : <p className="muted">Loading…</p>;
  const template = getTemplate(r.template);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  return (
    <>
      <Link to="/admin/custom-designs" className="link-btn">← All requests</Link>
      <div className="cf-card">
        <StatusBadge status={r.status} />
        <h2>{r.code} · {r.eventName}</h2>
        <p className="muted">{r.name} · {r.email} · {r.details.phone} · Due {day(r.dueAt)} {deadline(r) && <em className="cf-error">{deadline(r)}</em>}</p>
        <div className="cf-template">
          <div className="cf-thumb">{template ? <TemplateThumb t={template} /> : <span>From scratch</span>}</div>
          <p>{templateName(r.template)}{template && <> · <Link to={`/demo/${template.id}`}>open template</Link></>}</p>
        </div>
      </div>

      <form className="cf-card cf-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="cf-field">Status<select value={form.status} onChange={set("status")}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="cf-field">Assigned designer<input value={form.assignee} onChange={set("assignee")} maxLength={80} /></label>
        <label className="cf-field cf-wide">Finished invitation link<input value={form.inviteUrl} onChange={set("inviteUrl")} placeholder="/i/their-names or https://…" maxLength={400} /></label>
        <label className="cf-field cf-wide">Message to the customer (emailed)<textarea rows={3} value={form.message} onChange={set("message")} maxLength={2000} placeholder="To request information, write it here and set the status to Awaiting Customer Input" /></label>
        <label className="cf-field cf-wide">Internal note (team only)<textarea rows={2} value={form.note} onChange={set("note")} maxLength={2000} /></label>
        {error && <p className="cf-error cf-wide" role="alert">{error}</p>}
        <div className="cf-actions cf-wide"><span role="status">{saved}</span><button className="btn" type="submit">Save changes</button></div>
      </form>

      <div className="cf-card">
        <h3>Invitation previews</h3>
        <Attachments files={r.files.filter((f) => f.kind === "preview")} endpoint={`/api/admin/custom/${id}/preview`} label="Upload a preview" onAdded={load} />
        <h3>Customer files</h3>
        <FileList files={r.files.filter((f) => f.kind === "reference")} />
      </div>

      <div className="cf-card">
        <h3>History</h3>
        <ul className="cf-thread">
          {r.events.map((e) => <li key={e.id} className={e.kind === "note" ? "note" : e.actor}><b>{e.kind === "note" ? "Internal note" : e.actor === "customer" ? r.name : e.actor === "team" ? "Team" : "System"}</b><p>{e.body}</p><small>{new Date(e.createdAt).toLocaleString()}</small></li>)}
        </ul>
      </div>
      <div className="cf-card"><h3>Requirements</h3><DetailsSummary details={r.details} /></div>
    </>
  );
}

export default function AdminDesigns() {
  const { id } = useParams();
  const { me } = useMe();
  useEffect(() => { if (me && !me.user) signIn(location.pathname); }, [me]);
  if (!me?.user) return <div className="page-loading" />;
  // the server enforces this too: non-admins get 404 from every admin route
  if (!me.user.isAdmin) return <NotFound />;
  return (
    <Layout>
      <div className="page cf-page cf-admin">
        <h1>Custom Design Requests</h1>
        {id ? <AdminDetail id={id} /> : <AdminList />}
      </div>
    </Layout>
  );
}
