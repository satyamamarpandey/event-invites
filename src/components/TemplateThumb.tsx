import { useMemo } from "react";
import Renderer from "@/invite/Renderer";
import type { TemplateDef } from "@/templates/types";
import { dataFromTemplate } from "@/lib/templates";

/** Real, live-rendered hero card of a template, scaled down. */
export default function TemplateThumb({ t }: { t: TemplateDef }) {
  const data = useMemo(() => dataFromTemplate(t), [t]);
  return (
    <div className="tpl-thumb-live" style={{ background: t.look.palette.background }}>
      <div className="tpl-thumb-scale">
        <Renderer data={data} template={t} mode="thumb" showOpener={false} />
      </div>
    </div>
  );
}
