# Responsive published websites and guest tracking: report

Date: 15 Dec 2026. All work is local. Nothing has been committed or deployed, no production data was touched, and no payments or messages were sent.
Status words follow the evidence: **PASS** = a test or a visual check confirmed it. **NOT TESTED** = no evidence either way.

## 1. Why published invitations looked like a phone on desktop

Every published invitation was rendered inside `.invite-stack`, which was capped by `max-width: 460px` in `src/invite/invite.css`. Each template's sections, cards and decorations were designed for that one column. As a result, on a 1440–2560px screen the invitation was a narrow strip in the middle of an empty page. The homepage phone demo and the gallery thumbnails deliberately use the same column, and they are unchanged.

## 2. How guest names were stored before

- The name typed on "Accept Invitation" was kept **only in the guest's browser**: localStorage `ei:guest:<inviteId>`. The browser also kept one global `ei:reply-key`, which was used to recognise the guest's own RSVP.
- The server learned a name **only if the guest sent an RSVP**: a row in `rsvps`. A guest who opened the invitation and typed a name but never replied left no trace, so the host could not see them.
- There was no guest record, no first/last opened time, and no link between a visit and a reply.

## 3. New architecture

**Responsive layout**
- `src/invite/responsive.css` turns `.invite-stack` into an inline-size container (`container: stack`). Templates now respond to **their own width** through `@container` rules, not to the window. This means the editor's device frames show exactly what a real device gets. No `transform: scale()` is used for layout.

  | Width | Layout |
  |---|---|
  | Mobile | One column. Function cards in a swipe track, one at a time. Safe-area padding. |
  | Tablet (≥ 700px) | Two function cards side by side. Quick actions 3 per row. Gallery 3 columns. Two-column family/venue blocks. |
  | Desktop (≥ 1000px) | Section backgrounds full width, content limited to about 1200px (standard), 1440px (wide: functions, gallery) or about 760px (reading: story text, notes). 3–4 function cards; a single function is centred. Quick actions 5–6 in a row. Alternating story timeline. Gallery 4 columns. Venue next to the map. RSVP form centred, at most 560px wide. Closing section full width. |

- `src/invite/DecorBand.tsx` repeats phone-size decorations (garlands, buntings, pearl strands, clotheslines) across a wide section, so they are not stretched or blown up. It is used by 7 templates.
- The opening animations and welcome screens use the `screen` container and keep their artwork at a readable size on wide screens.
- **Editor:** `src/components/DevicePreview.tsx` adds a Mobile / Tablet (820×1180) / Desktop (1440×900) / Full screen switch. The invitation is laid out at the real device width. Only the finished picture is shrunk to fit the preview pane.

**Guest tracking**
- **Browser** (`src/lib/guest.ts`):
  - On the first intentional Accept, it creates a random 128-bit key (32 hex characters), stored in localStorage `ei:guest-session:<inviteId>`.
  - The key never appears in a URL.
  - It sends `{ name, key, group }` to `POST /api/public/:slug/guest`, retrying after 1.5s, 4s and 10s. If every attempt fails, the invitation still opens. The guest is never told the name was saved.
- **Worker** (`worker/guests.ts`):
  - Stores only `SHA-256(key)` as `session_hash`.
  - Writes with `INSERT … ON CONFLICT(invite_id, session_hash) DO UPDATE`, so refreshes, double clicks, retries and parallel requests all land on the same row.
  - Counts a visit at most once per 30 minutes.
  - Records nothing for unpublished or unpaid invitations, the owner, link-preview or crawler user agents (bot, crawl, WhatsApp, Telegram, Slack, Discord, LinkedIn, headless and similar), the homepage demo, the gallery or the editor preview.
  - The RSVP handler links the reply to the guest row (`guests.rsvp_id`). The reply id comes from the session key, so resending updates the same reply.
- **Host view** (`src/components/GuestActivity.tsx`, first tab under Responses):
  - Six summary cards, then a table with search, status and function filters, sort, 25 rows per page, CSV download, Refresh and per-row Remove.
  - Times are shown in the invitation's own time zone.
  - The page says plainly that each row is one browser session, not a verified person.
  - Owner only: `GET /api/invites/:id/guests`, `.csv` and `DELETE …/guests/:guestId` all check ownership.
  - The public API never returns guest names.

## 4. Migration

`migrations/0004_guest_sessions.sql` only adds new things; no existing row is changed. Columns of the `guests` table:

| Column | Holds |
|---|---|
| `id` | Primary key |
| `invite_id` | The invitation (rows are deleted with it, `ON DELETE CASCADE`) |
| `session_hash` | SHA-256 of the browser's random key |
| `name` | Guest name |
| `group_token` | Group link used, if any |
| `first_opened_at`, `last_opened_at` | Visit times |
| `open_count` | Visits, at most one per 30 minutes |
| `rsvp_id` | The guest's own reply, once sent |
| `created_at`, `updated_at` | Record times |

- Constraint `UNIQUE(invite_id, session_hash)`. This is what makes duplicates impossible.
- Index `guests_invite_recent(invite_id, last_opened_at DESC)` for the host's list.
- Applied to the throwaway test databases and to your **local** dev D1 (`wrangler d1 migrations apply invites-db --local`, done 15 Dec).
- **Production D1 still needs it before deploy:** `npx wrangler d1 migrations apply invites-db --remote`. Not run, pending your approval.

**Retention and deletion:**
- The host can remove any single row.
- Deleting an invitation deletes its guest rows.
- There is no automatic time-based expiry yet (see limitations).
- The privacy page (`/privacy`) now describes what is stored, why, and who can see it.

## 5. New guest workflow

1. The guest opens `/i/<slug>` and sees the name screen with the note: "Your name will be shared with the host to personalize your invitation. You can confirm your attendance separately." Nothing is saved yet.
2. **Accept Invitation** creates or updates the guest record (status: opened, awaiting response). Attendance is **not** confirmed.
3. The RSVP form is separate. Sending it links the reply to the same guest record. Changing the reply updates it; it is never duplicated.
4. **Edit my name** renames the same record and the linked reply. The key does not change.
5. **Not you? Open as another guest** (and "I'm someone else" on the name screen) starts a new session with a new key and a new record. The previous guest's reply is kept.
6. The host sees the session under Responses → Guest activity.

## 6–9. Screenshots (`qa/screenshots/responsive/`)

| What | Files |
|---|---|
| Desktop 1440×900, before vs after | `before-rajwada-1440x900.jpg` / `after-rajwada-1440x900.jpg`, `before-hearth-…`, `before-balloon-pop-…` and the matching `after-…` |
| Tablet 820×1180 | `after-{rajwada,hearth,balloon-pop}-820x1180.jpg`, editor `editor-tablet.jpg` |
| Mobile 390×844 | `after-{rajwada,hearth,balloon-pop}-390x844.jpg` |
| Editor preview | `editor-tablet.jpg`, `editor-desktop.jpg`, `editor-full.jpg` |
| Host dashboard | `dashboard-desktop.png`, `dashboard-phone.png` |

All 52 templates × 13 sizes, as full-page shots, are in `test-results/qa/responsive-{1..9}of9/` (`<template>-<w>x<h>.jpg`). Before/after at 1440, tablet, mobile, the editor frames and both dashboard shots were checked by eye.

## 10. Guest database results: `tests/flow/guests.mjs` (51 PASS, 0 FAIL)

| Area | Result |
|---|---|
| Note text shown; nothing saved before Accept | PASS |
| Accept → 1 record, status awaiting, summary correct | PASS |
| Key is 32 hex, not in the URL; DB holds a 64-char hash, not the key | PASS |
| 5 refreshes → still 1 record, `open_count` 1 | PASS |
| RSVP attending, then changed to 3 people → 1 reply, 3 attendees, linked | PASS |
| Reopening keeps the name, reply and record | PASS |
| Same name in a second browser → separate record | PASS |
| Edit my name → same record renamed, reply renamed, key unchanged | PASS |
| Open as another guest → new record and key; old reply kept; form not marked as already replied | PASS |
| Network abort, then 503, then success → 1 record; always failing → invitation still opens | PASS |
| Double click → 1; 6 concurrent guest posts → 1; 4 concurrent RSVPs → 1 | PASS |
| Invalid key or blank name → 400; Googlebot → not recorded; unpaid → 404, no row | PASS |
| Owner visiting/accepting/RSVPing → not recorded; homepage, gallery, demo, editor → no rows | PASS |
| Another host → 404 on list/CSV/delete; signed out → refused; public API leaks no names | PASS |
| 30 guests: pagination 25, search, status filter, latest-first sort, Asia/Kolkata times | PASS |
| CSV row count; formula injection neutralised | PASS |
| Dashboard cards match the API; "not a verified person" note; phone has no sideways scroll | PASS |
| Deleting the invitation removes its guests; no page errors | PASS |

Regressions after these changes: publishing `flow.mjs` 60/60, welcome 95/95, api 118/118. All PASS.

## 11. 250-guest simulation: `tests/flow/guests250.mjs` (24 PASS, 0 FAIL, 232s)

Real browser sessions: 150 accept and RSVP attending, 50 accept and decline, 50 accept only. 8 rename themselves on the way.

| Measure | Expected | Database | Dashboard |
|---|---|---|---|
| Guest records | 250 | 250 | 250 |
| RSVP responses | 200 | 200 | 200 |
| Attending | 150 | 150 | 150 |
| Declined | 50 | 50 | 50 |
| Awaiting | 50 | 50 | 50 |
| Confirmed attendees | 150 | 150 | 150 |

Every reply is linked to exactly one guest, and the renamed replies carry the new name. **PASS.**

**Family counts** (same 250 split, attending guests bring 1–4 people): DB and dashboard both show 250 / 200 / 150 / 50 / 50 and **373 attendees**, as expected. **PASS.** This run goes through the guest and RSVP APIs, not browser clicks.

## 12. Per-template results: `tests/flow/responsive.mjs` (52 PASS, 0 FAIL)

Every template was checked at 13 sizes: 320×568, 375×812, 390×844, 430×932, 768×1024, 820×1180, 1024×1366, 1280×720, 1366×768, 1440×900, 1536×864, 1920×1080 and 2560×1440. Each check covers:
- section width matches the expected content width;
- no sideways scrolling, no clipped names, no names outside their section;
- function cards per row (1 / 2 / 3–4) and a single function centred;
- gallery columns, RSVP form width and no stretched images;
- the opening finishes, its artwork fits on screen and the guest name is not clipped.

Full-page screenshots were taken for all of them.

| Occasion | Templates | Names | Result |
|---|---|---|---|
| anniversary | 3 | gilded-years, love-letter, silver-lining | PASS |
| babyshower | 3 | cloud-nine, godh-bharai, oh-baby | PASS |
| birthday | 3 | balloon-pop, deco-soiree, neon-nights | PASS |
| engagement | 3 | sagai, solitaire, the-yes | PASS |
| farewell | 3 | bon-voyage, golden-hour, signing-off | PASS |
| festive | 3 | deepotsav, midnight, noel | PASS |
| graduation | 3 | class-of, laureate, magna | PASS |
| housewarming | 3 | griha-mangal, hearth, new-keys | PASS |
| office | 3 | gala-noir, offsite, year-wrap | PASS |
| wedding | 25 | anand-karaj, banarasi, black-tie, boho-desert, chapel-classic, chuppah-modern, coastal-blue, english-garden, gulabi-pastel, haldi-sunshine, kalamkari, kanjeevaram, lotus-temple, mehendi-bagh, midnight-mandap, minimal-mono, neon-modern, nikah-noor, peacock-royale, rajwada, shubho-bibaho, tuscan-olive, vintage-letterpress, walima-pearl, winter-frost | PASS |

Editor preview, `tests/flow/device-preview.mjs`: **11 PASS**.
- The switch shows Mobile, Tablet, Desktop and Full screen.
- Tablet is laid out at 820px and Desktop at 1440px, both using the wide layout.
- The frame sits below the toolbar and inside the pane.
- Full screen covers the window, and closing it returns to Mobile.

A bug found during the visual check is fixed: the Tablet frame was hidden behind the "Preview as guest" field.

## 13. Build

- `npx tsc -b`: PASS, no errors.
- `npm run build`: PASS. Only the existing chunk-size notice is printed.
- New scripts: `npm run test:guests` (guests + 250 simulation) and `npm run test:responsive` (device preview + 9 shards). Both are part of `npm run audit:production`.

## 14. Limitations

- **Sessions, not people.** The same person on two devices or browsers appears twice. Clearing browser storage starts a new session. Two people sharing one browser on one invitation share a record until one taps "Open as another guest". The dashboard says this.
- **Headless browsers are not recorded.** This is deliberate, because link-preview renderers use them. The automated tests therefore present a normal Chrome browser signature.
- **No automatic retention period.** Data goes when the host removes a row or deletes the invitation. A time-based purge (for example 12 months after the event) would need a scheduled Worker and is not built.
- **No admin view of guest data.** Only the invitation's owner can see it.
- **Not tested:**
  - real phones and tablets, and Safari or Firefox for the responsive suite (Chromium was used at every size);
  - the family-count run through browser clicks (it was API-level);
  - production, which was not deployed or migrated.
- Full-page screenshots draw fixed page backgrounds only behind the first screen, so the area below looks plain in the images. This is a capture artefact; scrolling in a browser is normal. The "before" shots show the same thing.
