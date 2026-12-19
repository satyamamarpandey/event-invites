import { STATUSES, statusLabel, type StatusId } from "@shared/custom";

const PATH: StatusId[] = ["received", "under_review", "in_progress", "ready_for_review", "completed", "delivered"];
/** Side states sit on the step they interrupt. */
const ON_PATH: Partial<Record<StatusId, StatusId>> = { awaiting_input: "under_review", revision_requested: "in_progress" };

export function StatusBadge({ status }: { status: StatusId }) {
  return <span className={`cf-badge cf-badge-${status}`}>{statusLabel(status)}</span>;
}

export function Timeline({ status }: { status: StatusId }) {
  const current = PATH.indexOf(ON_PATH[status] ?? status);
  return (
    <ol className="cf-timeline" aria-label="Progress">
      {PATH.map((id, i) => (
        <li key={id} className={i < current ? "past" : i === current ? "on" : ""} aria-current={i === current ? "step" : undefined}>
          {i === current && ON_PATH[status] ? statusLabel(status) : STATUSES.find((s) => s.id === id)!.label}
        </li>
      ))}
    </ol>
  );
}
