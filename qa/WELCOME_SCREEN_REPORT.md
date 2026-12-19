# Welcome Screen — implementation and test report

Date: 2026-12-14. Local only: nothing committed or deployed. Pricing unchanged.

## Guest journey

Guest opens the link → enters a name → **Accept Invitation** → personalised welcome screen (artwork, greeting, name, divider, message) → the template's own opening plays **by itself** → the invitation.

- No extra tap after Accept. The name is no longer repeated on the opening screen when a welcome screen is shown.
- Opening the invitation is still not an RSVP (checked: 0 replies after opening).
- **Returning guest** (remembered name) and **personal links** (`?to=Name`) are welcomed straight away without typing. The opening then waits for one tap, because browsers only start music after a tap.
- **Change name** shows the welcome again with the new name.
- **Skip** ends the welcome at once. If the picture fails to load, the monogram is shown instead, and the guest is never stuck.
- **Music** starts on Accept (inside the tap) and keeps playing through the welcome into the invitation. It is the same audio element, never restarted, and only one track plays; the guest can pause it.
- **Reduced motion:** no movement. **Durations:** 2/3/4/5 s, with the whole timeline scaled to the chosen length.
- **Invitations made before this feature have no `welcome` setting:** they keep the old opening, and editing them does not add one. New invitations start with a monogram welcome, which the host can switch off.

## Files

| Area | File |
|---|---|
| Data model, defaults, validation, initials | `shared/model.ts` (`WelcomeScreen`, `defaultWelcome`, `welcomeInitials`, `cleanWelcome`) |
| Guest splash | `src/components/WelcomeSplash.tsx`, `src/styles/welcome.css` |
| Guest page wiring | `src/pages/PublicInvite.tsx`, `src/invite/Renderer.tsx` (`hideOpenerGuest`) |
| Editor section + live preview | `src/components/WelcomePanel.tsx`, `src/pages/Editor.tsx` |
| Uploads (Drive, PNG/JPG/WebP checked by their first bytes, 10 MB) | `worker/index.ts` (`?kind=welcome`), `src/lib/image.ts` (`prepareWelcomeImage`: logos keep transparency) |
| Custom design request | `shared/custom.ts` (`WELCOME_CHOICES`), `src/pages/CustomDesign.tsx`, `DetailsSummary.tsx` |
| Name fitting fix (pre-existing bug, QA-12) | `src/invite/autofit.ts` |
| Tests | `tests/flow/welcome.mjs`, `tests/flow/welcome-layout.mjs`; updated `templates.mjs`, `flow.mjs`, `tests/templates/app.mjs` |

Settings: enabled, artwork (photo / logo / invitation photo / monogram / template artwork / none), imageUrl, shape (circle / rounded / arch / original), size, position (x, y, zoom), monogram, greeting (5 presets or custom), message (blank means "With love, <names>"), showMessage, animation (fade / zoom / rise / none), duration, border, shadow.

## Design notes

- The text sits on a soft card in the template's surface colour, inside its page decoration and fonts.
- The template's accent colour is used for the name and greeting only where it is readable on that card; otherwise the template's text colour is used. Readable means 3:1 for the name and 4.5:1 for the greeting.
- Template artwork is held still and placed inside the composition.
- Logos use original proportions and `object-fit: contain`, with no fill behind them, so transparency shows.
- The Event Invites logo is never used as artwork.

## Results (all run on this machine against a throwaway local database)

| Suite | Result |
|---|---|
| Welcome feature suite (`node tests/flow/welcome.mjs`) | **95 / 95** |
| Welcome names: 52 templates × 8 names; first template of each occasion also on small phone, tablet and desktop | **82 / 82** |
| Template journeys with welcome (52 templates) | **52 / 52** |
| API / security | 118 / 118 |
| Publishing & guest links | 60 / 60 |
| 250 guests on one link | 17 / 17 |
| Site: pages 83/83, demo 22/22, perf 14/14, browsers 12/12 | pass |
| Site accessibility | 21 / 22: the known open QA-10 (Rajwada headline contrast), nothing new |
| Layout audit: editor/typing 69/69, template matrix 1,716/1,716 | pass |
| Typecheck, production build | pass |

The feature suite covers:
- data cleaning and backward compatibility
- upload validation (fake PNG, GIF, SVG, 11 MB, other host, unknown kind; PNG/JPG/WebP reach the Drive step)
- journey timing, auto-opening, music continuity and pause
- returning guests, change name, skip, personal link
- three guests on one link (same artwork, own names)
- every artwork type, missing-image fallback, all shapes and sizes
- position and zoom, border and shadow, greetings and messages, all animations, reduced motion
- 2 s and 5 s durations
- phone, tablet and desktop
- axe on the splash and on the editor section
- Firefox and WebKit
- editor: section and toggle, Drive-off and Drive-on cards, upload with progress, preview, replace, remove, logo shape, non-image refusal, save and refresh, live preview and replay, generic preview, the complete journey, the sample name never saved, template switch keeps settings, turning it off
- publishing shows the uploaded logo
- the custom design choice

## Defects found while building it

- **QA-12 (P2, fixed; existed before this feature).** For visitors with reduced motion turned on, the app's reduced-motion CSS gave every property a 0.01 ms transition. Auto-fit then measured stale font sizes, so long names could overflow (seen as "Satyam Adharchandra Pandey" clipped). Auto-fit now measures with transitions switched off.
- **Fixed during development:** pale accent colours (winter-frost, class-of, balloon-pop) made the name hard to read. Fixed by adding the surface card and the readable-ink choice.
- **Fixed during development:** New Keys' opening artwork was positioned for its own opening card and drew at zero height on the welcome screen.

## Evidence

`qa/screenshots/welcome/`:
- `welcome-journey.webm`: recording of the full journey.
- Journey frames, every artwork type, shapes, devices, the editor preview, Firefox and WebKit.
- One phone screenshot per template with the longest name.

## Limitations / not verified

- **Real Google Drive upload** of a welcome picture and its public loading: BLOCKED. This needs your Google account. Uploads were tested with simulated Drive replies; server validation and the Drive step were tested for real.
- **Layout audits for events (shard 1) and viewports/openers** were stopped by the system for low memory and were not rerun after this change. Earlier results are kept.
- **Physical phones and WhatsApp's in-app browser** were not tested.
- **Music start** depends on browser autoplay rules. Returning guests must tap the opening before music can start.
- **"Upload progress"** shows a progress bar. With a simulated Drive it was confirmed visible during a slowed upload.
