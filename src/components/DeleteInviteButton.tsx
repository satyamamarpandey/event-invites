"use client";
import { useRouter } from "next/navigation";

export default function DeleteInviteButton({ id, paid }: { id: string; paid: boolean }) {
  const router = useRouter();
  const del = async () => {
    const msg = paid
      ? "This invitation is live. Deleting it breaks the link for every guest and removes all RSVPs, wishes and photos. Delete anyway?"
      : "Delete this draft?";
    if (!confirm(msg)) return;
    const res = await fetch(`/api/invites/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  };
  return <button className="btn btn-sm btn-danger" onClick={del}>Delete</button>;
}
