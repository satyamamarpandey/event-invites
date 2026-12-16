# Claude Code handoff: Event Invites refinement

Stack (unchanged): Vite + React 19 + react-router 7, Cloudflare Worker, plain CSS in `src/styles/`. No new dependencies.

Prototype: `prototype/Event Invites Refinement.dc.html`. It is a design reference only and uses stand-in thumbnails. Production uses the real `TemplateThumb`. Production files are the ZIP contents. See `CHANGES.md` for the file list.

## Design tokens (all existing, plus three)
Ivory `#faf6ee`, paper `#fffdf8`, cream `#f3ecdf`, ink `#241c18`, maroon `#6e1a26`, gold `#b48a3c`. Fonts: Cormorant Garamond (serif) and Jost (sans).
New in `refinements.css`: `--blush #f7e4e1`, `--blush-line #ecc9c6`, `--gold-ink #7d5a17`. Gold-ink is for small gold text that needs 4.5:1 contrast on ivory.

## 1. Brand
`BrandMark` renders `/brand/seal.png` (40px, 34px under 480px). The wordmark stays as text: Cormorant 600, maroon, 25px. It sits in the header, footer, Demo sidebar and comparison header. Do not rotate the seal. Hover tilts it 8°.

## 2. Hero
- H1, two lines: "Invitations *worth opening.*" / "Celebrations *worth remembering.*". Italic maroon emphasis. `clamp(38px, 5.4vw, 74px)`, line-height 1.02.
- Description text is verbatim from the brief.
- Buttons: primary "Create Your Invitation" → `/#occasions`. Ghost "Live Preview" with a filled play icon → `/demo/<first Bestseller>`.
- Reassurance: "✓ One-time payment ✓ No subscription ✓ No watermark" in 14px ink-soft. The check is gold-ink.
- Background gradient is unchanged. Petal intensity 0.18 (was 0.4). The canvas is masked so petals fade out behind the copy: transparent for the left 40% on desktop, and the top 55% when stacked on mobile. Hidden under reduced motion.

## 3. Phone preview (`HeroPhone.tsx`)
- Phone frame unchanged (`.phone-hero`, 310×630). It no longer uses the heavy `Renderer`. The screen is a purpose-built invitation: one framed card (eyebrow, ornament, names, rule, date, venue) above a fixed 2×3 grid of equal cells.
- Grid order: Save the Date | Directions, RSVP | Send a Wish, Share Photos | Event Schedule. Cells are 44px or taller, 12px text, `grid-auto-rows: 1fr`. RSVP is the filled primary cell.
- 6 scenes, 6 s each: Indian Wedding, Western Wedding, Birthday, Baby Shower, Corporate Event, Festival. Each has its own theme variables (`.t-indian` and so on). Dark scenes use light-on-dark pairs of at least 7:1.
- Controls: ‹ label › stepper, 6 progress dots, Pause/Play, Replay, Fullscreen.
- Rotation: the progress bar's `animationend` advances the scene. Pausing the animation therefore pauses rotation exactly. Hover or focus anywhere in the widget, fullscreen, or Pause all halt it. Reduced motion disables auto-rotation.
- Notifications: 2 slots, one per side of the phone (`slot-a` top-left, `slot-b` bottom-right). They sit outside the screen rect and never overlap invitation content. A new note every 4.2 s replaces the oldest in its slot. Under 960px they become a reserved row above the phone, so layout never shifts. The 4 messages are verbatim.
- Fullscreen: overlay, `role="dialog"`, Esc closes, ←/→ change scene, horizontal swipe over 50px changes scene, body scroll locked.

## 4. Marquee
- One strip, 90 s loop, two copies for a seamless loop, edge fade mask. Pauses on `:hover` and `:focus-within`. Reduced motion: no animation, and the strip scrolls manually.
- 25 occasions. Each is a `<Link>` to the gallery with `?q=` or `?tradition=`. See `src/lib/catalog.ts`.
- Below the strip: "Explore All Occasions" → `/templates`. "Suggest an Occasion" opens the modal. Both are 13.5px gold-ink with a hairline underline.
- The duplicate "I'm planning a…" block is removed from `Home.tsx`.

## 5. Modal (feedback only)
`SuggestOccasionModal` is mounted in `Layout`. Open it with `openSuggest()` from `@/lib/catalog`. It is the only path for unavailable occasions. There is no custom invitation or template creation. Heading: "Can't find your occasion?". Description: "Tell us what you're celebrating. Your suggestion will help us expand our invitation collection." Fields: Occasion name (required, inline error) and Description (optional). Buttons: Submit Suggestion (primary) and Cancel (ghost, closes). Success state: tick plus "Thank you for your suggestion! We'll consider it for our upcoming invitation collections." and a Close button. Esc and backdrop click close it. Focus goes to the first field. Body scroll is locked.

## 6. Sections
Features, Occasions picker, Pricing, Steps and FAQ are untouched. Nav anchors (`/#occasions`, `/#features`, `/#pricing`) are unchanged. The nav layout is unchanged.

## 7. Comparison table
`app.css` class names are kept, with overrides in `refinements.css`. Header cell: maroon with white text and a 26px seal. Highlighted column: `--blush` for every row, with gold-ink checks. Hover: neutral cream on the row and `#f2d6d2` on the highlighted cell, with ink text in both. The old gold/maroon-tint hover is replaced. Typical-sites text is `#5b5048` (7:1). Under 640px the highlighted cell keeps its blush background and the header columns centre.

## 8. Templates header
`.gal-hero` becomes a 2-column grid. Left: breadcrumb, "Find your *perfect* invitation.", description (verbatim). Right: `.gal-fan`, three `TemplateThumb`s at −9°, +1° and +8° with overlap. The star and sparkle art is removed (`.gal-hero-art` is hidden and no longer rendered). The gradient is unchanged. Padding is about 40% smaller. On `/templates/:occasion` the fan shows that occasion's first three designs. On mobile the fan is a 112px strip cropped at the header's bottom edge.

## 9. Filters (`GalleryFilters.tsx`)
State lives in the URL, so views are shareable: `?q= &tradition= &style= &colour= &sort= &fav=1`. Occasion is the route param.
- Row 1: search (48px pill, placeholder verbatim) and a "Saved ♥ n" toggle.
- Row 2: Occasion | Tradition | Style | Colour, 4 equal columns on desktop. Each trigger shows a small-caps label and the current value. When a value is set, the trigger gets a blush background.
- Occasion panel: has its own search, groups (Weddings and romance, Celebrations, Festivals, Milestones and work), and counts. A selected row shows a check.
- Colour panel: 4-column grid of 42px circular swatches with a check on the selected one and a maroon ring. The tooltip shows the colour name and count on hover or focus.
- Row 3: "n designs match" (live, `aria-live`), removable tags for active filters only, "Clear All", and the Sort dropdown on the right (Recommended, Most Popular, Newest First, Recently Updated).
- Empty options: "Nothing to choose here for this occasion."
- Keyboard: Esc closes a panel and returns focus to its trigger. All triggers use `aria-expanded`, and options use `role="option"` with `aria-selected`.

## 10. Cards and favourites
Card design is unchanged. The only addition is `.tpl-fav`, a 36px translucent circular heart at the top-right of the thumbnail. The badge stays top-left. Unselected: outline heart on a cream disc. Selected: filled heart on a maroon disc, with a pop animation, and the card border picks up a faint maroon. The hit area is 44px or larger via `::after`. Favourites are stored in localStorage (`ei:favourites`), with no sign-in. The "Saved" button filters to favourites. With none saved it shows "Nothing saved yet".

## 11. Empty results
Heading: "Can't find what you're looking for?". Body: "Try adjusting your filters or suggest an occasion you would like us to add." Buttons: Clear Filters (primary) and Suggest an Occasion (ghost, opens the modal). It has an ornament line and no card or border. There is no custom-invite action anywhere. Customising available templates is unchanged ("Use this design", `/new/:templateId`).

## 12. Mobile (≤760px)
- 2 cards per row (existing rule kept). The filter bar becomes sticky below the header, with a blurred ivory background.
- Controls: full-width search, then a row with Occasion (compact) | Filters (n) | Sort | ♥ n. Every control is 46px tall.
- Occasion, Filters and Sort open as bottom sheets with a grab handle, backdrop and 84dvh max height. The Filters sheet holds Tradition chips, Style chips and the Colour grid. Its footer has Clear All and "Show n designs".
- Scroll position: on opening a preview, `sessionStorage['ei:gal-y']` stores the scroll position and `['ei:gal-list']` stores the result order. The Demo back button calls `navigate(-1)`, and `Templates` restores the scroll. `ScrollManager` defers to this.
- Swipe: horizontal swipe on the Demo top bar moves through the saved result order.
- No horizontal overflow was observed in the prototype at 390px. Re-check after merge with real thumbnails.

## 13. Audit fixes folded in
Comparison hover contrast. Small gold text was 2.9:1 and is now 5.6:1 via `--gold-ink`. Touch targets are 44px or larger. Focus-visible rings on all new controls. Reduced motion is respected: the marquee, the rotation and the petals are all off. Hero petals no longer run behind the copy.

## Open questions
- "Live Preview" currently opens the first Bestseller's `/demo/` page. Say so if you would rather it open the hero's fullscreen preview.
- The Occasion dropdown lists your 10 occasion ids. The ceremony-level names in the marquee (Haldi, Mehendi and so on) are search shortcuts, not separate occasions.
- Colour filter keeps the 8 existing families. A finer palette needs a data change in `Templates.tsx`.
