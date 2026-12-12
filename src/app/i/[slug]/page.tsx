import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import InviteRenderer from "@/components/InviteRenderer";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { coupleTitle, normalizeInviteData } from "@/lib/invite";
import { formatDate } from "@/lib/datetime";
import { absoluteUrl } from "@/lib/storage";
import { APP_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";

const getInvite = cache((slug: string) => prisma.invite.findUnique({ where: { slug } }));

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<{ to?: string; ev?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const invite = await getInvite((await params).slug);
  if (!invite) return { title: "Invitation not found" };
  if (!invite.paid) return { title: "Wedding invitation", robots: { index: false, follow: false } };
  const d = normalizeInviteData(invite.data, invite.template);
  const title = `${coupleTitle(d)} · Wedding Invitation`;
  const description = `${formatDate(d.date, d.locale)} · ${d.venueName}. You're invited! Tap to open.`;
  const image = d.shareImage || d.gallery.photos[0];
  const images = image ? [{ url: absoluteUrl(image), width: 1200, height: 630, alt: coupleTitle(d) }] : undefined;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", url: absoluteUrl(`/i/${invite.slug}`), siteName: APP_NAME, images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images: images?.map((i) => i.url) },
  };
}

export default async function PublicInvite({ params, searchParams }: Params) {
  const { slug } = await params;
  const { to, ev } = await searchParams;
  const invite = await getInvite(slug);
  if (!invite) notFound();
  const userId = await getUserId();
  const isOwner = userId === invite.userId;

  if (!invite.paid && !isOwner) {
    return (
      <main className="page page-narrow center" style={{ paddingTop: 120 }}>
        <h1>This invitation isn&apos;t live yet</h1>
        <p className="muted">The couple is still putting the finishing touches on it. Please check back soon.</p>
      </main>
    );
  }

  const d = normalizeInviteData(invite.data, invite.template);
  if (invite.paid && !isOwner) await prisma.invite.update({ where: { id: invite.id }, data: { views: { increment: 1 } } }).catch(() => {});

  const [wishes, photos] = await Promise.all([
    prisma.wish.findMany({ where: { inviteId: invite.id, hidden: false }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, name: true, message: true } }),
    prisma.albumPhoto.findMany({ where: { inviteId: invite.id }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, url: true, uploaderName: true } }),
  ]);

  const guestName = to ? String(to).slice(0, 60) : undefined;

  return (
    <InviteRenderer
      data={d}
      mode={invite.paid ? "live" : "preview"}
      slug={invite.slug}
      guestName={guestName}
      eventIds={ev ? String(ev).split(",").slice(0, 30) : undefined}
      initialWishes={wishes}
      initialPhotos={photos}
      banner={
        !invite.paid ? (
          <div className="preview-banner">
            Preview: only you can see this. <a href={`/edit/${invite.id}`}>Publish it</a> to share with guests.
          </div>
        ) : undefined
      }
    />
  );
}
