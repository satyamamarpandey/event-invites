import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, signIn, useMe } from "@/lib/api";
import { getTemplate } from "@/templates/registry";
import { dataFromTemplate } from "@/lib/templates";

export default function NewInvite() {
  const { templateId } = useParams();
  const { me } = useMe();
  const nav = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!me || started.current) return;
    if (!me.user) return signIn(`/new/${templateId}`);
    const t = getTemplate(templateId);
    if (!t) return setError("That template doesn't exist.");
    started.current = true;
    api<{ invite: { id: string } }>("/api/invites", { method: "POST", json: { template: t.id, data: dataFromTemplate(t) } })
      .then((r) => nav(`/edit/${r.invite.id}`, { replace: true }))
      .catch((e) => setError(e.message));
  }, [me, templateId, nav]);
  return <div className="page center" style={{ paddingTop: 120 }}>{error ? <p>{error}</p> : <p className="muted">Preparing your invitation…</p>}</div>;
}
