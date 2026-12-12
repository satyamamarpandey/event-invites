import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite } from "@/lib/invites-server";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // avoid spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!userId) return new Response("Sign in required", { status: 401 });
  const invite = await getOwnedInvite((await params).id, userId);
  if (!invite) return new Response("Not found", { status: 404 });
  const rows = await prisma.rsvp.findMany({ where: { inviteId: invite.id }, orderBy: { createdAt: "asc" } });
  const header = ["Name", "Contact", "Attending", "Guests", "Events", "Dietary", "Answer", "Note", "Received"];
  const lines = rows.map((r) =>
    [r.name, r.contact, r.attending ? "Yes" : "No", r.attending ? r.guests : 0, r.events.join("; "), r.dietary, r.answer, r.note, r.createdAt.toISOString()]
      .map(cell)
      .join(","),
  );
  return new Response("﻿" + [header.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rsvps-${invite.slug}.csv"`,
    },
  });
}
