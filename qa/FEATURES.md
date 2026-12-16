# Feature inventory (discovered 2026-12-14)

Stack: Vite + React 19 front end; Cloudflare Worker (Hono) back end; Cloudflare D1 database (migrations 0001-0003); Google OAuth (sign-in and Drive, drive.file scope); optional Clerk sign-in; Razorpay payments; Resend email (optional, otherwise outbox); files live in the host's Google Drive (custom-design files in D1). Deploy: GitHub Actions on push to `main`.

| # | Feature | Where |
|---|---|---|
| 1 | Homepage with animated headline, phone demo (auto open/scroll/loop, pause, replay, occasion picker) | `/` |
| 2 | Template gallery: occasions, search, tradition, style, colour wheel, sort, saved hearts, compare | `/templates` |
| 3 | Template preview with sample personalisation, colour tray, share menu | `/demo/:id` |
| 4 | Sign-in (Google or Clerk), session, sign-out | `/signin` |
| 5 | Create invitation from a template | `/new/:id` |
| 6 | Editor: names, dates, venue, hosts, story, schedule, dress codes, colours, fonts, logo, pages on/off/order, blessings, closing, FAQ, RSVP settings, preview as guest | `/edit/:id` |
| 7 | Autosave with version check and retry | editor |
| 8 | Photos and music in the host's Google Drive | editor |
| 9 | Custom link ending with availability check, old links redirect | editor |
| 10 | Payment and publish (INR / USD), draft lock | editor |
| 11 | Sharing: one link for everyone, copy, WhatsApp, native share, QR; group links; addressed links | editor |
| 12 | Guest welcome screen, personalised opening, remembered name, change/clear name | `/i/:slug` |
| 13 | Openings: scroll, envelope, book, doors, curtain, box, fade | invitation |
| 14 | Automatic text fitting for names and headings | invitation |
| 15 | RSVP (per function, head count, dietary, question, WhatsApp RSVP), correction of a previous reply | invitation |
| 16 | Wishes wall with host moderation | invitation, `/dashboard/:id` |
| 17 | Guest photo album | invitation |
| 18 | Countdown, calendar, maps, venue copy, quick-action tiles | invitation |
| 19 | Music player on invitations | invitation |
| 20 | Dashboard: invitations, page views, RSVP / wish / photo counts, delete | `/dashboard` |
| 21 | Guest list: totals, per-function counts, CSV export, print | `/dashboard/:id` |
| 22 | Custom design request (multi-step form, references, 7-day due date) | `/custom-design` |
| 23 | Customer request tracking, approve / revise | `/my-designs` |
| 24 | Admin request management (assign, status, notes, preview, mail retry) | `/admin/custom-designs` |
| 25 | Legal pages, contact | `/legal/*`, `/contact` |
| 26 | SEO: titles, canonical, Open Graph, sitemap, robots, llms.txt, humans.txt, security.txt, favicons, manifest | site |
| 27 | Invitation link previews (Open Graph per invitation, own tab icon) | `/i/:slug` |
| 28 | Not-found page | any |
