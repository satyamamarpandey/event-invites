import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite } from "@/lib/invites-server";

// Owner tools: hide/show wishes, delete wishes, guest photos and RSVPs.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const invite = await getOwnedInvite((await params).id, userId);
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { type, itemId, action } = await req.json();
  const where = { id: String(itemId), inviteId: invite.id };
  if (type === "wish" && (action === "hide" || action === "show"))
    await prisma.wish.updateMany({ where, data: { hidden: action === "hide" } });
  else if (type === "wish" && action === "delete") await prisma.wish.deleteMany({ where });
  else if (type === "photo" && action === "delete") await prisma.albumPhoto.deleteMany({ where });
  else if (type === "rsvp" && action === "delete") await prisma.rsvp.deleteMany({ where });
  else return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  return NextResponse.json({ ok: true });
}
