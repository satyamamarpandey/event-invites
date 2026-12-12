import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import Editor from "@/components/Editor";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite } from "@/lib/invites-server";
import { normalizeInviteData } from "@/lib/invite";
import { countryFromHeaders, currencyForCountry } from "@/lib/pricing";
import { APP_URL } from "@/lib/brand";

export const metadata = { title: "Edit invitation" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getUserId();
  if (!userId) redirect(`/signin?callbackUrl=/edit/${id}`);
  const invite = await getOwnedInvite(id, userId);
  if (!invite) notFound();
  const currency = currencyForCountry(countryFromHeaders(await headers()));
  return (
    <Editor
      invite={{ id: invite.id, slug: invite.slug, template: invite.template, paid: invite.paid, data: normalizeInviteData(invite.data, invite.template) }}
      appUrl={APP_URL}
      defaultCurrency={currency}
    />
  );
}
