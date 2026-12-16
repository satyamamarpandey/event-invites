import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import TemplateThumb from "@/components/TemplateThumb";
import Attachments, { FileList } from "@/components/custom/Attachments";
import DetailsSummary, { eventLabel, templateName } from "@/components/custom/DetailsSummary";
import { StatusBadge, Timeline } from "@/components/custom/Status";
import { api, signIn, useMe } from "@/lib/api";
import { getTemplate } from "@/templates/registry";
import type { RequestFull, RequestSummary } from "@shared/custom";

const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function useSignedIn(next: string): boolean {
  const { me } = useMe();
  useEffect(() => { if (me && !me.user) signIn(next); }, [me, next]);
  return !!me?.user;
}

export function RequestList() {
  const [rows, setRows] = useState<RequestSummary[] | null>(null);
  const [error, setError] = useState("");
  const signedIn = useSignedIn("/my-designs");
  useEffect(() => {
    if (signedIn) api<{ requests: RequestSummary[] }>("/api/custom/requests").then((r) => setRows(r.requests)).catch((e: Error) => setError(e.message));
  }, [signedIn]);
  if (error) return <p className="cf-error" role="alert">{error}</p>;
  if (!rows) return <p className="muted">Loading…</p>;
  if (!rows.length)
    return (
      <div className="empty">
        <h2>No custom designs yet</h2>
        <p className="muted">Share your ideas and our team will personalize an invitation for you.</p>
        <Link className="btn" to="/custom-design">Personalize It for Me</Link>
      </div>
    );
  return (
    <div className="inv-list">
      {rows.map((r) => {
        const t = getTemplate(r.template);
        return (
          <Link key={r.id} to={`/my-designs/${r.id}`} className="inv-card cf-request">
            <div className="cf-thumb">{t ? <TemplateThumb t={t} /> : <span>From scratch</span>}</div>
            <div>
              <StatusBadge status={r.status} />
              <h3>{r.eventName}</h3>
              <p className="tiny muted">{r.code} · {eventLabel(r.eventType)}</p>
              <p className="tiny muted">Sent {day(r.createdAt)} · Due {day(r.dueAt)}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function RequestDetail({ id }: { id: string }) {
  const [r, setR] = useState<RequestFull | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const signedIn = useSignedIn(`/my-designs/${id}`);
  const load = () => api<{ request: RequestFull }>(`/api/custom/requests/${id}`).then((x) => setR(x.request)).catch((e: Error) => setError(e.message));
  useEffect(() => { if (signedIn) load(); }, [signedIn, id]);

  const respond = async (action: "message" | "approve" | "revise") => {
    setSending(true);
    setError("");
    try {
      const x = await api<{ request: RequestFull }>(`/api/custom/requests/${id}/respond`, { method: "POST", json: { action, message } });
      setR(x.request);
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send");
    } finally {
      setSending(false);
    }
  };

  if (!r) return error ? <p className="cf-error" role="alert">{error}</p> : <p className="muted">Loading…</p>;
  const references = r.files.filter((f) => f.kind === "reference");
  const previews = r.files.filter((f) => f.kind === "preview");
  const review = r.status === "ready_for_review";
  const delivered = r.status === "delivered";
  const thread = r.events.filter((e) => e.kind === "message");
  return (
    <>
      <Link to="/my-designs" className="link-btn">← All my custom designs</Link>
      <div className="cf-card">
        <StatusBadge status={r.status} />
        <h2>{r.eventName}</h2>
        <p className="muted">{r.code} · {templateName(r.template)} · Sent {day(r.createdAt)} · Expected by {day(r.dueAt)}</p>
        <Timeline status={r.status} />
      </div>

      {(previews.length > 0 || r.inviteUrl) && (review || delivered || r.status === "completed") && (
        <div className="cf-card cf-highlight">
          <h3>{delivered ? "Your invitation is ready" : "Your design preview"}</h3>
          {r.inviteUrl && <a className="btn" href={r.inviteUrl} target="_blank" rel="noreferrer">{delivered ? "Open my invitation" : "Preview the invitation"}</a>}
          <FileList files={previews} />
          {review && (
            <div className="cf-actions">
              <button className="btn" disabled={sending} onClick={() => respond("approve")}>Approve the design</button>
              <button className="btn btn-ghost" disabled={sending || !message.trim()} onClick={() => respond("revise")}>Request a revision</button>
            </div>
          )}
          {review && <p className="cf-hint">To request a revision, first describe the change in the message box below.</p>}
        </div>
      )}

      <div className="cf-card">
        <h3>Messages</h3>
        {thread.length === 0 && <p className="muted">No messages yet.</p>}
        <ul className="cf-thread">
          {thread.map((e) => <li key={e.id} className={e.actor}><b>{e.actor === "customer" ? "You" : "Event Invites team"}</b><p>{e.body}</p><small>{day(e.createdAt)}</small></li>)}
        </ul>
        <textarea className="cf-textarea" rows={3} value={message} maxLength={2000} onChange={(e) => setMessage(e.target.value)} aria-label="Message to our team" placeholder="Answer a question or add a detail" />
        {error && <p className="cf-error" role="alert">{error}</p>}
        <button className="btn btn-sm" disabled={sending || !message.trim()} onClick={() => respond("message")}>Send message</button>
      </div>

      <div className="cf-card">
        <h3>Your references</h3>
        <Attachments files={references} endpoint={`/api/custom/files?request=${r.id}`} label="Upload more references" onAdded={load} />
      </div>

      <details className="cf-card">
        <summary>View submitted requirements</summary>
        <DetailsSummary details={r.details} />
      </details>
    </>
  );
}

export default function MyDesigns() {
  const { id } = useParams();
  return (
    <Layout>
      <div className="page cf-page">
        <h1>My Custom Designs</h1>
        {id ? <RequestDetail id={id} /> : <RequestList />}
      </div>
    </Layout>
  );
}
