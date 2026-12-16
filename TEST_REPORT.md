# Event Invites: changes and test report (2026-12-13)

Nothing was committed or deployed. No live data touched, no real email sent.

## Issues found and fixed

| Issue | Root cause | Fix |
|---|---|---|
| Scroll opener cut off in phone preview | Fixed 300px scroll in 288px screen | Opener sized to its container |
| Card and text overflow on narrow screens | `nowrap` date pill, fixed sizes | Container queries, wrapping rules |
| Stale notifications after opening | CSS animation fill overrode hidden state | Fade moved to container |
| Header overflow on small phones | Too many nav items | Nav links hidden at 430px and below, smaller brand at 340px |
| Admin preview upload showed "Upload failed" though it saved | API response had no `file` field | Response now returns it |

## Files

New: `migrations/0002_custom_design.sql`, `shared/custom.ts`, `worker/custom.ts`, `worker/mail.ts`, `src/components/custom/`, `src/pages/{CustomDesign,MyDesigns,AdminDesigns}.tsx`, `src/styles/custom.css`, favicon files and `site.webmanifest` in `public/`.

Modified: `.dev.vars.example`, `README.md`, `index.html`, `scripts/embed-assets.mjs`, `src/App.tsx`, `src/main.tsx`, `src/lib/api.ts`, `src/components/Layout.tsx`, `src/components/site/HeroPhone.tsx`, `src/invite/{Renderer.tsx,Effects.tsx,invite.css}`, `src/pages/{Home,Demo,Editor,Dashboard}.tsx`, `src/styles/{app.css,refinements.css}`, `worker/{env.ts,index.ts}`.

Removed: `public/favicon.svg`.

The working tree also holds earlier uncommitted refinements, kept as they were.

## Configuration and migration

- Local: `npm run db:migrate:local`. Production: `npm run db:migrate:remote` before deploying.
- `ADMIN_EMAILS`: required for the admin screen.
- `TEAM_EMAIL`, `RESEND_API_KEY`, `MAIL_FROM`: optional; email is queued but not sent without the last two.

## Results

| Check | Result |
|---|---|
| Type check | PASS |
| Production build (one chunk-size warning) | PASS |
| `npm ci` audit, 0 vulnerabilities | PASS |
| Custom design API tests, 51/51 | PASS |
| Existing features API tests, 30/30 (invites, publish, webhook, RSVP, wishes, moderation, CSV, delete) | PASS |
| Customer and admin browser journey, 38/38 | PASS |
| Homepage phone preview, 60/60 (10 replays, keyboard, 16 viewport sizes) | PASS |
| Gallery, demo, reduced motion, small and landscape screens, 39/39 | PASS |
| Zoom 80/100/125/150%, simulated by viewport size | PASS |
| 52 templates at widths 220, 234, 270, 320, 390 | 1 FAIL (below) |
| Favicon and manifest files load | PASS |
| Firefox, WebKit (not installed) | NOT TESTED |
| Real browser zoom, real touch devices | NOT TESTED |
| Google sign-in, Razorpay checkout | NOT TESTED |
| Google Drive photo upload | NOT TESTED |
| Real email delivery | NOT TESTED |
| Editor screen, pricing toggle in browser | NOT TESTED |
| Production database | NOT TESTED |

## Known limitations

- `haldi-sunshine` at 320px: the italic names extend 3px past their box.
- "Before" screenshots exist for the homepage only.
- Test scripts were temporary; the project still has no test framework.

## Round 2: layout refinement

Root causes: a `width: 100%` rule also hit RSVP checkboxes; a lone function card kept the carousel width; a later stylesheet forced two hero columns on phones and tablets; section padding was applied twice between neighbouring sections.

| Check | Result |
|---|---|
| 52 templates at 220 to 430px (520 combinations) | PASS with the exceptions below |
| RSVP checkbox alignment, also under editor styles | PASS |
| Homepage phone preview, 60/60 (run before the hero column fix) | PASS |
| Hero at 320, 390, 768, 960, 1280px after that fix | PASS |
| Gallery, demo, zoom-size viewports, reduced motion, 39/39 | PASS |
| Favicon on light and dark backgrounds | PASS |
| Firefox, WebKit, real devices, editor screen, published invitation page | NOT TESTED |

Exceptions: `signing-off` offsets its cards on purpose (ruled margin line). At 220px a few placeholders were still cut before the last tweak and were not rechecked. `haldi-sunshine` and `vintage-letterpress` had decorative overhang of a few pixels, last tweak for `haldi-sunshine` not rechecked.

## Round 3: search and AI discoverability

New: `worker/seo.ts`, `scripts/gen-seo.mjs`, `shared/catalog.generated.ts` (rebuilt by `npm run build`), `shared/faq.ts`. Removed: `public/robots.txt` (now generated). See README for the steps after deployment.

| Check (local server) | Result |
|---|---|
| robots.txt, sitemap.xml (69 URLs), llms.txt, llm.txt, llms-full.txt, humans.txt | PASS |
| Per-page title, canonical, structured data, no-script text | PASS |
| security.txt stays off while SUPPORT_EMAIL is a placeholder | PASS |
| Google, Bing and Rich Results validation on a live domain | NOT TESTED |
| Embedded deploy (`deploy:embedded`) | NOT TESTED |


## Round 4: headline animation, music, colour wheel

Done: headline phrases write in left to right with gold underlines (once; off under reduced motion). "Music & Sound" editor panel (MP3/M4A, 12 MB, preview, seek, volume, replace, remove, enable), content-checked uploads, byte-range audio serving, music preference on the custom design form. SVG colour wheel replaces the palette chips on Templates.

Results (Edge/Chromium, mocked API for browser tests): colour wheel and headline 48/48, music 34/34 (re-run after round 5), upload API 23/23, regression 39/39.

## Round 5: hero balance and automatic phone preview

Done: new lead copy, feature list and custom design note beside the phone; the phone plays each invitation by itself (cover, opening, introduction, scroll, final hold, next template); pause, play, replay, next, previous; holds on touch (8 s idle), in a form field, off screen or in a hidden tab; silent; reduced motion shows the invitation open and still. Phone filter bar on Templates no longer truncates the occasion name.

| Template | Opening | Sections shown | Result |
|---|---|---|---|
| Indian Wedding | scroll | all | PASS |
| Western Wedding | book | all | PASS |
| Birthday | gift box | all | PASS |
| Baby Shower | fade | all | PASS |
| Corporate Event | curtain | all | PASS |
| Festival | scroll | all | PASS |

- Three full loops (18 demos): PASS. Page never scrolled, no audio started, no open hints, no console errors.
- Controls, pauses, reduced motion, mobile, demo page unchanged: 30/31, the one miss was test timing and passed on re-run.
- Widths 320, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1536, 1920: no horizontal overflow, six features in 2 x 3, mobile order as specified. From 1024 up the copy column ends within about 30 px of the phone controls.
- Timing measured: cover ~1.5 s, scroll ~11.6 s, final hold ~2 s. The intro hold was set to 2.8 s after measurement and not re-timed. A slow device stretches the opening.
- Recording: `.playwright-mcp/homepage-demo.mp4` (one invitation and the hand-over).

Limitations: invitations are 9 to 14 phone screens long, so the 12 s scroll moves quickly; homepage templates carry no song, so no sound button appears there; the 6 s opening fallback was not forced in a test; keyboard check covered one button.

Not tested in rounds 4 and 5: Firefox, Safari/WebKit, real phones and touch, real Google Drive upload and playback, sign-in, payments, email, production database. Nothing committed or deployed.

## Change after round 5: demo stays on one occasion

The homepage phone now loops the selected occasion instead of moving to the next one (supersedes the hand-over described above; the recording shows the old behaviour). Checked on port 8787 at 390px: PASS.
