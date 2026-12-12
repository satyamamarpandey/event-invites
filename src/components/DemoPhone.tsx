"use client";
import { useMemo, useState } from "react";
import InviteRenderer from "./InviteRenderer";
import { createInviteData } from "@/lib/invite";

export default function DemoPhone({ template = "royal" }: { template?: string }) {
  const [key, setKey] = useState(0);
  const data = useMemo(() => createInviteData(template), [template]);
  return (
    <div>
      <div className="phone">
        <div className="phone-screen">
          <InviteRenderer key={key} data={data} mode="demo" showOpener />
        </div>
      </div>
      <p className="center tiny muted">
        It&apos;s live. Tap it, scroll it.{" "}
        <button className="link-btn" onClick={() => setKey((k) => k + 1)}>Replay</button>
      </p>
    </div>
  );
}
