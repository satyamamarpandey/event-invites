# CHANGES.md

Paths are relative to the repo root (`event-invites - Copy/`). Files in this ZIP are production-ready replacements or additions. They were produced by patching your current source, so everything not listed below is untouched. They have not been type-checked or run against your build, so run `npm run typecheck` and `npm run dev` before merging.

Files were normalised to LF line endings.

## Replace (8 existing files)

| File | What changed |
|---|---|
| `src/main.tsx` | Imports `./styles/refinements.css` after `app.css`. |
| `src/App.tsx` | `ScrollManager` skips scroll-to-top when returning to `/templates` with a saved gallery position (`ei:gal-y`). |
| `src/components/Layout.tsx` | Mounts `<SuggestOccasionModal />` once, so both pages share it. Header and footer markup unchanged. |
| `src/components/site/icons.tsx` | `BrandMark` now renders the Option B wax seal image. Adds icons `heart search pause expand sliders sort clock`. |
| `src/pages/Home.tsx` | New hero copy, buttons and reassurance line. `<HeroPhone />` replaces the live-Renderer phone. Petal intensity 0.4 to 0.18. "I'm planning a…" block removed. Marquee replaced by `<OccasionMarquee />`. Unused imports and `featured()` removed. Every other section is byte-identical. |
| `src/pages/Templates.tsx` | New header with a fan of three `TemplateThumb`s. Occasion tab strip and permanent chip rows removed. `<GalleryFilters />` added, plus search, sort, favourites, empty states and scroll restore. Card markup keeps `TemplateThumb`, badge, peek, tags and actions. The only change is a `.tpl-media` wrapper and the heart button. |
| `src/pages/Demo.tsx` | Swipe on the top bar moves through the designs you were browsing. Back returns to the gallery with its filters and scroll position. Nothing else changed. |
| `src/templates/types.ts` | Optional fields `popularity`, `addedAt`, `updatedAt` on `TemplateDef`. They drive sorting and fall back to badges until you fill them in. |

## Add (9 new files)

| File | Purpose |
|---|---|
| `src/styles/refinements.css` | All new styling, loaded after `app.css`. `app.css` is not edited. |
| `src/components/site/HeroPhone.tsx` | Interactive phone: 6 occasions, selector, pause, replay, fullscreen, swipe, notifications (max 2). |
| `src/components/site/OccasionMarquee.tsx` | Clickable marquee, pause on hover, Explore / Suggest links. |
| `src/components/site/SuggestOccasionModal.tsx` | Reusable feedback-only modal (form, Cancel, success state). No custom-invite flow. |
| `src/components/site/GalleryFilters.tsx` | Search, 4 dropdowns, colour palette, tags, sort, favourites button, mobile bottom sheets. |
| `src/lib/favourites.ts` | `useFavourites()`, localStorage, no login. |
| `src/lib/catalog.ts` | Marquee items, occasion groups, sort options, modal store, `submitSuggestion()` stub. |
| `public/brand/seal.png` | Seal cropped from the approved logo, transparent background. |
| `public/brand/event-invites-logo.png` | Full approved lockup, for reference and future use. |

## Remove

Nothing is deleted. `OccasionPicker`, `Reveal`, `useFlip`, `occasions.tsx`, `TemplateThumb`, `Renderer` and `Effects` are all still used. The `.hero-quick*`, `.quick-chip`, `.gal-tabs*` and `.filter-*` rules in `app.css` are now dead. You can delete them later.

## Before you ship

1. `submitSuggestion()` in `src/lib/catalog.ts` is a stub. Connect it to an endpoint.
2. Marquee items use `?q=` free-text search or `?tradition=`. Items with no matching template show the empty state. Check them against your catalogue.
3. Replace `public/favicon.svg` with the seal if you want the tab icon to match.
