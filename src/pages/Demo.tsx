import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/invite/Renderer";
import UseTemplateButton from "@/components/UseTemplateButton";
import { getTemplate } from "@/templates/registry";
import { dataFromTemplate } from "@/lib/templates";
import NotFound from "./NotFound";

export default function Demo() {
  const { id } = useParams();
  const t = getTemplate(id);
  const data = useMemo(() => (t ? dataFromTemplate(t) : null), [t]);
  if (!t || !data) return <NotFound />;
  return (
    <Renderer
      key={t.id}
      data={data}
      template={t}
      mode="demo"
      banner={
        <div className="preview-banner">
          <Link to={`/templates/${t.occasion}`}>← All templates</Link> · Previewing <b>{t.name}</b> ·{" "}
          <UseTemplateButton templateId={t.id} label="Use this template →" className="link-btn" />
        </div>
      }
    />
  );
}
