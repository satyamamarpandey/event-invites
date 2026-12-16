import { useEffect, useMemo, useRef, useState } from "react";
import Renderer from "@/invite/Renderer";
import type { TemplateDef } from "@/templates/types";
import { dataFromTemplate } from "@/lib/templates";
import type { InviteData } from "@shared/model";

const VIRTUAL_WIDTH = 390; // the invite is laid out at phone width, then scaled to fit

/** Real, live-rendered hero card of a template, scaled down. Mounts lazily when it nears the viewport. */
export default function TemplateThumb({ t, data: override }: { t: TemplateDef; data?: InviteData }) {
  const base = useMemo(() => dataFromTemplate(t), [t]);
  const data = override ?? base;
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / VIRTUAL_WIDTH);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") setNear(true);
    else {
      io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io?.disconnect(); } }, { rootMargin: "500px" });
      io.observe(el);
    }
    return () => { ro.disconnect(); io?.disconnect(); };
  }, []);
  const p = t.look.palette;
  return (
    <div ref={ref} className={`tpl-thumb-live ${near && scale ? "is-ready" : ""}`} style={{ background: `linear-gradient(160deg, ${p.background}, ${p.surface})` }}>
      {near && scale > 0 && (
        <div className="tpl-thumb-scale" style={{ width: VIRTUAL_WIDTH, transform: `scale(${scale})` }}>
          <Renderer data={data} template={t} mode="thumb" showOpener={false} />
        </div>
      )}
    </div>
  );
}
