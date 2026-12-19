import { useState, type FormEvent } from "react";
import { InviteLogo, themeVars } from "@/invite/Renderer";
import type { TemplateDef } from "@/templates/types";
import { cleanGuestName, welcomeTitle } from "@shared/fields";
import type { InviteData } from "@shared/model";
import "@/styles/welcome.css";

type Props = {
  data: InviteData;
  template: TemplateDef;
  /** The name being changed, if the guest already gave one. */
  current?: string;
  onAccept: (name: string) => void;
  onForget?: () => void;
};

/** The first screen of a shared link: the guest tells us what to call them. It confirms nothing. */
export default function GuestWelcome({ data, template, current = "", onAccept, onForget }: Props) {
  const [name, setName] = useState(current);
  const [problem, setProblem] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = cleanGuestName(name);
    if (!clean) return setProblem("Please enter your name or family name.");
    onAccept(clean);
  };
  return (
    <div className={`invite ${template.className} occ-${data.occasion} welcome`} style={themeVars(data)} role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <form className="welcome-card" onSubmit={submit} noValidate>
        <InviteLogo d={data} tpl={template} where="opener" />
        <p className="welcome-eyebrow">You&apos;re invited to</p>
        <h1 id="welcome-title" className="welcome-title">{welcomeTitle(data)}</h1>
        <p className="welcome-lead">We would love to make this invitation personal for you.</p>
        <label className="welcome-field">
          <span>Your name or family name</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setProblem(""); }} placeholder="Enter your name" maxLength={80} autoComplete="name" aria-invalid={!!problem} aria-describedby="welcome-note" />
        </label>
        {problem && <p className="welcome-problem" role="alert">{problem}</p>}
        <button type="submit" className="welcome-accept">Accept Invitation</button>
        <p id="welcome-note" className="welcome-note">Your name will be shared with the host to personalize your invitation. You can confirm your attendance separately.</p>
        {onForget && <button type="button" className="welcome-forget" onClick={onForget}>I&apos;m someone else</button>}
      </form>
    </div>
  );
}
