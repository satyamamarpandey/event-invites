import { getTemplate } from "@/templates/registry";
import { EVENT_TYPES, type CustomDetails } from "@shared/custom";

type Row = [string, string];

export const eventLabel = (id: string): string => EVENT_TYPES.find((t) => t.id === id)?.label ?? id;
export const templateName = (id: string): string => (id ? getTemplate(id)?.name ?? id : "Designed from scratch");

export function detailGroups(d: CustomDetails): { title: string; step: number; rows: Row[] }[] {
  const functions = d.functions.map((f) => [f.name, f.date, f.time, f.venue].filter(Boolean).join(", ")).join("\n");
  return [
    { title: "Contact", step: 0, rows: [["Name", d.name], ["Email", d.email], ["Phone", d.phone], ["WhatsApp", d.whatsapp], ["Country", d.country], ["Contact me by", d.contactMethod]] },
    { title: "Event", step: 1, rows: [["Event type", eventLabel(d.eventType)], ["Event name", d.eventName], ["Names on the invitation", d.names], ["Date", d.date || "Not confirmed yet"], ["Time", d.time], ["Time zone", d.timezone], ["Venue", d.venueName], ["Address", d.venueAddress], ["Other functions", functions], ["Language", d.language], ["Still to be confirmed", d.unconfirmed ? "Yes, some details" : ""]] },
    { title: "Design", step: 2, rows: [["Template", templateName(d.template)], ["Colours", d.colours], ["Style", d.style], ["Theme", d.theme], ["Cultural or religious", d.culture], ["Animation", d.animation], ["Music", [d.musicChoice, d.music].filter(Boolean).join(": ")], ["Welcome screen", d.welcomeChoice], ["Wording", d.wording], ["Special instructions", d.instructions]] },
    { title: "References", step: 3, rows: [["Links", d.links]] },
  ];
}

export default function DetailsSummary({ details, onEdit }: { details: CustomDetails; onEdit?: (step: number) => void }) {
  return (
    <div className="cf-summary">
      {detailGroups(details).map((g) => (
        <section key={g.title}>
          <header>
            <h3>{g.title}</h3>
            {onEdit && <button type="button" className="link-btn" onClick={() => onEdit(g.step)}>Edit<span className="sr-only"> {g.title}</span></button>}
          </header>
          <dl>
            {g.rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
