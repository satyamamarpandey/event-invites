# Event Invites: interactive digital invitations

A paid invitation website for weddings, engagements, birthdays, anniversaries, baby showers, housewarmings, office parties, festive parties, graduations and farewells.

Hosts pick an occasion, choose a template and customise everything: colours, fonts, opening animation, falling effects, sections and text. They then pay once (₹199 or $3) and share one link. Guests get an animated invite with a countdown, add-to-calendar, events with dress codes, maps, RSVP, a wishes wall and a shared photo album.

**Privacy by design.** Photos never sit on our servers. Each host connects their own Google Drive, and every upload (their photos, guests' album photos, music, the link-preview image) goes into a folder in *their* Drive. Hosts can delete photos one by one, open the folder in Drive, or download everything as a zip.

## Stack

| Piece | Tech |
| --- | --- |
| Frontend | Vite + React 19 + TypeScript (`src/`) |
| API, auth, link previews | Cloudflare Worker with Hono (`worker/`) |
| Database | Cloudflare D1 (SQLite), migrations in `migrations/` |
| Photos | The host's Google Drive (`drive.file` scope), streamed through `/media/:id` |
| Sign-in | Google OAuth (authorization code flow, ID token verified against Google's keys) |
| Payments | Razorpay Orders + Checkout + webhook (INR for India, USD everywhere else) |
| Deploy | GitHub Actions → `wrangler deploy` (`.github/workflows/deploy.yml`) |

GitHub Pages alone can't host this: payments, sign-in, the database and per-invite WhatsApp previews all need a server. Cloudflare's free tier covers the Worker, static assets and D1.

### Templates

Every template is a single file at `src/templates/<occasion>/<id>.tsx` (plus optional CSS), discovered automatically. See `src/templates/types.ts` for the contract. CSS is scoped to `.tpl-<id>` and reads colours from CSS variables, so the palette editor recolours any template.

## Local development

```bash
npm install
cp .dev.vars.example .dev.vars        # fill in values (see below)
npm run db:migrate:local
npm run dev:worker                    # builds the app and serves everything on http://localhost:8787
# or, for hot reload on the UI, run in a second terminal:
npm run dev                           # http://localhost:5173 (proxies /api and /media to :8787)
```

Set `DEV_BYPASS_PAYMENT=true` in `.dev.vars` to publish without paying. It only works while `APP_URL` is localhost.

## Production setup (one-time)

### 1. Cloudflare

```bash
npx wrangler login
npx wrangler d1 create invites-db     # copy the database_id into wrangler.jsonc
npm run db:migrate:remote
```

Set the secrets. Generate random values with `openssl rand -base64 32`.

```bash
npx wrangler secret put APP_URL                # e.g. https://vowvite.com (no trailing slash)
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TOKEN_ENC_KEY          # 32 bytes, base64: encrypts Drive refresh tokens
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
```

Also edit `APP_NAME` and `SUPPORT_EMAIL` in `wrangler.jsonc`, and add your custom domain under *Workers → Settings → Domains*.

### 2. Google Cloud (sign-in + Drive)

1. Create a project at console.cloud.google.com and enable the **Google Drive API**.
2. **OAuth consent screen:** External. Scopes: `openid`, `email`, `profile`, `.../auth/drive.file`. `drive.file` only lets the app see files it created, so it is not a restricted scope. Add your privacy policy (`/legal/privacy`) and terms (`/legal/terms`) URLs, then publish the app.
3. **Credentials → OAuth client ID → Web application.** Authorised redirect URI: `https://YOUR_DOMAIN/api/auth/google/callback` (add `http://localhost:8787/api/auth/google/callback` for local dev).

### 3. Razorpay

1. Enable **International payments** in the dashboard so cards from the US, UK and elsewhere are charged in USD.
2. *Settings → Webhooks:* URL `https://YOUR_DOMAIN/api/webhooks/razorpay`, event `payment.captured` (and `order.paid`). Use the same secret as `RAZORPAY_WEBHOOK_SECRET`.

Prices live in `shared/model.ts` (`PRICES`).

### Custom design service ("Personalize It for Me")

Customers send requests at `/custom-design` and track them under *My Custom Designs*. The team manages them at `/admin/custom-designs`.

1. Apply the database migration: `npm run db:migrate:local`, and `npm run db:migrate:remote` before deploying.
2. Set `ADMIN_EMAILS` (comma-separated Google sign-in emails). Without it nobody can open the admin page.
3. Set `TEAM_EMAIL` for new-request notices (defaults to `SUPPORT_EMAIL`).
4. To send email, set `RESEND_API_KEY` and `MAIL_FROM` (a sender verified at resend.com). Without them, messages are stored and the admin page shows how many are waiting.

Use `npx wrangler secret put NAME` for production. Quotations and design payments are handled by your team; the site charges nothing for a request. Attached files are stored privately in D1 (up to 5 MB each, 60 MB per account); move them to R2 if volume grows.

### 4. Deploy from GitHub

In the repo, go to *Settings → Secrets and variables → Actions* and add:

- `CLOUDFLARE_API_TOKEN`: a token from the "Edit Cloudflare Workers" template, plus *D1: Edit*
- `CLOUDFLARE_ACCOUNT_ID`

Every push to `main` then typechecks, builds, applies D1 migrations and deploys.

## Features

- **Occasions:** 10 occasions, each with its own sample text, section titles, name layout (couple / single / group) and templates.
- **Templates:** 52 templates. 25 weddings cover Hindu (North and South Indian, Bengali), Muslim, Sikh, Christian, Jewish and modern/Western styles, and every other occasion has 3. Demos use names and functions that match the tradition.
- **Personalised logo:** a vector monogram from the hosts' initials ("P & L") in 10 frames: botanical interlock, wreath, crest, temple arch, floral, wax seal, diamond, Art Deco, interlocked and minimal. It shows on the opener, hero, closing and the browser tab, and downloads as PNG or SVG with fonts embedded.
- **Openers and reveals:** palace doors, book cover, envelope, scroll, curtain, gift box. Also scratch-to-reveal date, names that type themselves, and 17 particle effects.
- **Guest tools:** "Plan your day" tiles (save the date, directions, WhatsApp group, RSVP), per-function locations with directions, RSVP with a people stepper (the host sets the max) and RSVP via WhatsApp, elders' blessings and a note from the kids.
- **Editor:** palette presets and custom colours, fonts, opener (scroll, envelope, curtain, gift box, fade), effects (petals, roses, marigold, bubbles, stars, confetti, balloons, lanterns, snow…), sections you can show, hide and rename, and a large-text mode for elders.
- **Sharing:** a custom link `/i/your-names`, a WhatsApp/iMessage preview built from the first photo, and personal links per guest (`?to=Name&ev=…` shows only the events they're invited to).
- **Guests:** a countdown, add-to-calendar (Google, Apple/ICS, Outlook) in the right time zone, maps, RSVP with headcount, dietary needs and a custom question, wishes, and a photo album uploaded straight to the host's Drive.
- **Dashboard:** RSVP list with search and filters, per-event headcounts, CSV/Excel download, a print-ready guest list, wish moderation, and photo management (delete, open in Drive, download all as zip).

## Current deployment (handover notes)

- **Live URL:** https://event-invites.vowvite.workers.dev (Cloudflare Worker `event-invites`, D1 database `invites-db`).
- **Secrets already set on the Worker:** `APP_URL`, `SESSION_SECRET`, `TOKEN_ENC_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (Razorpay keys are **test mode**).
- **Still to add:** `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Use Workers & Pages → event-invites → Settings → Variables and Secrets.
  - Google OAuth redirect URI: `https://event-invites.vowvite.workers.dev/api/auth/google/callback`
  - JavaScript origin: `https://event-invites.vowvite.workers.dev`
- **Razorpay webhook:** `https://event-invites.vowvite.workers.dev/api/webhooks/razorpay`, events `payment.captured` and `order.paid`, using the same secret as `RAZORPAY_WEBHOOK_SECRET`.
- **Two ways to deploy:**
  - `npm run deploy` uses Workers Static Assets. This is the normal way, and it is what GitHub Actions runs once the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repo secrets exist.
  - `npm run deploy:embedded` bundles the built site into the Worker (`wrangler.embedded.jsonc`, `worker/embedded.ts`). Use it where the asset-upload API can't be reached; the current deployment was made this way.
  - Both deploy to the same Worker name, so you can use either.
- **Before going live:**
  - switch Razorpay to live keys (and regenerate the test keys that were shared in chat)
  - publish the Google OAuth app
  - set `SUPPORT_EMAIL` in `wrangler.jsonc`
  - optionally add a custom domain, then update `APP_URL` and the Google/Razorpay URLs

## Search and AI discoverability

The Worker serves `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `humans.txt` and per-page titles, descriptions and structured data, all built from `APP_URL`. Published invitations (`/i/*`) are never indexed. `security.txt` appears once `SUPPORT_EMAIL` is a real address.

After deploying:

1. Set `APP_URL` to the public address and `SUPPORT_EMAIL` to a real mailbox.
2. In Google Search Console, add the site, set `GOOGLE_SITE_VERIFICATION` to the meta tag code, verify, and submit `/sitemap.xml`. Gemini and Google Search use the same crawl.
3. Do the same in Bing Webmaster Tools with `BING_SITE_VERIFICATION` (Bing also feeds ChatGPT search).

## Invitation links and guest personalisation

- Links are built from the Worker's `APP_URL`: set it to the public website (`https://yourdomain.com`, no trailing slash). No separate front-end variable is needed. On a localhost address the editor labels links as local previews.
- Before deploying this version run `npm run db:migrate:remote` (adds `0003_links_and_guests.sql`; additive only). Locally: `npm run db:migrate:local`.
- One link serves every guest: they enter a name, which stays in their browser. Group links (`/i/g-…`) receive only the chosen functions from the server. `?to=Name` links still work.
- Changing a published link keeps the old one as a redirect; used addresses are never given to another invitation.
- `npm run build && npm run test:flow` checks publishing, links, guests and music states against a throwaway local database.
