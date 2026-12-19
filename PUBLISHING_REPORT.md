# Music, publishing and guest personalisation: delivery report

Run 2026-12-14, local only. Nothing committed or deployed. The referenced screenshots were not attached to the request.
Evidence: `test-results/flow/` (results.json, screenshots). Re-run: `npm run build && npm run test:flow`.

## Results

| Area | Status | Note |
|---|---|---|
| Music: disconnected / connected / uploaded states, remove, damaged file | PASS | Upload answer stubbed |
| Music: return to the same section after Google sign-in | PASS | Checked the address sent to Google, not a real sign-in |
| Music: real Drive connect, MP3/M4A upload, replace, guest playback | NOT TESTED | Needs your Google account |
| Draft: hidden from guests, RSVP and group links refused, no share buttons | PASS | |
| Publish turns sharing on only after a signed-out check | PASS | Local payment bypass |
| Razorpay sandbox success / cancelled / failed | NOT TESTED | Needs the checkout window with your test keys |
| Custom link: availability, reserved, invalid, duplicate, redirect after change | PASS | |
| Public domain in links | BLOCKED | No production domain to test against |
| Welcome screen, greeting, opening, prefilled RSVP, name remembered / changed / cleared | PASS | |
| Four guests (two with the same name) stay separate; opening confirms nothing | PASS | |
| 250 guests reply through one link | PASS | Sent to the API, not 250 browsers |
| Group links enforced by the server | PASS | |
| `?to=` personal links | PASS | |
| QR download, preview card title and address | PASS | |
| WhatsApp / native share actually delivering | NOT TESTED | No messages sent |
| Every opening style and all templates with the welcome screen | NOT TESTED | Flow test uses Rajwada; editor suite covers one template per occasion |
| Small phone (320px) | PASS | Tablets, real keyboards, WhatsApp in-app browser, Safari, Firefox: NOT TESTED |
| Editor suite / name typing suite / production build | PASS | 11/11, 58/58, built |

## Changed

- Server: `worker/links.ts` (new), `worker/index.ts`, `migrations/0003_links_and_guests.sql`, `shared/links.ts`
- Guest: `src/pages/PublicInvite.tsx`, `src/components/GuestWelcome.tsx`, `src/styles/welcome.css`, `src/lib/guest.ts`, `src/invite/Renderer.tsx`
- Host: `src/components/PublishPanel.tsx`, `src/components/share/`, `src/components/MusicPanel.tsx`, `src/pages/Editor.tsx`, `Dashboard.tsx`, `Responses.tsx`
- New dependency: `qrcode`. Tests: `tests/flow/flow.mjs`, `tests/templates/app.mjs`

## Before deploying

1. Set `APP_URL` to the real domain.
2. `npm run db:migrate:remote`, then deploy.

## Limits

- The main link shows every function. A group guest who finds the main link can see all of them.
- A guest's name is remembered only in that browser.
- The RSVP limit per network went from 10 to 60 in 10 minutes, so guests sharing venue Wi-Fi are not blocked.
- Views count once per browser tab and are not unique guests. Personalised openings are not tracked.
- The welcome screen is required: there is no "skip".
- The access changes have not had an independent security review.
