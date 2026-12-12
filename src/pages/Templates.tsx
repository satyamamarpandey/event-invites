import { Link, useParams, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import TemplateThumb from "@/components/TemplateThumb";
import UseTemplateButton from "@/components/UseTemplateButton";
import { getOccasion, OCCASIONS } from "@shared/model";
import { allTags, templatesFor } from "@/templates/registry";

export default function Templates() {
  const { occasion: occParam } = useParams();
  const occ = getOccasion(occParam);
  const [sp, setSp] = useSearchParams();
  const tag = sp.get("tag");
  const base = templatesFor(occ.id);
  const list = tag ? base.filter((t) => t.tags.includes(tag)) : base;
  return (
    <Layout>
      <div className="page">
        <div className="tabs">
          {OCCASIONS.map((o) => <Link key={o.id} to={`/templates/${o.id}`} className={`chip ${o.id === occ.id ? "on" : ""}`}>{o.emoji} {o.label}</Link>)}
        </div>
        <h1>{occ.label} templates</h1>
        <div className="tabs">
          <button className={`chip ${!tag ? "on" : ""}`} onClick={() => setSp({})}>All</button>
          {allTags(base).map(({ tag: t, n }) => <button key={t} className={`chip ${tag === t ? "on" : ""}`} onClick={() => setSp({ tag: t })}>{t} ({n})</button>)}
        </div>
        <div className="tpl-grid">
          {list.map((t) => (
            <div className="tpl-card" key={t.id}>
              <TemplateThumb t={t} />
              <div className="tpl-body">
                <h3>{t.name}</h3>
                <p>{t.description}</p>
                <div className="tpl-actions">
                  <Link className="btn btn-sm btn-ghost" to={`/demo/${t.id}`}>Preview</Link>
                  <UseTemplateButton templateId={t.id} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
