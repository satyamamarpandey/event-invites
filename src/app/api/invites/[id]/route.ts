import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite, RESERVED_SLUGS, uniqueSlug } from "@/lib/invites-server";
import { getTemplate, normalizeInviteData, slugify } from "@/lib/invite";
import { ensureShareImage } from "@/lib/share-image";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const invite = await getOwnedInvite((await params).id, userId);
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ invite });
}

const allowedUrl = (u: string) => {
  const s3 = process.env.S3_PUBLIC_URL;
  return u.startsWith("/uploads/") || (!!s3 && u.startsWith(s3));
};

export async function PATCH(req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const invite = await getOwnedInvite((await params).id, userId);
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const raw = await req.text();
  if (raw.length > 300_000) return NextResponse.json({ error: "Invite is too large" }, { status: 413 });
  const body = JSON.parse(raw || "{}");
  const update: { data?: object; slug?: string; template?: string } = {};

  if (body.template) update.template = getTemplate(String(body.template)).id;

  if (body.slug !== undefined && body.slug !== invite.slug) {
    const slug = String(body.slug).toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(slug) || RESERVED_SLUGS.has(slug))
      return NextResponse.json({ error: "Links can use 3–60 lowercase letters, numbers and dashes" }, { status: 400 });
    const taken = await prisma.invite.findUnique({ where: { slug } });
    if (taken) return NextResponse.json({ error: "That link is already taken" }, { status: 409 });
    update.slug = slug;
  }

  if (body.data) {
    let data = normalizeInviteData(body.data, update.template || invite.template);
    // Only media from our own storage, and keep server-managed fields from the stored copy.
    data.gallery.photos = data.gallery.photos.filter((u) => typeof u === "string" && allowedUrl(u)).slice(0, 30);
    if (data.music.url && !allowedUrl(data.music.url)) data.music = { url: "", name: "" };
    const prev = normalizeInviteData(invite.data, invite.template);
    data.shareImage = prev.shareImage;
    data.shareImageSource = prev.shareImageSource;
    data = await ensureShareImage(data, invite.id);
    update.data = data;
    // Until the couple publishes or picks a link themselves, keep the link in step with their names.
    const autoPrev = slugify(`${prev.partner1}-weds-${prev.partner2}`);
    const autoNext = slugify(`${data.partner1}-weds-${data.partner2}`);
    if (!invite.paid && !update.slug && autoPrev !== autoNext && invite.slug.startsWith(autoPrev))
      update.slug = await uniqueSlug(autoNext, invite.id);
  }

  const saved = await prisma.invite.update({ where: { id: invite.id }, data: update });
  return NextResponse.json({ invite: saved });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const invite = await getOwnedInvite((await params).id, userId);
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.invite.delete({ where: { id: invite.id } });
  return NextResponse.json({ ok: true });
}
