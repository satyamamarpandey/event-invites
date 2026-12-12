import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guestGuard } from "@/lib/public-invite";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const g = await guestGuard(req, (await params).slug, "wish", 8);
  if ("error" in g) return NextResponse.json({ error: g.error }, { status: g.status });
  const { name, message } = await req.json().catch(() => ({}));
  const n = String(name || "").trim().slice(0, 80);
  const m = String(message || "").trim().slice(0, 1000);
  if (!n || !m) return NextResponse.json({ error: "Name and message are required" }, { status: 400 });
  const wish = await prisma.wish.create({ data: { inviteId: g.invite.id, name: n, message: m }, select: { id: true, name: true, message: true } });
  return NextResponse.json({ wish });
}
