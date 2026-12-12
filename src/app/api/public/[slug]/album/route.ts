import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guestGuard } from "@/lib/public-invite";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, saveFile } from "@/lib/storage";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const g = await guestGuard(req, (await params).slug, "album", 40);
  if ("error" in g) return NextResponse.json({ error: g.error }, { status: g.status });
  const count = await prisma.albumPhoto.count({ where: { inviteId: g.invite.id } });
  if (count >= 2000) return NextResponse.json({ error: "The album is full" }, { status: 429 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob) || !ALLOWED_IMAGE_TYPES.includes(file.type)) return NextResponse.json({ error: "Please upload a photo" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Photo is too large" }, { status: 413 });
  const url = await saveFile(Buffer.from(await file.arrayBuffer()), file.type, `invites/${g.invite.id}/album`);
  const name = String(form.get("name") || "").trim().slice(0, 80) || null;
  const photo = await prisma.albumPhoto.create({ data: { inviteId: g.invite.id, url, uploaderName: name } });
  return NextResponse.json({ id: photo.id, url });
}
