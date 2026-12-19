# Final audit: progress checklist

Spec received 2026-12-14 (35 sections). Do not commit or deploy without approval. Run tests in small foreground parts (memory is tight). Do not edit `src/` while an audit runs.

Status: DONE = implemented and tested in this repo · OPEN · VERIFY = built earlier, needs a test run

| § | Topic | Status |
|---|---|---|
| 1 | Template inventory document | DONE (`TEMPLATE_INVENTORY.md`, `node tests/templates/inventory.mjs`) |
| 2 | Auto-fit names/headings (`src/invite/autofit.ts`) | DONE (matrix 3640/3640). Dates/badges: see §4 |
| 3 | Guest name prominence, preview, links, "For A & B" heading | DONE |
| 4 | Dates/times stay whole, stacked when narrow | DONE (matrix) |
| 5 | Arches/decorative containers, empty areas | DONE visual review at 390px, no cropping seen; other widths rely on automated checks |
| 6 | Whole event cards, prev/next, single-event UI, 1-10 events | DONE (events suite; one 220px word fixed, not rechecked) |
| 7 | Event card hierarchy, empty fields collapse | VERIFY |
| 8 | Action tiles equal size | DONE |
| 9 | "Larger text" option removed | DONE |
| 10 | Settings hidden for switched-off pages, content kept | DONE (editor suite) |
| 11 | Occasion wording (`shared/fields.ts`) | DONE labels and share messages. Age / institution use the existing free-text lines (no new data fields) |
| 12 | Hosts intro never repeats its heading | DONE. Other duplicate kinds: VERIFY |
| 13 | Host line follows name; sample-text warning before sharing (`shared/samples.ts`) | DONE (couple non-wedding occasions fixed too) |
| 14 | Field-to-renderer map, every control does something | OPEN |
| 15 | RSVP: labels beside boxes, duplicate submits, states | DONE (editor suite: double tap sends once). Wishes uses the same guard, not separately tested. WhatsApp button readability fixed |
| 16 | Music limit: no "10 MB" text found in source | VERIFY playback |
| 17 | Particles never cover content, reduced motion, timers | OPEN |
| 18 | Openers: nothing cropped (golden scroll), overlays removed | VERIFY |
| 19-21 | Homepage balance, auto demo (3 cycles + 10 replays), colour wheel | VERIFY |
| 22 | Favicon visibility at 16/32/48 | VERIFY |
| 23 | Custom design journey | VERIFY |
| 24 | Clerk sign-in, Drive, payments | VERIFY / BLOCKED where it needs real accounts |
| 25-28 | Environments, widths, viewports (add 360, 393, 412, 1280, 1536), zoom, landscape, assertions | OPEN (extend) |
| 29 | Editor → save → publish round trip per template, template switch keeps data | OPEN (extend) |
| 30 | Screenshot gallery, visual review per template | DONE at 390px (`test-results/gallery`). Before/after for this batch: none |
| 31-33 | Regression tests, commands: add test:template-layout/-editor/-personalization | OPEN |
| 34-35 | Acceptance checklist, final report, demo recording | OPEN |

Last full run 2026-12-14: matrix + personalisation + viewports + openers 2649 pass, 0 fail, 52 visual skipped (no baselines). Editor 11/11.
