# event-invites
What type of app are you building: I am just asking to make it locally work right now
Language and tech stack: Create .env and let's do one by one then
Who are the target users: done
Data storage: tell me all details to fill in step 3
Any constraints: tell me from this step: Credentials → Create → OAuth client ID → Web application.
   - Authorized JavaScript origin: http://localhost:8787
   - Authorized redirect URI: http://localhost:8787/api/auth/google/callback

# AI strategy
Use Haiku for simple tasks; Sonnet for main dev; Opus for complex arch or if Sonnet fails 2x.
Keep context low: Grep before Read, targeted reads only.

# Rules
Concise responses. No overengineering. No unrequested extras.
## Architecture notes
- Invite text fitting: `src/invite/autofit.ts` (selector based, all templates). Occasion wording: `shared/fields.ts`. Template QA: `npm run audit:templates` (`tests/templates/`); this replaces "no test framework".
- Vite + React 19 + Cloudflare Worker (Hono) + D1; `npm run build` (also generates SEO catalog), `npm run dev` / `dev:worker` (8787). No test framework.
- Homepage phone demo: `HeroPhone.tsx` + `useAutoDemo.ts` + `lib/demoScroll.ts`, via opt-in Renderer props (published invites unaffected).
- Sign-in: Clerk when VITE_CLERK_PUBLISHABLE_KEY + CLERK_SECRET_KEY are set (`/signin` -> `/api/auth/clerk` -> own session cookie); Drive connect stays on Google OAuth.
- Links/guests: `worker/links.ts` + `shared/links.ts` (aliases, group links); guest name screen in `PublicInvite.tsx`; test with `npm run test:flow` (throwaway D1).
- Welcome screen (splash after Accept): `data.welcome` (shared/model.ts, absent = old opening), `WelcomeSplash.tsx`, editor `WelcomePanel.tsx`, uploads `?kind=welcome`; test `npm run test:welcome`. Full QA: `npm run audit:production` (tests/flow harness, report in `qa/`).
- Responsive invites: `src/invite/responsive.css` (container queries on `.invite-stack`), `DecorBand.tsx` repeats phone-size decor, editor `DevicePreview.tsx`; test `npm run test:responsive` (9 shards, `--before` = old 460px column).
- Guest sessions: migration 0004 `guests`, `worker/guests.ts`, `src/lib/guest.ts` (random key in localStorage, server stores SHA-256), host tab `GuestActivity.tsx`; test `npm run test:guests`. Bot/headless UAs are not recorded, so tests use a Chrome UA.
