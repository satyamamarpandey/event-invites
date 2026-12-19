// Every message is saved first, so nothing is lost when no mail provider is configured or a send fails.
import { newId, now, type Env } from "./env";

type Mail = { to: string; subject: string; body: string };
type Row = { id: string; to_email: string; subject: string; body: string };

export const mailReady = (env: Env): boolean => !!(env.RESEND_API_KEY && env.MAIL_FROM);

async function deliver(env: Env, row: Row): Promise<void> {
  let error = "";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": row.id },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [row.to_email], subject: row.subject, text: row.body }),
    });
    if (!res.ok) error = `HTTP ${res.status}`;
  } catch (e) {
    error = e instanceof Error ? e.message : "Network error";
  }
  if (error) console.error("Email not sent", row.id, error);
  await env.DB.prepare("UPDATE email_outbox SET status = ?, attempts = attempts + 1, error = ? WHERE id = ?")
    .bind(error ? "failed" : "sent", error.slice(0, 200), row.id)
    .run();
}

export async function queueMail(env: Env, mail: Mail): Promise<void> {
  const row: Row = { id: newId(), to_email: mail.to, subject: mail.subject, body: mail.body };
  await env.DB.prepare("INSERT INTO email_outbox (id, to_email, subject, body, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(row.id, row.to_email, row.subject, row.body, now())
    .run();
  if (mailReady(env)) await deliver(env, row);
}

/** Sends what is still waiting or failed (up to five tries each). Returns how many were attempted. */
export async function retryMail(env: Env): Promise<number> {
  if (!mailReady(env)) return 0;
  const { results } = await env.DB.prepare("SELECT id, to_email, subject, body FROM email_outbox WHERE status != 'sent' AND attempts < 5 ORDER BY created_at LIMIT 20").all<Row>();
  for (const row of results) await deliver(env, row);
  return results.length;
}

export async function unsentCount(env: Env): Promise<number> {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_outbox WHERE status != 'sent'").first<{ n: number }>();
  return r?.n ?? 0;
}
