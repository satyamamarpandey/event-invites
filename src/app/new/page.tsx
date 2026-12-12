import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { createInviteData, getTemplate } from "@/lib/invite";
import { uniqueSlug } from "@/lib/invites-server";

// Landing spot after Google sign-in from "Use this template".
export default async function NewInvite({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template: t } = await searchParams;
  const userId = await getUserId();
  if (!userId) redirect(`/signin?callbackUrl=${encodeURIComponent(`/new?template=${t || "royal"}`)}`);
  const template = getTemplate(t || "royal");
  const data = createInviteData(template.id);
  const slug = await uniqueSlug(`${data.partner1}-weds-${data.partner2}`);
  const invite = await prisma.invite.create({ data: { userId, template: template.id, slug, data } });
  redirect(`/edit/${invite.id}`);
}
