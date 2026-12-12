import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite } from "@/lib/invites-server";
import { ALLOWED_AUDIO_TYPES, ALLOWED_IMAGE_TYPES, MAX_AUDIO_BYTES, MAX_UPLOAD_BYTES, saveFile } from "@/lib/storage";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const invite = await getOwnedInvite((await params).id, userId);
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) return NextResponse.json({ error: "No file" }, { status: 400 });
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
  const isAudio = ALLOWED_AUDIO_TYPES.includes(file.type);
  if (!isImage && !isAudio) return NextResponse.json({ error: "Use a JPG, PNG, WebP image or an MP3/M4A song" }, { status: 400 });
  if (file.size > (isAudio ? MAX_AUDIO_BYTES : MAX_UPLOAD_BYTES)) return NextResponse.json({ error: "File is too large" }, { status: 413 });
  const url = await saveFile(Buffer.from(await file.arrayBuffer()), file.type, `invites/${invite.id}/${isAudio ? "music" : "gallery"}`);
  return NextResponse.json({ url });
}
