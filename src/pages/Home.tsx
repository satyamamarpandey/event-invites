import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import Layout from "@/components/Layout";
import Renderer from "@/invite/Renderer";
import { OCCASIONS, PRICES, type Currency } from "@shared/model";
import { TEMPLATES, templatesFor } from "@/templates/registry";
import { dataFromTemplate } from "@/lib/templates";
import { useMe } from "@/lib/api";

export default function Home() {
  const { me } = useMe();
  const [cur, setCur] = useState<Currency | null>(null);
  const currency = cur ?? me?.currency ?? "INR";
  const demo = TEMPLATES[0];
  const demoData = useMemo(() => dataFromTemplate(demo), [demo]);
  const [replay, setReplay] = useState(0);
  return (
    <Layout>
      <section className="l-hero">
        <div>
          <h1>Invitations guests <em>tap</em>, not just read.</h1>
          <p className="lead">Pick your occasion, choose a template and make it yours. Share one link on WhatsApp.</p>
        </div>
        <div>
          <div className="phone"><div className="phone-screen"><Renderer key={replay} data={demoData} template={demo} mode="demo" /></div></div>
          <button className="link-btn" onClick={() => setReplay((r) => r + 1)}>Replay</button>
        </div>
      </section>
      <section className="l-section" id="occasions">
        <h2>What are you celebrating?</h2>
        <div className="occ-grid">
          {OCCASIONS.map((o) => (
            <Link key={o.id} to={`/templates/${o.id}`} className="occ-card">
              <span className="occ-emoji">{o.emoji}</span>
              <strong>{o.label}</strong>
              <span className="tiny muted">{o.blurb}</span>
              <span className="tiny">{templatesFor(o.id).length} templates</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="l-section" id="pricing">
        <h2>One price</h2>
        <div className="price-card">
          <div className="currency-toggle">
            {(Object.keys(PRICES) as Currency[]).map((c) => (
              <button key={c} className={c === currency ? "on" : ""} onClick={() => setCur(c)}>{c === "INR" ? "India ₹" : "International $"}</button>
            ))}
          </div>
          <div className="price">{PRICES[currency].display}</div>
          <p className="muted">per invitation · one-time</p>
        </div>
      </section>
    </Layout>
  );
}
