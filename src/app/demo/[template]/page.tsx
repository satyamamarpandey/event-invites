import { notFound } from "next/navigation";
import InviteRenderer from "@/components/InviteRenderer";
import UseTemplateButton from "@/components/UseTemplateButton";
import { createInviteData, TEMPLATES } from "@/lib/invite";

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ template: t.id }));
}

export default async function Demo({ params }: { params: Promise<{ template: string }> }) {
  const { template } = await params;
  const t = TEMPLATES.find((x) => x.id === template);
  if (!t) notFound();
  return (
    <InviteRenderer
      data={createInviteData(t.id)}
      mode="demo"
      banner={
        <div className="preview-banner">
          Previewing the <b>{t.name}</b> template ·{" "}
          <UseTemplateButton template={t.id} label="Use this template →" className="link-btn" />
        </div>
      }
    />
  );
}
