import { Link } from "react-router-dom";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Layout from "@/components/Layout";
import Renderer from "@/invite/Renderer";
import Effects from "@/invite/Effects";
import TemplateThumb from "@/components/TemplateThumb";
import { OCCASIONS, PRICES, getOccasion, type Currency, type Palette } from "@shared/model";
import { TEMPLATES, templatesFor } from "@/templates/registry";
import type { TemplateDef } from "@/templates/types";
import { dataFromTemplate } from "@/lib/templates";
import { useMe } from "@/lib/api";
import OccasionPicker from "@/components/site/OccasionPicker";
import Reveal from "@/components/site/Reveal";
import Icon, { BrandMark } from "@/components/site/icons";
import { OccasionIcon } from "@/components/site/occasions";

const HERO_PALETTE: Palette = { primary: "#6e1a26", accent: "#b48a3c", background: "#faf6ee", surface: "#fffdf8", text: "#2a2420", petal: "#e59aa6" };
const CTA_PALETTE: Palette = { primary: "#f3dc94", accent: "#d9b45a", background: "#1a0b10", surface: "#1a0b10", text: "#ffffff", petal: "#f3dc94" };

/** One showpiece per occasion for the hero phone and the showcase rail. */
function featured(): TemplateDef[] {
  const out: TemplateDef[] = [];
  for (const o of OCCASIONS) {
    const list = templatesFor(o.id);
    const best = list.find((t) => t.badge === "Bestseller") ?? list[0];
    if (best) out.push(best);
  }
  return out.length ? out : TEMPLATES.slice(0, 1);
}

const SMALL_FEATURES: { icon: string; title: string; text: string }[] = [
  { icon: "palette", title: "Your own monogram", text: "Your initials become a logo: botanical interlock, crest or wreath, on the seal and the opening." },
  { icon: "book", title: "Openings worth waiting for", text: "Palace doors, a book cover, a wax-sealed envelope, a scroll, curtains or a gift box." },
  { icon: "sparkle", title: "Seventeen kinds of magic", text: "Rose petals, marigolds, bubbles, fireworks, floating diyas, butterflies, gold dust. Choose what falls." },
  { icon: "map", title: "Directions for every function", text: "Each function has its own venue, and one tap opens it in Google Maps." },
  { icon: "whatsapp", title: "RSVP on WhatsApp too", text: "Guests can reply in the form with a head count, or message you on WhatsApp in one tap." },
  { icon: "link", title: "A link for every guest", text: "\u201cRespected Chacha ji\u201d. A personal greeting, and only the functions they are invited to." },
  { icon: "elders", title: "Scratch to reveal the date", text: "Guests scratch a foil to find the date, then names type themselves. Elders\u2019 blessings sit on top." },
  { icon: "wishes", title: "A wall of wishes", text: "Guests leave blessings and messages right on the invite. You can hide any message." },
  { icon: "album", title: "A shared photo album", text: "Everyone uploads their pictures to one album that lands in your own Drive." },
  { icon: "calendar", title: "Plan your day tiles", text: "Save the date, get directions and join the WhatsApp group, each in a single tap." },
  { icon: "music", title: "Your song", text: "Add the track that sets the mood. It begins the moment the invite opens." },
  { icon: "rsvp", title: "A guest list you can print", text: "Download every reply as a CSV for the caterer, or print a clean list for the door." },
];

const COMPARE: [string, string, string][] = [
  ["Price", "{price} once. No subscription, no watermark", "{them} and up"],
  ["Guests and RSVPs", "Unlimited", "Capped, or charged per guest"],
  ["Photos", "Unlimited, in your own Google Drive", "Capped (often around 30), on their servers"],
  ["How long it stays online", "12 months after the event", "Often expires in about 3 months"],
  ["Time to go live", "Minutes. You do it yourself", "2 to 8 days, done for you"],
  ["Changes after sending", "Unlimited edits, free", "Revisions cost extra"],
  ["Personal logo", "Monogram from your initials, included", "A paid extra, if offered"],
  ["Designs", "{count} templates across 10 occasions", "A handful, mostly weddings"],
  ["On WhatsApp", "Preview with your names and photo", "A plain link"],
];

const STEPS = [
  { title: "Choose the occasion", text: "Wedding, birthday, griha pravesh, farewell. Each one starts with the right sections and wording." },
  { title: "Pick a design", text: "Open any template as a guest would. Try colours on it before you commit." },
  { title: "Make it yours", text: "Names, functions, dress codes, photos, music, fonts and colours. Everything saves as you type." },
  { title: "Publish and share", text: "Pay once, get your link, and send it on WhatsApp. Edit any time, even after it is live." },
];

const FAQS = [
  { q: "Is it really a one-time price?", a: "Yes. Designing is free for as long as you like. You pay once when you publish an invitation, and that covers every guest, every RSVP and every edit. No subscription, no per-guest fee." },
  { q: "Can I change details after sending the link?", a: "Any time. Venue moved, timings changed, one more function added: edit and save, and every guest sees the latest version on the same link." },
  { q: "Where do my photos go?", a: "Into a folder in your own Google Drive. We never keep your pictures on our servers, and the app can only see files it created. You can delete a photo, or the whole folder, whenever you want." },
  { q: "Do guests need an app or an account?", a: "No. They tap the link and it opens in the browser on any phone, tablet or laptop. RSVP, wishes and photo uploads work without signing in." },
  { q: "How do I see who is coming?", a: "Your dashboard shows every reply with guest counts per function, dietary needs and notes. Download it as a CSV for the caterer or print a clean guest list." },
  { q: "Can each family get a personal invite?", a: "Yes. Create a personal link per guest or family. It greets them by name and shows only the functions they are invited to." },
  { q: "How long does the invitation stay online?", a: "For at least 12 months after the event date, so it doubles as a keepsake with all the wishes and photos." },
  { q: "What if I am not happy with it?", a: "Write to us within 7 days of payment and we refund you in full. Your photos stay in your Drive either way." },
  { q: "I am outside India. Can I pay?", a: "Yes. In India you pay in rupees with UPI, cards, netbanking or wallets. Everywhere else, international cards are charged in US dollars." },
];

function useCountdown() {
  const [target] = useState(() => Date.now() + (41 * 24 + 7) * 3600_000 + 23 * 60_000);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((target - now) / 1000));
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
}

export default function Home() {
  const { me } = useMe();
  const [cur, setCur] = useState<Currency | null>(null);
  const currency = cur ?? me?.currency ?? "INR";
  const picks = useMemo(featured, []);
  const [pick, setPick] = useState(0);
  const demo = picks[Math.min(pick, picks.length - 1)];
  const demoData = useMemo(() => dataFromTemplate(demo), [demo]);
  const [replay, setReplay] = useState(0);
  const cd = useCountdown();
  const rail = useMemo(() => {
    const best = TEMPLATES.filter((t) => t.badge);
    const rest = TEMPLATES.filter((t) => !t.badge);
    return [...best, ...rest].slice(0, 10);
  }, []);

  return (
    <Layout>
      {/* ---------- hero ---------- */}
      <section className="l-hero">
        <div className="l-hero-bg" aria-hidden />
        <div className="site-fx" aria-hidden>
          <Effects kind="petals" palette={HERO_PALETTE} burstKey={1} ambient intensity={0.4} />
        </div>
        <div className="l-hero-inner">
          <div className="l-hero-copy">
            <p className="kicker hero-in" style={{ "--d": "0ms" } as CSSProperties}><span className="kicker-line" /> Interactive invitations</p>
            <h1 className="hero-in" style={{ "--d": "90ms" } as CSSProperties}>
              Invitations your guests <em>open,</em> feel and remember.
            </h1>
            <p className="lead hero-in" style={{ "--d": "200ms" } as CSSProperties}>
              A wax seal breaks, petals fall, your names appear. Then the dates, the maps, the RSVP and everyone&apos;s wishes, all in one link you share on WhatsApp.
            </p>
            <div className="cta hero-in" style={{ "--d": "300ms" } as CSSProperties}>
              <Link className="btn btn-lg" to="/#occasions">Choose your occasion <Icon name="arrow" size={18} /></Link>
              <Link className="btn btn-lg btn-ghost" to="/templates">Browse all designs</Link>
            </div>
            <div className="hero-quick hero-in" style={{ "--d": "400ms" } as CSSProperties}>
              <span className="hero-quick-label">I&apos;m planning a</span>
              <div className="hero-quick-row">
                {OCCASIONS.map((o) => (
                  <Link key={o.id} to={`/templates/${o.id}`} className="quick-chip"><OccasionIcon id={o.id} size={18} /> {o.label}</Link>
                ))}
              </div>
            </div>
            <ul className="badges hero-in" style={{ "--d": "500ms" } as CSSProperties}>
              <li>Free to design</li>
              <li>{PRICES[currency].display} once, when you publish</li>
              <li>Photos stay in your Drive</li>
            </ul>
          </div>

          <div className="l-hero-stage hero-in" style={{ "--d": "260ms" } as CSSProperties}>
            <div className="stage-halo" aria-hidden />
            <div className="float-chip chip-a" aria-hidden>
              <span className="fc-dot ok"><Icon name="check" size={14} /></span>
              <span><b>The Mehtas</b> are attending<small>4 guests · Sangeet, Wedding</small></span>
            </div>
            <div className="float-chip chip-b" aria-hidden>
              <span className="fc-dot heart">♥</span>
              <span><b>Nani</b> sent a wish<small>&ldquo;Bahut bahut ashirwad, beta&rdquo;</small></span>
            </div>
            <div className="phone phone-hero">
              <div className="phone-notch" aria-hidden />
              <div className="phone-screen"><Renderer key={`${demo.id}-${replay}`} data={demoData} template={demo} mode="demo" /></div>
            </div>
            <div className="stage-tools">
              <div className="stage-tabs" role="tablist" aria-label="Sample invitations">
                {picks.slice(0, 5).map((t, i) => (
                  <button key={t.id} role="tab" aria-selected={i === pick} className={i === pick ? "on" : ""} onClick={() => { setPick(i); setReplay((r) => r + 1); }}>
                    {getOccasion(t.occasion).label.split(" ")[0]}
                  </button>
                ))}
              </div>
              <button className="stage-replay" onClick={() => setReplay((r) => r + 1)}><Icon name="replay" size={15} /> Replay</button>
            </div>
            <p className="tiny muted stage-hint">This is a live invitation. Tap it to open.</p>
          </div>
        </div>
      </section>

      {/* ---------- marquee ---------- */}
      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <span key={k}>
              {["Weddings", "Sangeet nights", "Nikah", "Anand Karaj", "First birthdays", "Golden anniversaries", "Godh bharai", "Griha pravesh", "Diwali parties", "Convocations", "Retirements", "Engagements"].map((w) => (
                <i key={w}>{w}<b>✦</b></i>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ---------- occasion picker ---------- */}
      <OccasionPicker />

      {/* ---------- showcase rail ---------- */}
      {rail.length > 1 && (
        <section className="l-section l-showcase">
          <Reveal as="header" className="sec-head">
            <p className="kicker">The collection</p>
            <h2>Designed like stationery, <em>alive like film.</em></h2>
            <p className="sub">Each design has its own ornament, typography, opening and falling effect. Tap any one to experience it as a guest.</p>
          </Reveal>
          <div className="rail">
            {rail.map((t, i) => (
              <Reveal key={t.id} delay={Math.min(i, 5) * 70} className="rail-item">
                <Link to={`/demo/${t.id}`} className="rail-card">
                  <div className="rail-thumb">
                    <TemplateThumb t={t} />
                    {t.badge && <span className={`tpl-badge badge-${t.badge.toLowerCase()}`}>{t.badge}</span>}
                    <span className="rail-open"><Icon name="play" size={14} /> Open</span>
                  </div>
                  <div className="rail-meta">
                    <strong>{t.name}</strong>
                    <span>{getOccasion(t.occasion).label}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
            <Link to="/templates" className="rail-more">
              <span>See all<br />{TEMPLATES.length} designs</span>
              <Icon name="arrow" size={22} />
            </Link>
          </div>
        </section>
      )}

      {/* ---------- features ---------- */}
      <section className="l-section" id="features">
        <Reveal as="header" className="sec-head">
          <p className="kicker">Everything inside</p>
          <h2>More than a pretty card. <em>A host&apos;s best friend.</em></h2>
          <p className="sub">The invitation is the easy part. Event Invites also does the chasing, counting and collecting for you.</p>
        </Reveal>

        <div className="bento">
          <Reveal className="bento-card bento-wa">
            <div className="bento-copy">
              <span className="ico"><Icon name="whatsapp" /></span>
              <h3>A WhatsApp preview with your own photo</h3>
              <p>Your link unfurls with your names, your date and the picture you choose. It looks personal before anyone taps.</p>
            </div>
            <div className="mock-wa" aria-hidden>
              <div className="wa-bubble">
                <div className="wa-card">
                  <div className="wa-img"><span>A</span><i>&amp;</i><span>R</span></div>
                  <div className="wa-meta">
                    <b>Aanya weds Rohan · 14 February</b>
                    <small>You are warmly invited. Tap to open your invitation.</small>
                    <em>vowvite.com</em>
                  </div>
                </div>
                <p>vowvite.com/i/aanya-rohan <time>7:42 pm ✓✓</time></p>
              </div>
              <div className="wa-bubble wa-in"><p>Omg this is beautiful!! 😍 <time>7:44 pm</time></p></div>
            </div>
          </Reveal>

          <Reveal className="bento-card bento-rsvp" delay={90}>
            <div className="bento-copy">
              <span className="ico"><Icon name="rsvp" /></span>
              <h3>RSVPs that count themselves</h3>
              <p>Head counts per function, dietary needs and notes in one dashboard. Export a CSV or print the list. Guests can also reply on WhatsApp.</p>
            </div>
            <div className="mock-rsvp" aria-hidden>
              <div className="mr-stats">
                <div><b>186</b><span>Attending</span></div>
                <div><b>12</b><span>Regrets</span></div>
                <div><b>64</b><span>Wishes</span></div>
              </div>
              <ul>
                <li><i style={{ background: "#d7e8d2" }}>SM</i><span>Sharma family<small>Mehendi · Wedding</small></span><em>5</em></li>
                <li><i style={{ background: "#f3dcc4" }}>PK</i><span>Priya Kapoor<small>All functions · Veg</small></span><em>2</em></li>
                <li><i style={{ background: "#dcdcf2" }}>DJ</i><span>David &amp; Jo<small>Wedding · Reception</small></span><em>2</em></li>
              </ul>
              <div className="mr-actions"><span>Download CSV</span><span>Print list</span></div>
            </div>
          </Reveal>

          <Reveal className="bento-card bento-drive">
            <div className="bento-copy">
              <span className="ico"><Icon name="lock" /></span>
              <h3>Your photos never leave your Google Drive</h3>
              <p>Pictures, music and everything guests upload are saved to a folder in your own Drive. We can only see files this app created, and you can delete them whenever you like.</p>
            </div>
            <div className="mock-drive" aria-hidden>
              <div className="md-folder"><Icon name="drive" size={20} /> <span>My Drive / Event Invites / Aanya &amp; Rohan</span></div>
              <div className="md-grid">{["#e7c9b9", "#c9d6c0", "#e9d7a8", "#d7c2d9", "#bfd3e2", "#e8bcb9"].map((c, i) => <i key={i} style={{ background: `linear-gradient(140deg, ${c}, #fff8)` }} />)}</div>
            </div>
          </Reveal>

          <Reveal className="bento-card bento-count" delay={90}>
            <div className="bento-copy">
              <span className="ico"><Icon name="countdown" /></span>
              <h3>A countdown that builds the excitement</h3>
              <p>Days, hours, minutes and seconds, ticking down to your day on every guest&apos;s screen.</p>
            </div>
            <div className="mock-count" aria-hidden>
              {["Days", "Hours", "Mins", "Secs"].map((l, i) => (
                <div key={l}><b>{String(cd[i]).padStart(2, "0")}</b><span>{l}</span></div>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="features">
          {SMALL_FEATURES.map((f, i) => (
            <Reveal key={f.title} className="feature" delay={(i % 3) * 80}>
              <span className="ico"><Icon name={f.icon} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- why vowvite ---------- */}
      <section className="l-section l-compare" id="why">
        <Reveal as="header" className="sec-head">
          <p className="kicker">Why Event Invites</p>
          <h2>More invitation, <em>for less.</em></h2>
          <p className="sub">How we compare with what you will usually find when you look for a digital invitation.</p>
        </Reveal>
        <Reveal className="compare" kind="scale" role="table" aria-label="Event Invites compared with typical invite sites">
          <div className="compare-row compare-head" role="row">
            <span role="columnheader" />
            <span role="columnheader" className="compare-us"><BrandMark size={18} /> Event Invites</span>
            <span role="columnheader">Typical invite sites</span>
          </div>
          {COMPARE.map(([label, us, them]) => (
            <div className="compare-row" role="row" key={label}>
              <span role="rowheader">{label}</span>
              <span role="cell" className="compare-us"><Icon name="check" size={16} /> {us.replace("{price}", PRICES[currency].display).replace("{count}", `${Math.floor(TEMPLATES.length / 5) * 5}+`)}</span>
              <span role="cell" className="compare-them">{them.replace("{them}", currency === "INR" ? "₹299 to ₹2,999" : "$20 to $120")}</span>
            </div>
          ))}
        </Reveal>
      </section>

      {/* ---------- how it works ---------- */}
      <section className="l-band" id="how">
        <div className="l-section">
          <Reveal as="header" className="sec-head">
            <p className="kicker">How it works</p>
            <h2>From idea to &ldquo;sent&rdquo; <em>in one evening.</em></h2>
          </Reveal>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.title} className="step" delay={i * 110}>
                <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- pricing ---------- */}
      <section className="l-section" id="pricing">
        <Reveal as="header" className="sec-head">
          <p className="kicker">Pricing</p>
          <h2>One invitation. <em>One price.</em></h2>
          <p className="sub">Design for free. Pay only when you are ready to share it with the world.</p>
        </Reveal>
        <Reveal className="price-card" kind="scale">
          <div className="price-main">
            <div className="currency-toggle" role="group" aria-label="Currency">
              {(Object.keys(PRICES) as Currency[]).map((c) => (
                <button key={c} className={c === currency ? "on" : ""} aria-pressed={c === currency} onClick={() => setCur(c)}>{c === "INR" ? "India ₹" : "International $"}</button>
              ))}
            </div>
            <div className="price" key={currency}>{PRICES[currency].display}</div>
            <p className="price-note">per invitation · one-time</p>
            <p className="price-pay">{PRICES[currency].label}</p>
            <Link className="btn btn-gold btn-lg" to="/#occasions">Start designing free <Icon name="arrow" size={18} /></Link>
            <p className="tiny price-refund">Full refund within 7 days if you are not happy.</p>
          </div>
          <ul className="price-list">
            {["Every template, colour and font", "Unlimited guests and RSVPs", "Unlimited edits, even after publishing", "Personal links for each guest or family", "Wishes wall and shared photo album", "Countdown, maps and add to calendar", "Your music and opening animation", "WhatsApp preview with your own photo", "RSVP export to CSV and print", "Online for 12 months after the event"].map((x) => (
              <li key={x}><Icon name="check" size={16} /> {x}</li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* ---------- faq ---------- */}
      <section className="l-section" id="faq">
        <Reveal as="header" className="sec-head">
          <p className="kicker">Questions</p>
          <h2>Good to know</h2>
        </Reveal>
        <div className="faq-list">
          {FAQS.map((f, i) => (
            <Reveal as="details" key={f.q} delay={Math.min(i, 4) * 50} name="faq">
              <summary>{f.q}<span className="faq-plus" aria-hidden /></summary>
              <p>{f.a}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- final cta ---------- */}
      <section className="l-final">
        <div className="site-fx" aria-hidden>
          <Effects kind="gold-dust" palette={CTA_PALETTE} burstKey={1} ambient intensity={0.7} />
        </div>
        <Reveal className="l-final-inner">
          <p className="kicker">Your turn</p>
          <h2>Send the invitation <em>they will talk about.</em></h2>
          <p className="sub">Start with the occasion. The rest takes care of itself.</p>
          <div className="cta">
            <Link className="btn btn-gold btn-lg" to="/#occasions">Choose your occasion <Icon name="arrow" size={18} /></Link>
            <Link className="btn btn-lg btn-outline-light" to="/templates">Browse designs</Link>
          </div>
        </Reveal>
      </section>
    </Layout>
  );
}
