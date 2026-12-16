import { useEffect, useState } from "react";
import ShareActions from "./ShareActions";
import { api } from "@/lib/api";
import { inviteUrl, isLocalUrl } from "@shared/links";

type Group = { token: string; name: string; events: string[] };
type Props = { inviteId: string; slug: string; siteUrl: string; message: string; events: { id: string; name: string }[] };

/** Sharing for a published invitation: one link for everyone first, then groups and addressed links. */
export default function LivePanel({ inviteId, slug, siteUrl, message, events }: Props) {
  const url = inviteUrl(siteUrl, slug);
  const [groups, setGroups] = useState<Group[]>([]);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  const [guest, setGuest] = useState("");
  const [forGroup, setForGroup] = useState("");
  const path = `/api/invites/${inviteId}/groups`;

  useEffect(() => {
    api<{ groups: Group[] }>(path).then((r) => setGroups(r.groups ?? [])).catch(() => setProblem("Couldn't load your group links."));
  }, [path]);

  const change = async (request: Promise<{ groups: Group[] }>) => {
    setProblem("");
    try {
      setGroups((await request).groups ?? []);
      return true;
    } catch (e) {
      setProblem((e as Error).message);
      return false;
    }
  };
  const create = async () => {
    if (await change(api(path, { method: "POST", json: { name, events: picked } }))) { setName(""); setPicked([]); }
  };
  const remove = (g: Group) => {
    if (confirm(`Delete the link for "${g.name}"? Guests who have it will no longer be able to open it.`)) change(api(`${path}/${g.token}`, { method: "DELETE" }));
  };

  const groupUrl = (g: Group) => inviteUrl(siteUrl, g.token);
  const eventNames = (ids: string[]) => events.filter((e) => ids.includes(e.id)).map((e) => e.name || "Untitled").join(", ") || "No functions";
  const chosen = groups.find((g) => g.token === forGroup);
  const addressed = `${chosen ? groupUrl(chosen) : url}?to=${encodeURIComponent(guest.trim())}`;

  return (
    <div className="publish-box live-box">
      <strong>Your invitation is live!</strong>
      {isLocalUrl(siteUrl) && <p className="local-note">Local preview link: it only opens on this computer and cannot be shared.</p>}
      <p className="share-title">Share with everyone</p>
      <p className="hint">Share this single link with all your guests. Each guest can personalize their invitation when they open it.</p>
      <p className="share-link">{url}</p>
      <ShareActions url={url} message={message} qrName={slug} primary />
      <a className="btn btn-sm btn-ghost" href={`/i/${slug}`} target="_blank" rel="noreferrer">View Live Invitation</a>

      {events.length > 1 && (
        <details className="share-more">
          <summary>Share selected events</summary>
          <p className="hint">A link for a group of guests shows only the functions you pick. Your main link always shows all of them, so send these guests the group link only.</p>
          {groups.map((g) => (
            <div key={g.token} className="share-group">
              <p><b>{g.name}</b><br /><span className="hint">{eventNames(g.events)}</span></p>
              <p className="share-link">{groupUrl(g)}</p>
              <ShareActions url={groupUrl(g)} message={message} qrName={`${slug}-${g.name}`} />
              <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(g)}>Delete group link</button>
            </div>
          ))}
          <input type="text" placeholder="Group name, e.g. Family" aria-label="Group name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <div className="share-checks">
            {events.map((e) => (
              <label key={e.id} className="check">
                <input type="checkbox" checked={picked.includes(e.id)} onChange={(ev) => setPicked((p) => (ev.target.checked ? [...p, e.id] : p.filter((x) => x !== e.id)))} />
                {e.name || "Untitled"}
              </label>
            ))}
          </div>
          <button type="button" className="btn btn-sm" onClick={create} disabled={!name.trim() || !picked.length}>Create group link</button>
          {problem && <p className="hint" role="alert">{problem}</p>}
        </details>
      )}

      <details className="share-more">
        <summary>Advanced sharing: a link for one guest</summary>
        <p className="hint">Puts their name on the invitation without asking them for it. You don&apos;t need this: the link above works for everyone.</p>
        <input type="text" placeholder="e.g. Sharma family" aria-label="Guest name" maxLength={80} value={guest} onChange={(e) => setGuest(e.target.value)} />
        {groups.length > 0 && (
          <select aria-label="Functions for this guest" value={forGroup} onChange={(e) => setForGroup(e.target.value)}>
            <option value="">All functions</option>
            {groups.map((g) => <option key={g.token} value={g.token}>{g.name}</option>)}
          </select>
        )}
        {guest.trim() && (
          <>
            <p className="share-link">{addressed}</p>
            <ShareActions url={addressed} message={message} qrName={`${slug}-guest`} />
          </>
        )}
      </details>
    </div>
  );
}
