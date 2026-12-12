import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import TemplateThumb from "@/components/TemplateThumb";
import UseTemplateButton from "@/components/UseTemplateButton";
import { TEMPLATE_TAGS, TEMPLATES } from "@/lib/invite";

export const metadata = { title: "Templates" };

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await searchParams;
  const list = tag ? TEMPLATES.filter((t) => t.tags.includes(tag)) : TEMPLATES;
  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1>Choose a template</h1>
        <p className="muted" style={{ fontSize: 18, marginBottom: 30 }}>
          Every template can be recoloured, and you can keep or remove any page. Switching templates later keeps all your details.
        </p>
        <div className="tabs">
          <Link href="/templates" className={`chip ${!tag ? "on" : ""}`}>All</Link>
          {TEMPLATE_TAGS.map((t) => (
            <Link key={t} href={`/templates?tag=${encodeURIComponent(t)}`} className={`chip ${tag === t ? "on" : ""}`}>{t}</Link>
          ))}
        </div>
        <p className="hint" style={{ marginBottom: 18 }}>Every template works for any tradition: change the blessing symbol, colours and wording in the editor.</p>
        <div className="tpl-grid">
          {list.map((t) => (
            <div className="tpl-card" key={t.id}>
              <TemplateThumb t={t} />
              <div className="tpl-body">
                <span className="best">{t.bestFor}</span>
                <h3>{t.name}</h3>
                <p>{t.description}</p>
                <div className="tpl-actions">
                  <Link className="btn btn-sm btn-ghost" href={`/demo/${t.id}`}>Live preview</Link>
                  <UseTemplateButton template={t.id} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
