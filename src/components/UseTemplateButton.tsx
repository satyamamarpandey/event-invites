"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";

export default function UseTemplateButton({ template, label = "Use this template", className = "btn btn-sm" }: { template: string; label?: string; className?: string }) {
  const { status } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (status !== "authenticated") return signIn("google", { callbackUrl: `/new?template=${template}` });
    setBusy(true);
    const res = await fetch("/api/invites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ template }) });
    const j = await res.json();
    if (res.ok) router.push(`/edit/${j.invite.id}`);
    else {
      alert(j.error || "Something went wrong");
      setBusy(false);
    }
  };
  return (
    <button className={className} onClick={go} disabled={busy}>
      {busy ? "Creating…" : label}
    </button>
  );
}
