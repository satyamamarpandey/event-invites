import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Layout from "@/components/Layout";
import TemplateThumb from "@/components/TemplateThumb";
import Field from "@/components/custom/Field";
import Attachments from "@/components/custom/Attachments";
import DetailsSummary, { eventLabel, templateName } from "@/components/custom/DetailsSummary";
import { api, signIn, useMe, CLERK_KEY } from "@/lib/api";
import { getTemplate, TEMPLATES, templatesFor } from "@/templates/registry";
import { OCCASIONS } from "@shared/model";
import { MUSIC_CHOICES, UPLOAD_SONG, WELCOME_CHOICES } from "@shared/custom";
import {
  CONTACT_METHODS, DAY_MS, DESIGN_STYLES, EMPTY_DETAILS, EVENT_TYPES, STEP_FIELDS, TURNAROUND_DAYS,
  daysUntil, statusLabel, validateDetails,
  type CustomDetails, type DetailErrors, type RequestFile, type RequestSummary,
} from "@shared/custom";

const STEPS = ["Contact", "Event", "Design", "Photos & references", "Review"];
const DRAFT_KEY = "ei:custom-draft";
const COLOURS = ["Maroon & gold", "Ivory & sage", "Blush pink", "Royal blue", "Emerald", "Black & gold"];

type Draft = { details: CustomDetails; step: number; key: string; sourceInviteId: string };

const dateText = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function startDraft(params: URLSearchParams): Draft {
  let saved: Partial<Draft> = {};
  try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}"); } catch { saved = {}; }
  let details: CustomDetails = { ...EMPTY_DETAILS, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, ...saved.details };
  const template = getTemplate(params.get("template") ?? undefined);
  if (template) details = { ...details, template: template.id, eventType: template.occasion };
  return { details, step: saved.step ?? 0, key: saved.key || crypto.randomUUID(), sourceInviteId: params.get("from") || saved.sourceInviteId || "" };
}

const isSong = (f: RequestFile) => f.mime.startsWith("audio/");

export default function CustomDesign() {
  const [params] = useSearchParams();
  const { me } = useMe();
  const [draft, setDraft] = useState<Draft>(() => startDraft(params));
  const [errors, setErrors] = useState<DetailErrors>({});
  const [files, setFiles] = useState<RequestFile[]>([]);
  const [ack, setAck] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState<RequestSummary | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const { details: d, step } = draft;

  useEffect(() => {
    if (done) localStorage.removeItem(DRAFT_KEY);
    else localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft, done]);

  useEffect(() => {
    if (!me?.user) return;
    setDraft((x) => ({ ...x, details: { ...x.details, name: x.details.name || me.user!.name || "", email: x.details.email || me.user!.email } }));
    api<{ files: RequestFile[] }>("/api/custom/files").then((r) => setFiles(r.files)).catch((e: Error) => setProblem(e.message));
  }, [me?.user?.id]);

  const set = <K extends keyof CustomDetails>(key: K, value: CustomDetails[K]) => {
    setDraft((x) => ({ ...x, details: { ...x.details, [key]: value } }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };
  const field = (key: keyof CustomDetails) => ({ value: d[key] as string, error: errors[key], onChange: (v: string) => set(key, v) });

  const show = (next: number) => {
    setDraft((x) => ({ ...x, step: next }));
    requestAnimationFrame(() => { top.current?.scrollIntoView({ block: "start" }); top.current?.focus({ preventScroll: true }); });
  };
  const stepErrors = (n: number): DetailErrors => {
    const all = validateDetails(d);
    return Object.fromEntries((STEP_FIELDS[n] ?? []).filter((k) => all[k]).map((k) => [k, all[k]]));
  };
  const next = () => {
    const found = stepErrors(step);
    setErrors(found);
    if (Object.keys(found).length) requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
    else show(step + 1);
  };

  const remove = async (f: RequestFile) => {
    try {
      await api(`/api/custom/files/${f.id}`, { method: "DELETE" });
      setFiles((list) => list.filter((x) => x.id !== f.id));
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Could not remove the file");
    }
  };

  const submit = async () => {
    if (busy.current) return;
    for (let n = 0; n < STEP_FIELDS.length; n++) {
      const found = stepErrors(n);
      if (Object.keys(found).length) { setErrors(found); return show(n); }
    }
    if (!ack) return setProblem("Please tick the delivery acknowledgement.");
    busy.current = true;
    setSending(true);
    setProblem("");
    try {
      const r = await api<{ request: RequestSummary }>("/api/custom/requests", {
        method: "POST",
        json: { idempotencyKey: draft.key, details: { ...d, sourceInviteId: draft.sourceInviteId || undefined }, fileIds: files.map((f) => f.id), acknowledged: true },
      });
      setDone(r.request);
      window.scrollTo(0, 0);
    } catch (e) {
      setProblem(`${e instanceof Error ? e.message : "Could not send"} Your details are saved on this device, so you can try again.`);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  const until = daysUntil(d.date, Date.now());
  const template = getTemplate(d.template);

  if (done)
    return (
      <Layout>
        <div className="page cf-page cf-done">
          <div className="cf-seal" aria-hidden><img src="/brand/seal.png" alt="" width={84} height={85} /></div>
          <h1>Your invitation is in good hands.</h1>
          <p>Thank you for sharing your vision with us. Our team will review your requirements and create a personalized digital invitation for your celebration.</p>
          <dl className="cf-facts">
            <div><dt>Request ID</dt><dd>{done.code}</dd></div>
            <div><dt>Submitted</dt><dd>{dateText(done.createdAt)}</dd></div>
            <div><dt>Expected delivery</dt><dd>{dateText(done.dueAt)}</dd></div>
            <div><dt>Template</dt><dd>{templateName(done.template)}</dd></div>
            <div><dt>Status</dt><dd>{statusLabel(done.status)}</dd></div>
          </dl>
          <div className="cf-actions cf-actions-center">
            <Link className="btn btn-lg" to={`/my-designs/${done.id}`}>Track My Request</Link>
            <Link className="btn btn-lg btn-ghost" to="/">Back to Homepage</Link>
          </div>
        </div>
      </Layout>
    );

  return (
    <Layout>
      <div className="page cf-page">
        <header className="cf-head">
          <p className="kicker">Personalize It for Me</p>
          <h1>Let us design your invitation</h1>
          <p>Tell us about your celebration and our team will prepare a digital invitation within {TURNAROUND_DAYS} days. We confirm any quotation with you before there is anything to pay.</p>
          {me?.user && <Link className="link-btn" to="/my-designs">My Custom Designs</Link>}
        </header>

        <ol className="cf-progress" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? "on" : i < step ? "past" : ""} aria-current={i === step ? "step" : undefined}>
              <button type="button" disabled={i > step} onClick={() => show(i)}><b>{i + 1}</b><span>{s}</span></button>
            </li>
          ))}
        </ol>

        <form className="cf-card" noValidate onSubmit={(e) => { e.preventDefault(); if (step < STEPS.length - 1) next(); else submit(); }}>
          <div ref={top} tabIndex={-1} className="cf-step-title"><h2>{STEPS[step]}</h2></div>

          {step === 0 && (
            <div className="cf-grid">
              <Field label="Full name" required autoComplete="name" {...field("name")} />
              <Field label="Email address" required type="email" autoComplete="email" {...field("email")} />
              <Field label="Phone number" required type="tel" autoComplete="tel" {...field("phone")} />
              <Field label="WhatsApp number" type="tel" {...field("whatsapp")} />
              <Field label="Country" required autoComplete="country-name" {...field("country")} />
              <Field label="Preferred contact method" required options={CONTACT_METHODS.map((m) => ({ value: m, label: m }))} {...field("contactMethod")} />
            </div>
          )}

          {step === 1 && (
            <div className="cf-grid">
              <Field label="Event type" required options={[{ value: "", label: "Choose one" }, ...EVENT_TYPES.map((t) => ({ value: t.id, label: t.label }))]} {...field("eventType")} />
              <Field label="Event name" required placeholder="Aanya & Rohan’s wedding" {...field("eventName")} />
              <Field label="Names to appear on the invitation" required {...field("names")} />
              <Field label="Preferred invitation language" required {...field("language")} />
              <Field label="Event date" type="date" required={!d.unconfirmed} {...field("date")} />
              <Field label="Event time" type="time" {...field("time")} />
              <Field label="Time zone" {...field("timezone")} />
              <Field label="Venue name" {...field("venueName")} />
              <Field label="Venue address" multiline {...field("venueAddress")} />
              <label className="cf-check cf-wide"><input type="checkbox" checked={d.unconfirmed} onChange={(e) => set("unconfirmed", e.target.checked)} /> Some details are not confirmed yet</label>
              {until !== null && until < TURNAROUND_DAYS && (
                <p className="cf-note cf-wide" role="status">
                  Your event is {until < 0 ? "in the past. Please check the date." : `only ${until} day${until === 1 ? "" : "s"} away. Our standard turnaround is ${TURNAROUND_DAYS} days and we cannot promise a faster delivery.`}{" "}
                  {until >= 0 && <>You can still send this as an availability enquiry, or <Link to="/contact">ask us first</Link>.</>}
                </p>
              )}
              <fieldset className="cf-wide cf-functions">
                <legend>Additional ceremonies or functions <small>optional</small></legend>
                {d.functions.map((f, i) => (
                  <div key={i} className="cf-function">
                    {(["name", "date", "time", "venue"] as const).map((k) => (
                      <input key={k} type={k === "date" || k === "time" ? k : "text"} value={f[k]} aria-label={`Function ${i + 1} ${k}`} placeholder={k === "name" ? "Mehendi, Reception…" : k === "venue" ? "Venue" : undefined}
                        onChange={(e) => set("functions", d.functions.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />
                    ))}
                    <button type="button" className="cf-x" aria-label={`Remove function ${i + 1}`} onClick={() => set("functions", d.functions.filter((_, j) => j !== i))}>×</button>
                  </div>
                ))}
                <button type="button" className="btn btn-sm btn-ghost" disabled={d.functions.length >= 12} onClick={() => set("functions", [...d.functions, { name: "", date: "", time: "", venue: "" }])}>+ Add a function</button>
              </fieldset>
            </div>
          )}

          {step === 2 && (
            <div className="cf-grid">
              <div className="cf-template cf-wide">
                <div className="cf-thumb">{template ? <TemplateThumb t={template} /> : <span>From scratch</span>}</div>
                <Field label="Selected template" options={[{ value: "", label: "Start from scratch (completely custom)" }, ...OCCASIONS.flatMap((o) => templatesFor(o.id).map((t) => ({ value: t.id, label: `${o.label}: ${t.name}` })))]} {...field("template")}
                  onChange={(v) => { set("template", v); const t = TEMPLATES.find((x) => x.id === v); if (t && !d.eventType) set("eventType", t.occasion); }} />
              </div>
              <fieldset className="cf-wide">
                <legend>Design style</legend>
                <div className="cf-chips">
                  {DESIGN_STYLES.map((s) => (
                    <label key={s} className={d.style === s ? "on" : ""}>
                      <input type="radio" name="style" checked={d.style === s} onChange={() => set("style", s)} /> {s}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="cf-wide">
                <Field label="Preferred colours" {...field("colours")} />
                <div className="cf-chips" role="group" aria-label="Colour suggestions">
                  {COLOURS.map((c) => <button key={c} type="button" className={d.colours === c ? "on" : ""} aria-pressed={d.colours === c} onClick={() => set("colours", c)}>{c}</button>)}
                </div>
              </div>
              <Field label="Theme preferences" {...field("theme")} />
              <Field label="Cultural or religious preferences" {...field("culture")} />
              <Field label="Animation preferences" placeholder="Petals, a scroll opening…" {...field("animation")} />
              <fieldset className="cf-wide cf-music">
                <legend>Music preference (optional)</legend>
                <div className="cf-chips">
                  {MUSIC_CHOICES.map((m) => <button key={m} type="button" className={d.musicChoice === m ? "on" : ""} aria-pressed={d.musicChoice === m} onClick={() => set("musicChoice", d.musicChoice === m ? "" : m)}>{m}</button>)}
                </div>
                {d.musicChoice === UPLOAD_SONG && (me?.user ? (
                  <Attachments song label="Upload your song" files={files.filter(isSong)} onAdded={(f) => setFiles((l) => [...l, f])} onRemove={remove} />
                ) : (
                  <p className="cf-note">Sign in to upload your song. Your answers stay saved. <button type="button" className="btn btn-sm" onClick={() => signIn("/custom-design")}>{CLERK_KEY ? "Sign in" : "Sign in with Google"}</button></p>
                ))}
              </fieldset>
              {d.musicChoice !== "No music" && <Field label="Song title and artist (optional)" placeholder="For reference" {...field("music")} />}
              <fieldset className="cf-wide cf-music">
                <legend>Welcome screen (optional)</legend>
                <p className="cf-note">A personal splash guests see after accepting, with a photo, logo or monogram.</p>
                <div className="cf-chips">
                  {WELCOME_CHOICES.map((m) => <button key={m} type="button" className={d.welcomeChoice === m ? "on" : ""} aria-pressed={d.welcomeChoice === m} onClick={() => set("welcomeChoice", d.welcomeChoice === m ? "" : m)}>{m}</button>)}
                </div>
                {/photo|logo/i.test(d.welcomeChoice) && <p className="cf-note">Add the photo or logo with your reference files in the next step.</p>}
              </fieldset>
              <Field label="Invitation wording" multiline {...field("wording")} />
              <Field label="Special instructions" multiline {...field("instructions")} />
            </div>
          )}

          {step === 3 && (
            <div className="cf-grid">
              {me?.user ? (
                <Attachments files={files.filter((f) => !isSong(f))} onAdded={(f) => setFiles((l) => [...l, f])} onRemove={remove} />
              ) : (
                <div className="cf-note cf-wide">
                  <p>Sign in to attach photos, old invitation cards or inspiration. Your answers stay saved.</p>
                  <button type="button" className="btn btn-sm" onClick={() => signIn("/custom-design")}>{CLERK_KEY ? "Sign in" : "Sign in with Google"}</button>
                </div>
              )}
              <Field label="Reference links (Pinterest, Instagram and so on)" multiline hint="One link per line" {...field("links")} />
            </div>
          )}

          {step === 4 && (
            <div className="cf-review">
              {template && <div className="cf-thumb"><TemplateThumb t={template} /></div>}
              <DetailsSummary details={d} onEdit={show} />
              <p><strong>Attachments:</strong> {files.length ? files.map((f) => f.name).join(", ") : "None"}</p>
              <div className="cf-note">
                <p><strong>Expected delivery: {dateText(Date.now() + TURNAROUND_DAYS * DAY_MS)}</strong> ({TURNAROUND_DAYS} calendar days from when you submit).</p>
                <p>Sending this request is free. We reply with a quotation, and design work is charged only after you approve it. Nothing is charged automatically.</p>
                {draft.sourceInviteId && <p>A copy of the {eventLabel(d.eventType).toLowerCase()} invitation you were editing will be shared with our team. Your own draft stays as it is.</p>}
              </div>
              <label className="cf-check"><input type="checkbox" checked={ack} onChange={(e) => { setAck(e.target.checked); setProblem(""); }} /> I understand that my personalized digital invitation will be delivered within {TURNAROUND_DAYS} days.</label>
            </div>
          )}

          {problem && <p className="cf-error" role="alert">{problem}</p>}
          <div className="cf-actions">
            {step > 0 ? <button type="button" className="btn btn-ghost" onClick={() => show(step - 1)}>Previous</button> : <span />}
            {step < STEPS.length - 1 ? (
              <button type="submit" className="btn">Next</button>
            ) : me?.user ? (
              <button type="submit" className="btn" disabled={sending}>{sending ? "Sending…" : "Submit My Design Request"}</button>
            ) : (
              <button type="button" className="btn" onClick={() => signIn("/custom-design")}>Sign in to submit</button>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
}
