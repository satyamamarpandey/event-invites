import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { createInviteData, getTemplate } from "@/lib/invite";
import { uniqueSlug } from "@/lib/invites-server";

export async function GET() {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const invites = await prisma.invite.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ invites });
}

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const template = getTemplate(String(body.template || "royal"));
  const count = await prisma.invite.count({ where: { userId } });
  if (count >= 20) return NextResponse.json({ error: "Invite limit reached" }, { status: 429 });
  const data = createInviteData(template.id);
  const slug = await uniqueSlug(`${data.partner1}-weds-${data.partner2}`);
  const invite = await prisma.invite.create({ data: { userId, template: template.id, slug, data } });
  return NextResponse.json({ invite });
}
