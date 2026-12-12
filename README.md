# Vowvite: interactive wedding invitations (SaaS)

Couples sign in with Google, pick a template, customise it (palette, fonts, pages, events, photos, music) and pay once to publish a shareable link like `https://yourdomain.com/i/vivek-weds-tanya`. Guests can tap, scroll, RSVP, send wishes and add photos to a shared album.

**Price:** ₹499 in India or US$6 everywhere else, charged through Razorpay. The currency is picked from the visitor's country and the couple can switch it.

## Features

**Couple (editor)**
- 6 original templates: Rajwada, Marigold, Garden Party, Modern Ivory, Starlit and Chapel Blue. Templates can be filtered by tradition (Hindu, Sikh, Muslim, Christian, South Indian, Western, Civil).
- Live phone preview with autosave.
- Palette presets plus 6 custom colours, 9 fonts, 4 ornament styles, an opening animation (scroll, envelope, monogram fade or none) and falling petals.
- **Keep, remove, reorder and rename any page:** blessing, names and date, countdown, families, our story, celebrations, gallery, wishes, album, venue, RSVP, FAQ and closing.
- Events with date and time, venue, dress code and colour-theme swatches.
- Pre-wedding photo gallery. **The first photo becomes the link preview** (`og:image`): the server makes a 1200×630 JPEG under 280 KB so WhatsApp shows it.
- Background music upload, blessing symbols for each tradition, and a "larger text for elders" option.
- Date formats for India, the US, the UK, Canada, Australia, the UAE and Singapore, a 12h/24h clock, and any IANA timezone. Calendar entries and the countdown are timezone-correct.
- Personal guest links: `?to=Sharma%20family` adds a greeting, and `&ev=<ids>` shows only the chosen functions (for example, bride's-side guests only).
- Dashboard with views, head-count, per-event counts, RSVP search and filter, CSV export, and wish and photo moderation.

**Guests**
- Tap-to-open animation, then petals fall.
- Add to Google Calendar, Apple Calendar (.ics) or Outlook.
- Swipeable gallery, wishes (saved, or sent to the couple on WhatsApp) and a shared photo album.
- Google Maps and Apple Maps buttons plus an embedded map.
- RSVP form: party size, events, dietary needs and the couple's own question.

## Stack
Next.js 15 (App Router) · React 19 · NextAuth (Google) · Prisma + PostgreSQL · Razorpay Orders + Checkout + webhooks · S3-compatible storage (Cloudflare R2, AWS S3) · sharp.

## Run locally
```bash
cp .env.example .env            # fill in Google + Razorpay test keys
docker compose up -d            # Postgres
npm install
npx prisma db push
npm run dev                     # http://localhost:3000
```
`DEV_BYPASS_PAYMENT=true` lets you publish without paying, but only under `npm run dev` (it is ignored in production builds).

## Go live

1. **Database:** create a Postgres database (Neon, Supabase, Railway), set `DATABASE_URL` and run `npx prisma db push`.
2. **Storage:** create a Cloudflare R2 (or S3) bucket with public read access through a custom domain. Set the `S3_*` variables. Local-disk uploads only work in development.
3. **Google sign-in:**
   - In Google Cloud Console, go to APIs & Services, then Credentials, and create an OAuth client ID of type "Web".
   - Add the redirect URI `https://YOURDOMAIN/api/auth/callback/google`.
   - Publish the OAuth consent screen.
   - Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_URL=https://YOURDOMAIN` and `NEXTAUTH_SECRET` (generate it with `openssl rand -base64 32`).
4. **Razorpay:**
   - Complete KYC. The site already has the Terms, Privacy, Refund and Contact pages Razorpay checks; add your business address to `/contact`.
   - Create live API keys and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
   - **Enable International Payments** (Settings, then Payment methods) so US$ card payments from the US, UK and elsewhere work.
   - Add a webhook at `https://YOURDOMAIN/api/webhooks/razorpay` with the events `payment.captured`, `order.paid` and `payment.failed`, and set `RAZORPAY_WEBHOOK_SECRET`.
5. **Deploy** to Vercel: import the repo, add the env vars and set `NEXT_PUBLIC_APP_URL=https://YOURDOMAIN`. On Vercel, the visitor's country comes from `x-vercel-ip-country`. On Cloudflare it comes from `cf-ipcountry`.

## How payment works
1. `POST /api/checkout` creates a Razorpay order on the server. The price comes from `src/lib/pricing.ts`; the client only chooses INR or USD.
2. Razorpay Checkout opens. On success, `POST /api/checkout/verify` checks the HMAC signature and marks the invite as paid.
3. The webhook is a backup in case the tab closes. Both paths are idempotent.

To add a currency, such as GBP or EUR, add it to `PRICES` in `src/lib/pricing.ts`.

## Project map
```
src/lib/invite.ts            invite data model, templates, palettes, sample content
src/components/InviteRenderer.tsx   the guest-facing invite (used by editor, demo and live page)
src/components/Editor.tsx    the editor
src/app/i/[slug]/page.tsx    public invite + Open Graph tags
src/lib/share-image.ts       WhatsApp-safe preview image from the first photo
src/app/api/...              invites, uploads, checkout, webhook, guest endpoints
```

## Ideas for later
Hindi/regional-language UI strings, custom domains, QR codes for printed cards, WhatsApp reminders to non-responders, per-guest RSVP limits, more templates, Save-the-Date and reception-only invite types.
