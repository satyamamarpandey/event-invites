// Renders any template with a fixed scenario at a fixed width. Served by `vite` only; not part of the production build.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import Renderer from "@/invite/Renderer";
import { TEMPLATES, getTemplate } from "@/templates/registry";
import { fixture, SCENARIOS, type Scenario } from "./fixtures";
import "@/styles/app.css";
import "@/styles/refinements.css";
import "@/styles/custom.css";

type Job = { id: string; scenario: Scenario; width: number; opener?: boolean; typed?: boolean; name1?: string; guest?: string; events?: number; key: number };

let push: (j: Job) => void = () => {};

function Harness() {
  const [job, setJob] = useState<Job | null>(null);
  push = setJob;
  if (!job) return null;
  const tpl = getTemplate(job.id)!;
  const fixed = fixture(tpl, job.scenario);
  const data = fixed.data;
  const guest = job.guest ?? fixed.guest;
  if (job.name1 !== undefined) data.name1 = job.name1;
  if (job.events !== undefined) data.events = Array.from({ length: job.events }, (_, i) => ({ ...data.events[i % data.events.length], id: `n${i}` }));
  if (job.typed !== undefined) data.hero = { ...data.hero, typeNames: job.typed };
  return (
    <div id="stage" style={{ width: job.width }}>
      <Renderer key={job.key} data={data} template={tpl} mode="preview" slug="test" guestName={guest || undefined} showOpener={!!job.opener} />
    </div>
  );
}

let n = 0;
declare global {
  interface Window {
    harness: {
      scenarios: readonly string[];
      templates: { id: string; name: string; occasion: string; opener: string; fonts: string[]; nameMode: string }[];
      render: (j: Omit<Job, "key">, keep?: boolean) => void;
    };
  }
}

window.harness = {
  scenarios: SCENARIOS,
  templates: TEMPLATES.map((t) => {
    const d = fixture(t, "normal").data;
    return { id: t.id, name: t.name, occasion: t.occasion, opener: d.opener, fonts: [d.headingFont, d.bodyFont, d.scriptFont], nameMode: d.nameMode };
  }),
  render: (j, keep) => flushSync(() => push({ ...j, key: keep ? n : ++n })),
};

createRoot(document.getElementById("root")!).render(<Harness />);
