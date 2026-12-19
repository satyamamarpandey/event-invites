# Event Invites: production readiness (2026-12-14)

Decision: NO-GO until you finish the items below; nothing found in the code blocks launch once they are done.
The code passed every test I could run, but sign-in, real payment, Google Drive and the production domain could not be tested here.

Totals: 28 features, 52 templates (52 tested end to end), 6,407 test cases planned, 6,394 run: 6,393 PASS, 1 FAIL, 6 BLOCKED, 4 NOT TESTED, 3 NOT APPLICABLE.
Defects: 11 found (P0 1, P1 3, P2 5, P3 2). Fixed and retested: 9. Open: 2 (QA-10 template headline contrast, QA-11 placeholder support email).

What kind of evidence:
- Automated integration: 118 checks against the real Worker and a throwaway database (access, ownership, payments with signed test fixtures, uploads, custom design).
- Browser tests on the real Worker: 52 templates gallery → preview → editor → save → reload → publish → guest → RSVP; publishing and universal link (56); 250 guest sessions (17); website (pages, gallery, colour wheel, homepage demo, custom design, accessibility, 18 screen sizes, speed, offline recovery, Firefox, WebKit).
- Template harness (mocked API): 2,522 layout cases, 1,040 event-card cases, 2,240 name cases, 127 screen/opening cases, 69 editor and typing cases.
- Not done: physical devices, real Google / Clerk / Razorpay / Drive / email, production domain.

250 guests on one link: 250 sessions, 200 replies (150 yes, 50 no), 150 attendees, 50 opened without replying; duplicate names kept apart; no name leaked between guests or invitations.

Your actions before launch:
1. ~~Set SUPPORT_EMAIL~~ Done 15 Dec: contact@brandsap.com (QA-11 closed).
2. Set the APP_URL secret to your domain. (`npm run db:migrate:remote` done 15 Dec: production has 0001–0004.)
3. Test once yourself with real accounts: Google sign-in, Clerk email sign-up, Drive connect + song upload, one Razorpay test payment.
4. Decide on QA-10 (template headline contrast).
5. Approve the deployment (pushing to main deploys automatically).
