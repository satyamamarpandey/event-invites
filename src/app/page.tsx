import Link from "next/link";
import { headers } from "next/headers";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import DemoPhone from "@/components/DemoPhone";
import TemplateThumb from "@/components/TemplateThumb";
import UseTemplateButton from "@/components/UseTemplateButton";
import { TEMPLATES } from "@/lib/invite";
import { countryFromHeaders, currencyForCountry, isCurrency, PRICES } from "@/lib/pricing";
import { APP_NAME } from "@/lib/brand";

const FEATURES = [
  ["✉", "A grand opening", "A scroll that unrolls or an envelope that opens, then petals fall as the date is revealed."],
  ["📅", "One-tap calendar", "Guests save the date to Google, Apple or Outlook calendar, in the right timezone."],
  ["🎨", "Every function, colour-coded", "Mehndi, Sangeet, Haldi, Ceremony, Reception: each with its own time, place and dress-code palette."],
  ["🖼", "Pre-wedding gallery", "Swipeable photos. Your first photo becomes the preview when the link is shared on WhatsApp."],
  ["💌", "Wishes from guests", "Guests leave notes on the invite or send them to you on WhatsApp."],
  ["📸", "A shared photo album", "Every guest can add photos of the two of you to one wedding album."],
  ["📍", "Maps that just open", "The venue opens straight in Google Maps or Apple Maps. No more 'location bhejo'."],
  ["✅", "RSVPs in one place", "Head-count, events, dietary needs and your own question, with CSV export."],
  ["🎵", "Your song", "Add background music that plays as the invite opens."],
];

const FAQ = [
  ["Do guests need to download anything?", "No. It's a link that opens in any browser: WhatsApp, iMessage, Instagram, email or SMS."],
  ["Can I edit after sharing?", "Yes. Change anything, any time. The link stays the same and guests always see the latest version."],
  ["Is it only for Indian weddings?", "Not at all. Templates and sample text cover Indian, Western, Christian, Muslim, Sikh and civil weddings, with US, UK, India and other date formats and timezones."],
  ["What does it cost?", "One payment per invitation, no subscription: ₹499 in India or US$6 everywhere else. Design and preview for free; pay only when you're ready to share."],
  ["Which payment methods work?", "In India: UPI, cards, netbanking and wallets. Internationally: Visa, Mastercard and Amex. Payments are processed securely by Razorpay."],
  ["What if I'm not happy?", "Write to us within 7 days of payment and we'll refund you in full."],
];

export default async function Home({ searchParams }: { searchParams: Promise<{ currency?: string }> }) {
  const sp = await searchParams;
  const currency = isCurrency(sp.currency) ? sp.currency : currencyForCountry(countryFromHeaders(await headers()));
  const price = PRICES[currency];
  return (
    <>
      <SiteHeader />
      <main>
        <section className="l-hero">
          <div>
            <p className="tiny muted" style={{ letterSpacing: ".25em", textTransform: "uppercase" }}>Interactive wedding invitations</p>
            <h1>
              Invitations guests <em>tap</em>,<br /> not just read.
            </h1>
            <p className="lead">
              Swap the forwarded PDF for a living invitation: it opens like a scroll, shows every function and its dress code, saves the date to their calendar, takes RSVPs and collects
              everyone&apos;s photos in one album. Ready in 15 minutes and shared as one link.
            </p>
            <div className="cta">
              <Link href="/templates" className="btn">Create your invite</Link>
              <a href="#how" className="btn btn-ghost">How it works</a>
            </div>
            <div className="badges">
              <span>Free to design</span>
              <span>{price.display} one-time</span>
              <span>No app for guests</span>
              <span>Unlimited guests</span>
            </div>
          </div>
          <DemoPhone />
        </section>

        <section className="l-section">
          <h2>Everything a wedding card can&apos;t do</h2>
          <p className="sub">One link, every detail your guests need, and room for them to join in.</p>
          <div className="features">
            {FEATURES.map(([i, t, d]) => (
              <div className="feature" key={t}>
                <div className="ico">{i}</div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="l-section" id="how">
          <h2>Three steps. One link.</h2>
          <p className="sub">Sign in with Google and design for free. Pay only when you&apos;re ready to share.</p>
          <div className="steps">
            <div className="step"><h3>Pick a template</h3><p>Rajwada, Marigold, Garden Party, Modern Ivory, Starlit or Chapel Blue. Switch any time; your details stay.</p></div>
            <div className="step"><h3>Make it yours</h3><p>Names, functions, photos and music. Recolour everything with your palette and keep or remove any page.</p></div>
            <div className="step"><h3>Publish & share</h3><p>Pay once, get your link (e.g. /i/aarav-weds-meera) and send it on WhatsApp. Watch the RSVPs come in.</p></div>
          </div>
        </section>

        <section className="l-section">
          <h2>Templates</h2>
          <p className="sub">Original designs, each fully recolourable.</p>
          <div className="tpl-grid">
            {TEMPLATES.map((t) => (
              <div className="tpl-card" key={t.id}>
                <TemplateThumb t={t} />
                <div className="tpl-body">
                  <span className="best">{t.bestFor}</span>
                  <h3>{t.name}</h3>
                  <div className="tpl-actions">
                    <Link className="btn btn-sm btn-ghost" href={`/demo/${t.id}`}>Preview</Link>
                    <UseTemplateButton template={t.id} label="Use" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="l-section">
          <h2>Printed cards vs {APP_NAME}</h2>
          <p className="sub">Keep printed cards for the elders if you like. Everyone else gets the link.</p>
          <table className="compare">
            <thead>
              <tr><th></th><th>Printed cards</th><th>{APP_NAME}</th></tr>
            </thead>
            <tbody>
              <tr><td>Cost for 200 guests</td><td>{currency === "INR" ? "₹20,000 – ₹1,00,000+" : "$400 – $1,500+"}</td><td>{price.display}, once</td></tr>
              <tr><td>Delivery</td><td>Couriers, post, visits</td><td>Instant, anywhere in the world</td></tr>
              <tr><td>Changed the time?</td><td>Reprint or call everyone</td><td>Edit, and everyone sees it</td></tr>
              <tr><td>RSVPs</td><td>Phone calls & spreadsheets</td><td>Collected and counted for you</td></tr>
              <tr><td>Maps, calendar, photos</td><td>—</td><td>Built in</td></tr>
            </tbody>
          </table>
        </section>

        <section className="l-section" id="pricing">
          <h2>One price. Everything included.</h2>
          <p className="sub">No subscription, no per-guest fees.</p>
          <div className="price-card">
            <div className="currency-toggle">
              <Link href="/?currency=INR#pricing" className={currency === "INR" ? "on" : ""} scroll={false}>India ₹</Link>
              <Link href="/?currency=USD#pricing" className={currency === "USD" ? "on" : ""} scroll={false}>International $</Link>
            </div>
            <div className="price">{price.display}</div>
            <p className="muted">per invitation · one-time</p>
            <ul>
              <li>All templates and colour palettes</li>
              <li>All pages: events, gallery, wishes, album, RSVP, FAQ, map</li>
              <li>Your own link, with your photo as the WhatsApp preview</li>
              <li>Unlimited guests, RSVPs and photo uploads</li>
              <li>Edit any time after publishing</li>
              <li>RSVP dashboard with CSV export</li>
            </ul>
            <Link href="/templates" className="btn" style={{ width: "100%" }}>Start designing, free</Link>
            <p className="tiny muted">{price.label}</p>
          </div>
        </section>

        <section className="l-section">
          <h2>Questions</h2>
          <div className="faq-list">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
