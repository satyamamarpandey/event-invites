import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guestGuard } from "@/lib/public-invite";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const g = await guestGuard(req, (await params).slug, "rsvp", 10);
  if ("error" in g) return NextResponse.json({ error: g.error }, { status: g.status });
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim().slice(0, 120);
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  const str = (v: unknown, n: number) => (v ? String(v).trim().slice(0, n) : null);
  await prisma.rsvp.create({
    data: {
      inviteId: g.invite.id,
      name,
      contact: str(b.contact, 120),
      attending: !!b.attending,
      guests: Math.min(50, Math.max(1, Number(b.guests) || 1)),
      events: Array.isArray(b.events) ? b.events.slice(0, 20).map((e: unknown) => String(e).slice(0, 80)) : [],
      dietary: str(b.dietary, 200),
      answer: str(b.answer, 300),
      note: str(b.note, 500),
    },
  });
  return NextResponse.json({ ok: true });
}
